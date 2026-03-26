import { AlertTriangle, BellRing, History, MapPinned, PackageSearch } from "lucide-react";

import { CompleteReminderRunForm } from "@/components/forms/reminder-form";
import { OrganizationOnboarding } from "@/components/app/organization-onboarding";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { PageHeader } from "@/components/ui/page-header";
import { getCurrentOrganizationContext, hasActiveSubscription } from "@/lib/auth";
import { getDashboardData } from "@/lib/queries/dashboard";
import { listRecentActivity, listUnreadNotifications } from "@/lib/queries/reminders";
import { formatRelativeTime } from "@/lib/utils";
import { syncReminderRuns } from "@/lib/reminders";

function SummaryCard({
  title,
  value,
  description,
  icon: Icon,
  tone,
}: {
  title: string;
  value: string | number;
  description: string;
  icon: typeof AlertTriangle;
  tone: "default" | "danger" | "warning";
}) {
  const toneStyles =
    tone === "danger"
      ? "bg-red-50 text-red-950"
      : tone === "warning"
        ? "bg-amber-50 text-amber-950"
        : "bg-white text-foreground";

  return (
    <Card className={toneStyles}>
      <CardHeader className="flex flex-row items-center justify-between space-y-0">
        <div>
          <CardDescription className="text-current/70">{title}</CardDescription>
          <CardTitle className="mt-2 text-3xl">{value}</CardTitle>
        </div>
        <div className="rounded-2xl bg-black/5 p-3">
          <Icon className="h-5 w-5" />
        </div>
      </CardHeader>
      <CardContent className="text-sm text-current/80">{description}</CardContent>
    </Card>
  );
}

export default async function DashboardIndexPage() {
  const context = await getCurrentOrganizationContext();

  if (!context.organization) {
    return <OrganizationOnboarding />;
  }

  await syncReminderRuns(context.organization.id);

  const premium = hasActiveSubscription(context.organization, context.subscription);
  const [{ lowStockItems, dueToday, overdue, locationCards }, recentActivity, notifications] = await Promise.all([
    getDashboardData(context.organization.id),
    listRecentActivity(context.organization.id),
    listUnreadNotifications(context.userId),
  ]);

  return (
    <div className="space-y-8">
      <PageHeader
        eyebrow="Overview"
        title="Dashboard"
        description={
          premium
            ? "Track low stock, due checklists, overdue reminders, and recent actions across your restaurant locations."
            : "Your workspace is visible. Billing needs to be active before managers can keep updating live operational data."
        }
      />

      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
        <SummaryCard
          description="Items already at or below their reorder threshold."
          icon={PackageSearch}
          title="Low stock"
          tone={lowStockItems.length > 0 ? "danger" : "default"}
          value={lowStockItems.length}
        />
        <SummaryCard
          description="Reminder runs that need to be completed today."
          icon={BellRing}
          title="Due today"
          tone={dueToday.length > 0 ? "warning" : "default"}
          value={dueToday.length}
        />
        <SummaryCard
          description="Reminder runs that slipped past their due time."
          icon={AlertTriangle}
          title="Overdue"
          tone={overdue.length > 0 ? "danger" : "default"}
          value={overdue.length}
        />
        <SummaryCard
          description="Locations currently active inside this organization."
          icon={MapPinned}
          title="Locations"
          tone="default"
          value={locationCards.length}
        />
      </div>

      <div className="grid gap-6 xl:grid-cols-[1.1fr_0.9fr]">
        <Card>
          <CardHeader>
            <CardTitle>Urgent stock issues</CardTitle>
            <CardDescription>These items need attention before service pressure turns them into outages.</CardDescription>
          </CardHeader>
          <CardContent className="grid gap-4">
            {lowStockItems.length === 0 ? (
              <p className="text-sm text-muted">No items are below threshold right now.</p>
            ) : (
              lowStockItems.slice(0, 6).map((item) => (
                <div className="flex items-center justify-between rounded-2xl border border-red-200 bg-red-50 p-4" key={item.id}>
                  <div>
                    <p className="font-semibold text-red-950">{item.name}</p>
                    <p className="text-sm text-red-900/80">
                      {item.locations?.name ?? "Unknown location"} - {item.current_quantity} {item.unit} left
                    </p>
                  </div>
                  <Badge variant="danger">Below threshold</Badge>
                </div>
              ))
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Unread notifications</CardTitle>
            <CardDescription>In-app alerts created from due and overdue reminder runs.</CardDescription>
          </CardHeader>
          <CardContent className="grid gap-4">
            {notifications.length === 0 ? (
              <p className="text-sm text-muted">No unread notifications right now.</p>
            ) : (
              notifications.map((notification) => (
                <div className="rounded-2xl border border-line bg-white p-4" key={notification.id}>
                  <div className="flex items-center justify-between gap-3">
                    <p className="font-semibold text-foreground">{notification.title}</p>
                    <Badge variant={notification.type.includes("overdue") ? "danger" : "warning"}>
                      {notification.type.includes("overdue") ? "Overdue" : "Due"}
                    </Badge>
                  </div>
                  <p className="mt-2 text-sm text-muted">{notification.body}</p>
                  <p className="mt-3 text-xs uppercase tracking-[0.22em] text-muted">{formatRelativeTime(notification.created_at)}</p>
                </div>
              ))
            )}
          </CardContent>
        </Card>
      </div>

      <div className="grid gap-6 xl:grid-cols-[1.05fr_0.95fr]">
        <Card>
          <CardHeader>
            <CardTitle>Due and overdue reminders</CardTitle>
            <CardDescription>Staff and managers can complete open reminder runs directly from the dashboard.</CardDescription>
          </CardHeader>
          <CardContent className="grid gap-4">
            {[...overdue, ...dueToday.filter((run) => run.status !== "overdue")].slice(0, 6).map((run) => (
              <div className="rounded-2xl border border-line bg-white p-4" key={run.id}>
                <div className="mb-4 flex items-center justify-between gap-3">
                  <div>
                    <p className="font-semibold text-foreground">{run.reminders?.title ?? "Reminder"}</p>
                    <p className="text-sm text-muted">
                      {run.reminders?.locations?.name ?? "Unknown location"} - {new Date(run.due_at).toLocaleString()}
                    </p>
                  </div>
                  <Badge variant={run.status === "overdue" ? "danger" : "warning"}>{run.status}</Badge>
                </div>
                <CompleteReminderRunForm runId={run.id} />
              </div>
            ))}
            {overdue.length === 0 && dueToday.length === 0 ? <p className="text-sm text-muted">No reminder runs need action right now.</p> : null}
          </CardContent>
        </Card>

        <div className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>Per-location snapshot</CardTitle>
              <CardDescription>A quick scan of where operational pressure is building.</CardDescription>
            </CardHeader>
            <CardContent className="grid gap-4">
              {locationCards.map((location) => (
                <div className="rounded-2xl border border-line bg-white p-4" key={location.id}>
                  <div className="flex items-center justify-between gap-3">
                    <p className="font-semibold text-foreground">{location.name}</p>
                    <div className="flex gap-2">
                      <Badge variant={location.lowStockCount > 0 ? "danger" : "success"}>{location.lowStockCount} low stock</Badge>
                      <Badge variant={location.openReminderCount > 0 ? "warning" : "default"}>{location.openReminderCount} open reminders</Badge>
                    </div>
                  </div>
                </div>
              ))}
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <div className="flex items-center gap-3">
                <History className="h-4 w-4 text-primary" />
                <CardTitle>Recent activity</CardTitle>
              </div>
              <CardDescription>Key operations updates across the organization.</CardDescription>
            </CardHeader>
            <CardContent className="grid gap-4">
              {recentActivity.length === 0 ? (
                <p className="text-sm text-muted">Activity will appear as your team updates inventory and reminders.</p>
              ) : (
                recentActivity.map((entry) => (
                  <div className="rounded-2xl border border-line bg-white p-4" key={entry.id}>
                    <p className="text-sm font-medium text-foreground">{entry.message}</p>
                    <p className="mt-2 text-xs uppercase tracking-[0.22em] text-muted">{formatRelativeTime(entry.created_at)}</p>
                  </div>
                ))
              )}
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
