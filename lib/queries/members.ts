import { createUserSupabaseClient } from "@/lib/supabase/server";

export interface OrganizationMemberOption {
  clerk_user_id: string;
  full_name: string | null;
  email: string | null;
  role: "owner" | "manager" | "staff";
}

export async function listOrganizationMembers(organizationId: string) {
  const supabase = await createUserSupabaseClient();
  const { data } = await supabase
    .from("organization_members")
    .select("clerk_user_id, full_name, email, role")
    .eq("organization_id", organizationId)
    .order("full_name");

  return (data ?? []) as OrganizationMemberOption[];
}
