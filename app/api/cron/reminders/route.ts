import { endOfDay, format } from "date-fns";
import { NextResponse } from "next/server";

import { env } from "@/lib/env";
import { sendReminderDigestEmail, sendReminderDueEmail } from "@/lib/email/reminder-mailers";
import { syncReminderRuns } from "@/lib/reminders";
import { getSupabaseAdmin } from "@/lib/supabase/admin";

export async function GET(request: Request) {
  const authHeader = request.headers.get("authorization");
  const expected = process.env.CRON_SECRET;

  if (expected && authHeader !== `Bearer ${expected}`) {
    return new NextResponse("Unauthorized", { status: 401 });
  }

  if (!env.resendApiKey) {
    return NextResponse.json({ ok: true, skipped: "RESEND_API_KEY is not configured." });
  }

  const supabase: any = getSupabaseAdmin();
  const { data: organizations } = await supabase.from("organizations").select("id, name");
  const todayDigestType = `daily_digest_${format(new Date(), "yyyy-MM-dd")}`;
  let sentImmediate = 0;
  let sentDigests = 0;

  for (const organization of organizations ?? []) {
    await syncReminderRuns(organization.id);

    const end = endOfDay(new Date()).toISOString();
    const [{ data: runs }, { data: members }] = await Promise.all([
      supabase
        .from("reminder_runs")
        .select("id, reminder_id, due_at, status, location_id, reminders(title, locations(name))")
        .eq("organization_id", organization.id)
        .in("status", ["pending", "overdue"])
        .lte("due_at", end),
      supabase.from("organization_members").select("clerk_user_id, email, full_name, role").eq("organization_id", organization.id),
    ]);
    const { data: assignments } = await supabase
      .from("reminder_assignments")
      .select("reminder_id, assignment_type, role, clerk_user_id")
      .in(
        "reminder_id",
        (runs ?? []).map((run: any) => run.reminder_id),
      );

    const dueEmailNotifications =
      (
        await supabase
          .from("notifications")
          .select("clerk_user_id, type, related_id")
          .eq("organization_id", organization.id)
          .eq("channel", "email")
          .in(
            "related_id",
            (runs ?? []).map((run: any) => run.id),
          )
      ).data ?? [];
    const existingDueKeys = new Set(dueEmailNotifications.map((row: any) => `${row.clerk_user_id}:${row.type}:${row.related_id}`));
    const digestNotifications =
      (
        await supabase
          .from("notifications")
          .select("clerk_user_id")
          .eq("organization_id", organization.id)
          .eq("channel", "email")
          .eq("type", todayDigestType)
      ).data ?? [];
    const digestSentUsers = new Set(digestNotifications.map((row: any) => row.clerk_user_id));

    const groupedRuns = new Map<string, Array<any>>();

    for (const run of runs ?? []) {
      const reminderAssignments = assignments?.filter((assignment: any) => assignment.reminder_id === run.reminder_id) ?? [];
      const recipients =
        reminderAssignments.length === 0
          ? members ?? []
          : reminderAssignments.flatMap((assignment: any) => {
              if (assignment.assignment_type === "user" && assignment.clerk_user_id) {
                return (members ?? []).filter((member: any) => member.clerk_user_id === assignment.clerk_user_id);
              }

              if (assignment.assignment_type === "role" && assignment.role) {
                return (members ?? []).filter((member: any) => member.role === assignment.role);
              }

              return [];
            });

      for (const recipient of recipients) {
        if (!recipient.email) {
          continue;
        }

        const type = run.status === "overdue" ? "reminder_overdue_email" : "reminder_due_email";
        const key = `${recipient.clerk_user_id}:${type}:${run.id}`;

        if (!existingDueKeys.has(key)) {
          await sendReminderDueEmail({
            to: recipient.email,
            restaurantName: organization.name,
            reminderTitle: run.reminders?.title ?? "Reminder",
            locationName: run.reminders?.locations?.name ?? "Unknown location",
            dueAt: new Date(run.due_at).toLocaleString(),
          });

          await supabase.from("notifications").insert({
            organization_id: organization.id,
            location_id: run.location_id,
            clerk_user_id: recipient.clerk_user_id,
            channel: "email",
            type,
            title: "Reminder email sent",
            body: run.reminders?.title ?? "Reminder",
            related_type: "reminder_run",
            related_id: run.id,
          });

          existingDueKeys.add(key);
          sentImmediate += 1;
        }

        const list = groupedRuns.get(recipient.clerk_user_id) ?? [];
        list.push(run);
        groupedRuns.set(recipient.clerk_user_id, list);
      }
    }

    for (const member of members ?? []) {
      if (!member.email || digestSentUsers.has(member.clerk_user_id)) {
        continue;
      }

      const memberRuns = groupedRuns.get(member.clerk_user_id) ?? [];
      if (memberRuns.length === 0) {
        continue;
      }

      await sendReminderDigestEmail({
        to: member.email,
        restaurantName: organization.name,
        recipientName: member.full_name || member.email,
        dueSoonCount: memberRuns.filter((run: any) => run.status === "pending").length,
        overdueCount: memberRuns.filter((run: any) => run.status === "overdue").length,
        items: memberRuns.slice(0, 10).map((run: any) => ({
          title: run.reminders?.title ?? "Reminder",
          locationName: run.reminders?.locations?.name ?? "Unknown location",
          dueAt: new Date(run.due_at).toLocaleString(),
          status: run.status,
        })),
      });

      await supabase.from("notifications").insert({
        organization_id: organization.id,
        clerk_user_id: member.clerk_user_id,
        channel: "email",
        type: todayDigestType,
        title: "Digest email sent",
        body: "Daily reminder digest sent.",
        related_type: "digest",
      });

      sentDigests += 1;
    }
  }

  return NextResponse.json({ ok: true, sentImmediate, sentDigests });
}
