"use server";

import { redirect } from "next/navigation";

import { assertRole, requireOrganizationContext } from "@/lib/auth";
import { getStripe } from "@/lib/billing/stripe";
import { env } from "@/lib/env";
import { captureServerEvent } from "@/lib/integrations/posthog";
import { createUserSupabaseClient } from "@/lib/supabase/server";

async function ensureStripeCustomer() {
  const context = await requireOrganizationContext();
  assertRole(context.membership?.role, ["owner"]);

  const supabase = await createUserSupabaseClient();
  const { data: subscription } = await supabase
    .from("subscriptions")
    .select("stripe_customer_id")
    .eq("organization_id", context.organization.id)
    .maybeSingle();

  if (subscription?.stripe_customer_id) {
    return {
      context,
      stripeCustomerId: subscription.stripe_customer_id,
    };
  }

  const stripe = getStripe();
  const customer = await stripe.customers.create({
    name: context.organization.name,
    metadata: {
      organizationId: context.organization.id,
      clerkOrganizationId: context.organization.clerk_organization_id,
    },
  });

  await supabase
    .from("subscriptions")
    .upsert({ organization_id: context.organization.id, stripe_customer_id: customer.id }, { onConflict: "organization_id" });

  return {
    context,
    stripeCustomerId: customer.id,
  };
}

export async function startCheckoutAction() {
  const { context, stripeCustomerId } = await ensureStripeCustomer();

  if (!env.stripePriceId || !env.appUrl) {
    throw new Error("Stripe billing is not configured.");
  }

  await captureServerEvent({
    distinctId: context.userId,
    event: "checkout started",
    properties: {
      organizationId: context.organization.id,
    },
  });

  const stripe = getStripe();
  const session = await stripe.checkout.sessions.create({
    mode: "subscription",
    customer: stripeCustomerId,
    line_items: [{ price: env.stripePriceId, quantity: 1 }],
    success_url: `${env.appUrl}/app/settings/billing?success=1`,
    cancel_url: `${env.appUrl}/app/settings/billing?canceled=1`,
    client_reference_id: context.organization.id,
    metadata: {
      organizationId: context.organization.id,
      clerkOrganizationId: context.organization.clerk_organization_id,
    },
  });

  if (!session.url) {
    throw new Error("Stripe did not return a checkout URL.");
  }

  redirect(session.url);
}

export async function openBillingPortalAction() {
  const { stripeCustomerId } = await ensureStripeCustomer();

  if (!env.appUrl) {
    throw new Error("App URL is not configured.");
  }

  const stripe = getStripe();
  const session = await stripe.billingPortal.sessions.create({
    customer: stripeCustomerId,
    return_url: env.stripeBillingPortalReturnUrl || `${env.appUrl}/app/settings/billing`,
  });

  redirect(session.url);
}
