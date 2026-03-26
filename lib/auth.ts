import { auth } from "@clerk/nextjs/server";
import { redirect } from "next/navigation";

import { syncActiveOrganization, syncCurrentUserProfile } from "@/lib/integrations/clerk-sync";
import { createUserSupabaseClient } from "@/lib/supabase/server";
import type { AppRole, Database } from "@/types/database";

export interface CurrentOrganizationContext {
  userId: string;
  clerkOrganizationId: string | null;
  organization:
    | Pick<Database["public"]["Tables"]["organizations"]["Row"], "id" | "name" | "slug" | "trial_ends_at" | "clerk_organization_id">
    | null;
  subscription: Database["public"]["Tables"]["subscriptions"]["Row"] | null;
  membership:
    | Pick<Database["public"]["Tables"]["organization_members"]["Row"], "role" | "email" | "full_name">
    | null;
}

export async function requireUser() {
  const authState = await auth();
  const userId = authState.userId;

  if (!userId) {
    authState.redirectToSignIn({ returnBackUrl: "/app" });
    throw new Error("Authentication required.");
  }

  return userId;
}

export async function getCurrentOrganizationContext(): Promise<CurrentOrganizationContext> {
  const authState = await auth();
  const userId = authState.userId;

  if (!userId) {
    authState.redirectToSignIn({ returnBackUrl: "/app" });
    throw new Error("Authentication required.");
  }

  await syncCurrentUserProfile(userId);

  const clerkOrganizationId = authState.orgId;

  if (!clerkOrganizationId) {
    return {
      userId,
      clerkOrganizationId: null,
      organization: null,
      subscription: null,
      membership: null,
    };
  }

  await syncActiveOrganization(clerkOrganizationId, userId);

  const supabase = await createUserSupabaseClient();
  const { data: organization } = await supabase
    .from("organizations")
    .select("id, name, slug, trial_ends_at, clerk_organization_id")
    .eq("clerk_organization_id", clerkOrganizationId)
    .single();

  if (!organization) {
    return {
      userId,
      clerkOrganizationId,
      organization: null,
      subscription: null,
      membership: null,
    };
  }

  const [{ data: membership }, { data: subscription }] = await Promise.all([
    supabase
      .from("organization_members")
      .select("role, email, full_name")
      .eq("organization_id", organization.id)
      .eq("clerk_user_id", userId)
      .single(),
    supabase.from("subscriptions").select("*").eq("organization_id", organization.id).maybeSingle(),
  ]);

  return {
    userId,
    clerkOrganizationId,
    organization,
    subscription: subscription ?? null,
    membership: membership ?? null,
  };
}

export async function requireOrganizationContext() {
  const context = await getCurrentOrganizationContext();

  if (!context.organization) {
    redirect("/app");
  }

  return context as CurrentOrganizationContext & {
    organization: NonNullable<CurrentOrganizationContext["organization"]>;
  };
}

export function assertRole(role: AppRole | null | undefined, allowed: AppRole[]) {
  if (!role || !allowed.includes(role)) {
    throw new Error("You do not have permission to perform this action.");
  }
}

export function hasActiveSubscription(
  organization: Pick<Database["public"]["Tables"]["organizations"]["Row"], "trial_ends_at">,
  subscription: Database["public"]["Tables"]["subscriptions"]["Row"] | null,
) {
  const trialActive = new Date(organization.trial_ends_at).getTime() > Date.now();
  const paidActive = subscription ? ["active", "trialing"].includes(subscription.status) : false;

  return trialActive || paidActive;
}
