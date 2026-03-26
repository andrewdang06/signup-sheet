import { Webhook } from "svix";
import { NextResponse } from "next/server";

import { env } from "@/lib/env";
import { captureServerEvent } from "@/lib/integrations/posthog";
import { getSupabaseAdmin } from "@/lib/supabase/admin";

export async function POST(request: Request) {
  if (!env.clerkWebhookSecret) {
    return new NextResponse("Missing Clerk webhook secret.", { status: 400 });
  }

  const payload = await request.text();
  const headers = request.headers;
  const svixId = headers.get("svix-id");
  const svixTimestamp = headers.get("svix-timestamp");
  const svixSignature = headers.get("svix-signature");

  if (!svixId || !svixTimestamp || !svixSignature) {
    return new NextResponse("Missing Svix headers.", { status: 400 });
  }

  let event: any;

  try {
    const webhook = new Webhook(env.clerkWebhookSecret);
    event = webhook.verify(payload, {
      "svix-id": svixId,
      "svix-timestamp": svixTimestamp,
      "svix-signature": svixSignature,
    });
  } catch (error) {
    return new NextResponse(`Webhook Error: ${error instanceof Error ? error.message : "unknown"}`, { status: 400 });
  }

  const supabase: any = getSupabaseAdmin();

  if (event.type === "user.created" || event.type === "user.updated") {
    const email = event.data.email_addresses?.[0]?.email_address;

    if (email) {
      await supabase.from("user_profiles").upsert(
        {
          clerk_user_id: event.data.id,
          email,
          first_name: event.data.first_name ?? null,
          last_name: event.data.last_name ?? null,
          image_url: event.data.image_url ?? null,
        },
        { onConflict: "clerk_user_id" },
      );
    }

    if (event.type === "user.created") {
      await captureServerEvent({
        distinctId: event.data.id,
        event: "sign up",
      });
    }
  }

  if (event.type === "organization.created" || event.type === "organization.updated") {
    await supabase.from("organizations").upsert(
      {
        clerk_organization_id: event.data.id,
        name: event.data.name,
        slug: event.data.slug || event.data.id,
      },
      { onConflict: "clerk_organization_id" },
    );
  }

  if (event.type === "organization.deleted") {
    await supabase.from("organizations").delete().eq("clerk_organization_id", event.data.id);
  }

  if (event.type === "organizationMembership.created" || event.type === "organizationMembership.updated") {
    const { data: organization } = await supabase
      .from("organizations")
      .select("id")
      .eq("clerk_organization_id", event.data.organization.id)
      .maybeSingle();

    if (organization) {
      await supabase.from("user_profiles").upsert(
        {
          clerk_user_id: event.data.public_user_data.user_id,
          email: event.data.public_user_data.identifier,
          first_name: event.data.public_user_data.first_name,
          last_name: event.data.public_user_data.last_name,
          image_url: event.data.public_user_data.image_url,
        },
        { onConflict: "clerk_user_id" },
      );

      await supabase.from("organization_members").upsert(
        {
          organization_id: organization.id,
          clerk_user_id: event.data.public_user_data.user_id,
          email: event.data.public_user_data.identifier,
          full_name: [event.data.public_user_data.first_name, event.data.public_user_data.last_name].filter(Boolean).join(" ").trim() || null,
          role: event.data.role === "org:admin" ? "owner" : "staff",
        },
        { onConflict: "organization_id,clerk_user_id" },
      );
    }
  }

  if (event.type === "organizationMembership.deleted") {
    const { data: organization } = await supabase
      .from("organizations")
      .select("id")
      .eq("clerk_organization_id", event.data.organization.id)
      .maybeSingle();

    if (organization) {
      await supabase
        .from("organization_members")
        .delete()
        .eq("organization_id", organization.id)
        .eq("clerk_user_id", event.data.public_user_data.user_id);
    }
  }

  return NextResponse.json({ received: true });
}
