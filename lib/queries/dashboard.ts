import { isToday } from "date-fns";

import { createUserSupabaseClient } from "@/lib/supabase/server";
import { listInventoryItems } from "@/lib/queries/inventory";
import { listOpenReminderRuns } from "@/lib/queries/reminders";

export async function getDashboardData(organizationId: string) {
  const supabase = await createUserSupabaseClient();
  const [items, runs, locationsResult] = await Promise.all([
    listInventoryItems(organizationId),
    listOpenReminderRuns(organizationId),
    supabase.from("locations").select("id, name").eq("organization_id", organizationId).order("name"),
  ]);

  const lowStockItems = items.filter((item) => Number(item.current_quantity) <= Number(item.reorder_threshold));
  const dueToday = runs.filter((run) => isToday(new Date(run.due_at)));
  const overdue = runs.filter((run) => run.status === "overdue");
  const locations = (locationsResult.data ?? []) as Array<{ id: string; name: string }>;

  const locationCards = locations.map((location) => {
    const locationLowStock = lowStockItems.filter((item) => item.location_id === location.id).length;
    const locationOpenRuns = runs.filter((run) => run.location_id === location.id).length;

    return {
      id: location.id,
      name: location.name,
      lowStockCount: locationLowStock,
      openReminderCount: locationOpenRuns,
    };
  });

  return {
    lowStockItems,
    dueToday,
    overdue,
    locationCards,
  };
}
