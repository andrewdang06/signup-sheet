import { ArchiveReminderButton, CompleteReminderRunForm, ReminderForm } from "@/components/forms/reminder-form";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/empty-state";
import { PageHeader } from "@/components/ui/page-header";
import { StatusPill } from "@/components/ui/status-pill";
import { requireOrganizationContext } from "@/lib/auth";
import { listInventoryItems } from "@/lib/queries/inventory";
import { listLocations } from "@/lib/queries/locations";
import { listOrganizationMembers } from "@/lib/queries/members";
import { listOpenReminderRuns, listReminders } from "@/lib/queries/reminders";
import { syncReminderRuns } from "@/lib/reminders";

function scheduleLabel(reminder: {
  type: string;
  schedule_type: string | null;
  weekdays: number[] | null;
}) {
  if (reminder.type === "threshold") {
    return "Threshold alert";
  }

  if (reminder.schedule_type === "daily") {
    return "Daily";
  }

  if (reminder.schedule_type === "weekly") {
    const day = reminder.weekdays?.[0];
    return `Weekly on weekday ${day ?? ""}`.trim();
  }

  return `Weekdays ${((reminder.weekdays ?? []) as number[]).join(", ")}`;
}

export default async function RemindersPage() {
  const context = await requireOrganizationContext();
  await syncReminderRuns(context.organization.id);

  const [locations, inventoryItems, members, reminders, runs] = await Promise.all([
    listLocations(context.organization.id),
    listInventoryItems(context.organization.id),
    listOrganizationMembers(context.organization.id),
    listReminders(context.organization.id),
    listOpenReminderRuns(context.organization.id),
  ]);

  const locationOptions = locations.map((location) => ({ id: location.id, name: location.name }));
  const inventoryOptions = inventoryItems.map((item) => ({ id: item.id, name: item.name, locationId: item.location_id }));

  return (
    <div className="space-y-8">
      <PageHeader
        eyebrow="Reminders"
        title="Recurring reminders and checklist runs"
        description="Create recurring counts, threshold alerts, and checklist follow-up for each restaurant location."
      />

      {locations.length === 0 ? (
        <Card>
          <CardHeader>
            <CardTitle>Add a location first</CardTitle>
            <CardDescription>Reminders are always tied to a specific restaurant location.</CardDescription>
          </CardHeader>
        </Card>
      ) : (
        <div className="grid gap-6 xl:grid-cols-[430px_minmax(0,1fr)]">
          <Card>
            <CardHeader>
              <CardTitle>Create a reminder</CardTitle>
              <CardDescription>Use recurring reminders for counts and checklists, or threshold alerts for low stock.</CardDescription>
            </CardHeader>
            <CardContent>
              <ReminderForm inventoryItems={inventoryOptions} locations={locationOptions} members={members} mode="create" />
            </CardContent>
          </Card>

          <div className="space-y-6">
            {runs.length === 0 ? (
              <EmptyState
                description="As soon as reminders are created, due and overdue runs will show up here for completion."
                title="No open reminder runs"
              />
            ) : (
              <Card>
                <CardHeader>
                  <CardTitle>Open reminder runs</CardTitle>
                  <CardDescription>These are the concrete due tasks your team can complete right now.</CardDescription>
                </CardHeader>
                <CardContent className="grid gap-4">
                  {runs.map((run) => (
                    <div className="rounded-2xl border border-line bg-white p-4" key={run.id}>
                      <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
                        <div className="space-y-2">
                          <div className="flex items-center gap-3">
                            <h3 className="text-base font-semibold text-foreground">{run.reminders?.title ?? "Reminder"}</h3>
                            <StatusPill status={run.status} />
                          </div>
                          <p className="text-sm text-muted">
                            {run.reminders?.locations?.name ?? "Unknown location"} - Due {new Date(run.due_at).toLocaleString()}
                          </p>
                        </div>
                        <div className="w-full max-w-sm">
                          <CompleteReminderRunForm runId={run.id} />
                        </div>
                      </div>
                    </div>
                  ))}
                </CardContent>
              </Card>
            )}

            <Card>
              <CardHeader>
                <CardTitle>Reminder templates</CardTitle>
                <CardDescription>These define the recurring schedules and threshold logic behind your reminder runs.</CardDescription>
              </CardHeader>
              <CardContent>
                {reminders.length === 0 ? (
                  <EmptyState description="Create your first reminder to automate daily operations." title="No reminders yet" />
                ) : (
                  <div className="grid gap-5">
                    {reminders.map((reminder) => {
                      const assignment = reminder.reminder_assignments?.[0];

                      return (
                        <div className="rounded-3xl border border-line bg-white p-5" key={reminder.id}>
                          <div className="flex flex-col gap-3 md:flex-row md:items-start md:justify-between">
                            <div>
                              <div className="flex items-center gap-3">
                                <h3 className="text-lg font-semibold text-foreground">{reminder.title}</h3>
                                <Badge variant={reminder.type === "threshold" ? "danger" : "warning"}>{reminder.type}</Badge>
                              </div>
                              <p className="mt-2 text-sm text-muted">
                                {reminder.locations?.name ?? "Unknown location"} - {scheduleLabel(reminder)}
                              </p>
                            </div>
                          </div>

                          <div className="mt-5 grid gap-4 lg:grid-cols-[minmax(0,1fr)_220px]">
                            <ReminderForm
                              defaultValues={{
                                title: reminder.title,
                                description: reminder.description ?? "",
                                locationId: reminder.location_id,
                                type: reminder.type,
                                scheduleType: reminder.schedule_type ?? "daily",
                                weekdays: reminder.weekdays ?? [],
                                dueTime: reminder.due_time.slice(0, 5),
                                inventoryItemId: reminder.inventory_item_id ?? "",
                                assignmentType: assignment?.assignment_type ?? "role",
                                role: assignment?.role ?? "manager",
                                assigneeUserId: assignment?.clerk_user_id ?? members[0]?.clerk_user_id ?? "",
                              }}
                              inventoryItems={inventoryOptions}
                              locations={locationOptions}
                              members={members}
                              mode="edit"
                              reminderId={reminder.id}
                            />
                            <ArchiveReminderButton reminderId={reminder.id} />
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </CardContent>
            </Card>
          </div>
        </div>
      )}
    </div>
  );
}
