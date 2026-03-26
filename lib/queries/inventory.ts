import { createUserSupabaseClient } from "@/lib/supabase/server";

export interface InventoryListItem {
  id: string;
  organization_id: string;
  location_id: string;
  name: string;
  category: string;
  unit: string;
  current_quantity: number;
  par_level: number;
  reorder_threshold: number;
  vendor_name: string | null;
  sku: string | null;
  notes: string | null;
  archived_at: string | null;
  locations?: {
    name: string;
  } | null;
}

export async function listInventoryItems(organizationId: string) {
  const supabase = await createUserSupabaseClient();
  const { data } = await supabase
    .from("inventory_items")
    .select(
      "id, organization_id, location_id, name, category, unit, current_quantity, par_level, reorder_threshold, vendor_name, sku, notes, archived_at, locations(name)",
    )
    .eq("organization_id", organizationId)
    .is("archived_at", null)
    .order("name");

  return (data ?? []) as InventoryListItem[];
}
