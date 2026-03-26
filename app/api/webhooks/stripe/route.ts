import { NextResponse } from "next/server";
import Stripe from "stripe";

import { getStripe } from "@/lib/billing/stripe";
import { env } from "@/lib/env";
import { captureServerEvent } from "@/lib/integrations/posthog";
import { getSupabaseAdmin } from "@/lib/supabase/admin";

async function resolveOrganizationIdFromCustomer(customerId: string) {
  const supabase: any = getSupabaseAdmin();
  const { data: subscription } = await supabase
    .from("subscriptions")
    .select("organization_id")
    .eq("stripe_customer_id", customerId)
    .maybeSingle();

  if (subscription?.organization_id) {
    return subscription.organization_id as string;
  }

  const stripe = getStripe();
  const customer = await stripe.customers.retrieve(customerId);
  if (!("deleted" in customer) && customer.metadata.organizationId) {
    return customer.metadata.organizationId;
  }

  return null;
}

async function upsertSubscriptionFromStripe(subscription: Stripe.Subscription) {
  const supabase: any = getSupabaseAdmin();
  const customerId = typeof subscription.customer === "string" ? subscription.customer : subscription.customer.id;
  const organizationId = await resolveOrganizationIdFromCustomer(customerId);

  if (!organizationId) {
    return;
  }

  await supabase.from("subscriptions").upsert(
    {
      organization_id: organizationId,
      stripe_customer_id: customerId,
      stripe_subscription_id: subscription.id,
      stripe_price_id: subscription.items.data[0]?.price.id ?? null,
      status: subscription.status,
      current_period_start: new Date(subscription.current_period_start * 1000).toISOString(),
      current_period_end: new Date(subscription.current_period_end * 1000).toISOString(),
      cancel_at_period_end: subscription.cancel_at_period_end,
    },
    { onConflict: "organization_id" },
  );

  if (subscription.status === "active") {
    await captureServerEvent({
      distinctId: organizationId,
      event: "subscription activated",
      properties: {
        organizationId,
        stripeSubscriptionId: subscription.id,
      },
    });
  }
}

export async function POST(request: Request) {
  const signature = request.headers.get("stripe-signature");

  if (!signature || !env.stripeWebhookSecret) {
    return new NextResponse("Missing Stripe webhook configuration.", { status: 400 });
  }

  const body = await request.text();
  const stripe = getStripe();
  let event: Stripe.Event;

  try {
    event = stripe.webhooks.constructEvent(body, signature, env.stripeWebhookSecret);
  } catch (error) {
    return new NextResponse(`Webhook Error: ${error instanceof Error ? error.message : "unknown"}`, { status: 400 });
  }

  if (event.type === "checkout.session.completed") {
    const session = event.data.object as Stripe.Checkout.Session;
    const organizationId = session.metadata?.organizationId || session.client_reference_id;
    const supabase: any = getSupabaseAdmin();

    if (organizationId) {
      await supabase.from("subscriptions").upsert(
        {
          organization_id: organizationId,
          stripe_customer_id: typeof session.customer === "string" ? session.customer : null,
          stripe_subscription_id: typeof session.subscription === "string" ? session.subscription : null,
          status: "active",
        },
        { onConflict: "organization_id" },
      );
    }
  }

  if (event.type === "customer.subscription.created" || event.type === "customer.subscription.updated" || event.type === "customer.subscription.deleted") {
    await upsertSubscriptionFromStripe(event.data.object as Stripe.Subscription);
  }

  return NextResponse.json({ received: true });
}
