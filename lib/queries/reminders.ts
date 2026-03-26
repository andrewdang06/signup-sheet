import { createUserSupabaseClient } from "@/lib/supabase/server";

export interface ReminderListItem {
  id: string;
  organization_id: string;
  location_id: string;
  inventory_item_id: string | null;
  title: string;
  description: string | null;
  type: "recurring" | "threshold" | "checklist";
  schedule_type: "daily" | "weekly" | "weekdays" | null;
  weekdays: number[] | null;
  due_time: string;
  locations?: { name: string } | null;
  inventory_items?: { name: string } | null;
  reminder_assignments?: Array<{
    assignment_type: "role" | "user";
    role: "owner" | "manager" | "staff" | null;
    clerk_user_id: string | null;
  }> | null;
}

export interface ReminderRunListItem {
  id: string;
  reminder_id: string;
  organization_id: string;
  location_id: string;
  due_at: string;
  status: "pending" | "completed" | "overdue" | "dismissed";
  completed_at: string | null;
  completion_notes: string | null;
  reminders?: {
    title: string;
    type: "recurring" | "threshold" | "checklist";
    locations?: { name: string } | null;
  } | null;
}

export async function listReminders(organizationId: string) {
  const supabase = await createUserSupabaseClient();
  const { data } = await supabase
    .from("reminders")
    .select(
      "id, organization_id, location_id, inventory_item_id, title, description, type, schedule_type, weekdays, due_time, locations(name), inventory_items(name), reminder_assignments(assignment_type, role, clerk_user_id)",
    )
    .eq("organization_id", organizationId)
    .eq("is_active", true)
    .is("archived_at", null)
    .order("created_at", { ascending: false });

  return (data ?? []) as ReminderListItem[];
}

export async function listOpenReminderRuns(organizationId: string) {
  const supabase = await createUserSupabaseClient();
  const { data } = await supabase
    .from("reminder_runs")
    .select("id, reminder_id, organization_id, location_id, due_at, status, completed_at, completion_notes, reminders(title, type, locations(name))")
    .eq("organization_id", organizationId)
    .in("status", ["pending", "overdue"])
    .order("due_at");

  return (data ?? []) as ReminderRunListItem[];
}

export async function listRecentActivity(organizationId: string) {
  const supabase = await createUserSupabaseClient();
  const { data } = await supabase
    .from("activity_logs")
    .select("id, message, action, created_at")
    .eq("organization_id", organizationId)
    .order("created_at", { ascending: false })
    .limit(8);

  return (data ?? []) as Array<{ id: string; message: string; action: string; created_at: string }>;
}

export async function listUnreadNotifications(userId: string) {
  const supabase = await createUserSupabaseClient();
  const { data } = await supabase
    .from("notifications")
    .select("id, type, title, body, created_at")
    .eq("clerk_user_id", userId)
    .eq("channel", "in_app")
    .is("read_at", null)
    .order("created_at", { ascending: false })
    .limit(6);

  return (data ?? []) as Array<{ id: string; type: string; title: string; body: string; created_at: string }>;
}
