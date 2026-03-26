import { addDays, endOfDay, startOfDay } from "date-fns";

import { getSupabaseAdmin } from "@/lib/supabase/admin";

interface ReminderRecord {
  id: string;
  organization_id: string;
  location_id: string;
  inventory_item_id: string | null;
  title: string;
  type: "recurring" | "threshold" | "checklist";
  schedule_type: "daily" | "weekly" | "weekdays" | null;
  weekdays: number[] | null;
  due_time: string;
  locations?: { timezone: string } | null;
  inventory_items?: {
    current_quantity: number;
    reorder_threshold: number;
    name: string;
  } | null;
}

function buildDueAt(targetDate: Date, dueTime: string) {
  const [hours, minutes] = dueTime.split(":").map(Number);
  const dueDate = new Date(targetDate);
  dueDate.setHours(hours, minutes, 0, 0);
  return dueDate.toISOString();
}

function shouldRunOnDate(reminder: ReminderRecord, date: Date) {
  if (reminder.type === "threshold") {
    return false;
  }

  if (reminder.schedule_type === "daily") {
    return true;
  }

  const weekday = date.getDay();
  const weekdays = reminder.weekdays ?? [];

  if (reminder.schedule_type === "weekly") {
    return weekdays[0] === weekday;
  }

  if (reminder.schedule_type === "weekdays") {
    return weekdays.includes(weekday);
  }

  return false;
}

async function ensureInAppNotifications(organizationId: string) {
  const supabase: any = getSupabaseAdmin();
  const end = endOfDay(new Date()).toISOString();
  const now = new Date().toISOString();
  const { data: runs } = await supabase
    .from("reminder_runs")
    .select("id, reminder_id, due_at, status, location_id, reminders(title)")
    .eq("organization_id", organizationId)
    .in("status", ["pending", "overdue"])
    .lte("due_at", end)
    .order("due_at", { ascending: true });

  if (!runs?.length) {
    return;
  }

  const reminderIds = [...new Set(runs.map((run: any) => run.reminder_id))];
  const [{ data: assignments }, { data: members }] = await Promise.all([
    supabase.from("reminder_assignments").select("reminder_id, assignment_type, role, clerk_user_id").in("reminder_id", reminderIds),
    supabase.from("organization_members").select("clerk_user_id, role").eq("organization_id", organizationId),
  ]);

  const notificationRows: Array<Record<string, unknown>> = [];
  const existingKeyRows =
    (
      await supabase
        .from("notifications")
        .select("clerk_user_id, type, related_id")
        .eq("organization_id", organizationId)
        .eq("channel", "in_app")
        .eq("related_type", "reminder_run")
        .in(
          "related_id",
          runs.map((run: any) => run.id),
        )
    ).data ?? [];

  const existingKeys = new Set(existingKeyRows.map((row: any) => `${row.clerk_user_id}:${row.type}:${row.related_id}`));

  for (const run of runs) {
    const reminderAssignments = assignments?.filter((assignment: any) => assignment.reminder_id === run.reminder_id) ?? [];
    const recipients =
      reminderAssignments.length === 0
        ? members ?? []
        : reminderAssignments.flatMap((assignment: any) => {
            if (assignment.assignment_type === "user" && assignment.clerk_user_id) {
              return [{ clerk_user_id: assignment.clerk_user_id }];
            }

            if (assignment.assignment_type === "role" && assignment.role) {
              return (members ?? []).filter((member: any) => member.role === assignment.role);
            }

            return [];
          });

    const type = run.status === "overdue" || run.due_at < now ? "reminder_overdue" : "reminder_due";
    const title = type === "reminder_overdue" ? "Reminder overdue" : "Reminder due today";
    const body = `${run.reminders?.title ?? "Reminder"} is due for follow-up.`;

    for (const recipient of recipients) {
      const key = `${recipient.clerk_user_id}:${type}:${run.id}`;
      if (existingKeys.has(key)) {
        continue;
      }

      notificationRows.push({
        organization_id: organizationId,
        location_id: run.location_id,
        clerk_user_id: recipient.clerk_user_id,
        channel: "in_app",
        type,
        title,
        body,
        related_type: "reminder_run",
        related_id: run.id,
      });

      existingKeys.add(key);
    }
  }

  if (notificationRows.length > 0) {
    await supabase.from("notifications").insert(notificationRows);
  }
}

export async function syncReminderRuns(organizationId: string) {
  const supabase: any = getSupabaseAdmin();
  const windowStart = startOfDay(addDays(new Date(), -1));
  const windowEnd = endOfDay(addDays(new Date(), 7));
  const { data: reminders } = await supabase
    .from("reminders")
    .select(
      "id, organization_id, location_id, inventory_item_id, title, type, schedule_type, weekdays, due_time, locations(timezone), inventory_items(current_quantity, reorder_threshold, name)",
    )
    .eq("organization_id", organizationId)
    .eq("is_active", true)
    .is("archived_at", null);

  const inserts: Array<Record<string, unknown>> = [];

  for (const reminder of (reminders ?? []) as ReminderRecord[]) {
    if (reminder.type === "threshold") {
      if (!reminder.inventory_items) {
        continue;
      }

      const belowThreshold = Number(reminder.inventory_items.current_quantity) <= Number(reminder.inventory_items.reorder_threshold);
      if (belowThreshold) {
        inserts.push({
          organization_id: organizationId,
          location_id: reminder.location_id,
          reminder_id: reminder.id,
          due_at: buildDueAt(new Date(), reminder.due_time),
          status: "pending",
        });
      }

      continue;
    }

    for (let cursor = new Date(windowStart); cursor <= windowEnd; cursor = addDays(cursor, 1)) {
      if (!shouldRunOnDate(reminder, cursor)) {
        continue;
      }

      inserts.push({
        organization_id: organizationId,
        location_id: reminder.location_id,
        reminder_id: reminder.id,
        due_at: buildDueAt(cursor, reminder.due_time),
        status: "pending",
      });
    }
  }

  if (inserts.length > 0) {
    await supabase.from("reminder_runs").upsert(inserts, {
      onConflict: "reminder_id,due_at",
      ignoreDuplicates: true,
    });
  }

  await supabase
    .from("reminder_runs")
    .update({ status: "overdue" })
    .eq("organization_id", organizationId)
    .eq("status", "pending")
    .lt("due_at", new Date().toISOString());

  await ensureInAppNotifications(organizationId);
}
