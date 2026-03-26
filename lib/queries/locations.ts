import { createUserSupabaseClient } from "@/lib/supabase/server";

export interface LocationSummary {
  id: string;
  organization_id: string;
  name: string;
  code: string | null;
  address_line_1: string | null;
  address_line_2: string | null;
  city: string | null;
  state: string | null;
  postal_code: string | null;
  country: string | null;
  timezone: string;
  created_at: string;
  inventoryCount?: number;
}

export async function listLocations(organizationId: string) {
  const supabase = await createUserSupabaseClient();
  const { data } = await supabase
    .from("locations")
    .select("id, organization_id, name, code, address_line_1, address_line_2, city, state, postal_code, country, timezone, created_at")
    .eq("organization_id", organizationId)
    .order("name");

  return (data ?? []) as LocationSummary[];
}
