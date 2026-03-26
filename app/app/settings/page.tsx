import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { PageHeader } from "@/components/ui/page-header";
import { requireOrganizationContext } from "@/lib/auth";
import { listOrganizationMembers } from "@/lib/queries/members";

export default async function SettingsPage() {
  const context = await requireOrganizationContext();
  const members = await listOrganizationMembers(context.organization.id);

  return (
    <div className="space-y-8">
      <PageHeader
        eyebrow="Settings"
        title="Organization settings"
        description="Review the current restaurant organization and the team members who can access this workspace."
      />

      <div className="grid gap-6 xl:grid-cols-[420px_minmax(0,1fr)]">
        <Card>
          <CardHeader>
            <CardTitle>Organization</CardTitle>
            <CardDescription>Core tenant information synced from Clerk organizations.</CardDescription>
          </CardHeader>
          <CardContent className="space-y-3 text-sm">
            <div className="rounded-2xl bg-stone-100 p-4">
              <p className="text-xs uppercase tracking-[0.22em] text-muted">Name</p>
              <p className="mt-1 font-semibold text-foreground">{context.organization.name}</p>
            </div>
            <div className="rounded-2xl bg-stone-100 p-4">
              <p className="text-xs uppercase tracking-[0.22em] text-muted">Slug</p>
              <p className="mt-1 font-semibold text-foreground">{context.organization.slug}</p>
            </div>
            <div className="rounded-2xl bg-stone-100 p-4">
              <p className="text-xs uppercase tracking-[0.22em] text-muted">Your role</p>
              <p className="mt-1 font-semibold capitalize text-foreground">{context.membership?.role ?? "member"}</p>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Team members</CardTitle>
            <CardDescription>Roles determine who can manage locations, inventory, reminders, and billing.</CardDescription>
          </CardHeader>
          <CardContent className="grid gap-4">
            {members.map((member) => (
              <div className="flex flex-col gap-2 rounded-2xl border border-line bg-white p-4 md:flex-row md:items-center md:justify-between" key={member.clerk_user_id}>
                <div>
                  <p className="font-semibold text-foreground">{member.full_name || member.email || member.clerk_user_id}</p>
                  <p className="text-sm text-muted">{member.email}</p>
                </div>
                <p className="text-sm font-medium capitalize text-foreground">{member.role}</p>
              </div>
            ))}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
