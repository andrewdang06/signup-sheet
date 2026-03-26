import { clerkClient } from "@clerk/nextjs/server";

import { getSupabaseAdmin } from "@/lib/supabase/admin";
import type { AppRole } from "@/types/database";

function mapClerkRole(role: string | undefined): AppRole {
  if (role === "org:admin") {
    return "owner";
  }

  return "staff";
}

export async function syncCurrentUserProfile(userId: string) {
  const clerk = await clerkClient();
  const user = await clerk.users.getUser(userId);
  const email = user.primaryEmailAddress?.emailAddress ?? user.emailAddresses[0]?.emailAddress ?? "";

  if (!email) {
    throw new Error("User email is required to sync Clerk profile.");
  }

  const supabase: any = getSupabaseAdmin();

  await supabase.from("user_profiles").upsert(
    {
      clerk_user_id: user.id,
      email,
      first_name: user.firstName,
      last_name: user.lastName,
      image_url: user.imageUrl,
      last_seen_at: new Date().toISOString(),
    },
    { onConflict: "clerk_user_id" },
  );
}

export async function syncActiveOrganization(clerkOrganizationId: string, activeUserId: string) {
  const clerk = await clerkClient();
  const supabase: any = getSupabaseAdmin();
  const organization = await clerk.organizations.getOrganization({ organizationId: clerkOrganizationId });
  const memberships = await clerk.organizations.getOrganizationMembershipList({
    organizationId: clerkOrganizationId,
    limit: 100,
  });

  const { data: organizationRow, error: organizationError } = await supabase
    .from("organizations")
    .upsert(
      {
        clerk_organization_id: organization.id,
        name: organization.name,
        slug: organization.slug || organization.id,
      },
      { onConflict: "clerk_organization_id" },
    )
    .select("id")
    .single();

  if (organizationError || !organizationRow) {
    throw organizationError ?? new Error("Failed to sync organization.");
  }

  for (const membership of memberships.data) {
    const publicUserData = membership.publicUserData;
    const memberUserId = publicUserData?.userId;

    if (!memberUserId) {
      continue;
    }

    const email = publicUserData.identifier;
    const fullName = [publicUserData.firstName, publicUserData.lastName].filter(Boolean).join(" ").trim();

    await supabase.from("user_profiles").upsert(
      {
        clerk_user_id: memberUserId,
        email,
        first_name: publicUserData.firstName,
        last_name: publicUserData.lastName,
        image_url: publicUserData.imageUrl,
        last_seen_at: memberUserId === activeUserId ? new Date().toISOString() : null,
      },
      { onConflict: "clerk_user_id" },
    );

    const { data: existingMembership } = await supabase
      .from("organization_members")
      .select("id, role")
      .eq("organization_id", organizationRow.id)
      .eq("clerk_user_id", memberUserId)
      .maybeSingle();

    await supabase.from("organization_members").upsert(
      {
        organization_id: organizationRow.id,
        clerk_user_id: memberUserId,
        email,
        full_name: fullName || null,
        role: existingMembership?.role ?? mapClerkRole(membership.role),
      },
      { onConflict: "organization_id,clerk_user_id" },
    );
  }

  const { data: existingSubscription } = await supabase
    .from("subscriptions")
    .select("id")
    .eq("organization_id", organizationRow.id)
    .maybeSingle();

  if (!existingSubscription) {
    await supabase.from("subscriptions").insert({ organization_id: organizationRow.id, status: "trialing" });
  }
}
