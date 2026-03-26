alter table public.organizations enable row level security;
alter table public.user_profiles enable row level security;
alter table public.organization_members enable row level security;
alter table public.locations enable row level security;
alter table public.inventory_items enable row level security;
alter table public.reminders enable row level security;
alter table public.reminder_assignments enable row level security;
alter table public.reminder_runs enable row level security;
alter table public.notifications enable row level security;
alter table public.activity_logs enable row level security;
alter table public.subscriptions enable row level security;

drop policy if exists "organizations_select_members" on public.organizations;
create policy "organizations_select_members"
on public.organizations
for select
to authenticated
using (public.is_org_member(id));

drop policy if exists "organizations_update_owners" on public.organizations;
create policy "organizations_update_owners"
on public.organizations
for update
to authenticated
using (public.has_org_role(id, array['owner']::public.app_role[]))
with check (public.has_org_role(id, array['owner']::public.app_role[]));

drop policy if exists "user_profiles_self_select" on public.user_profiles;
create policy "user_profiles_self_select"
on public.user_profiles
for select
to authenticated
using (
  clerk_user_id = public.auth_user_id()
  or exists (
    select 1
    from public.organization_members member
    where member.organization_id in (
      select organization_id
      from public.organization_members own_membership
      where own_membership.clerk_user_id = public.auth_user_id()
    )
      and member.clerk_user_id = user_profiles.clerk_user_id
  )
);

drop policy if exists "user_profiles_self_write" on public.user_profiles;
create policy "user_profiles_self_write"
on public.user_profiles
for all
to authenticated
using (clerk_user_id = public.auth_user_id())
with check (clerk_user_id = public.auth_user_id());

drop policy if exists "org_members_select_members" on public.organization_members;
create policy "org_members_select_members"
on public.organization_members
for select
to authenticated
using (public.is_org_member(organization_id));

drop policy if exists "org_members_manage_owners" on public.organization_members;
create policy "org_members_manage_owners"
on public.organization_members
for all
to authenticated
using (public.has_org_role(organization_id, array['owner']::public.app_role[]))
with check (public.has_org_role(organization_id, array['owner']::public.app_role[]));

drop policy if exists "locations_select_members" on public.locations;
create policy "locations_select_members"
on public.locations
for select
to authenticated
using (public.is_org_member(organization_id));

drop policy if exists "locations_write_managers" on public.locations;
create policy "locations_write_managers"
on public.locations
for all
to authenticated
using (public.has_org_role(organization_id, array['owner', 'manager']::public.app_role[]))
with check (public.has_org_role(organization_id, array['owner', 'manager']::public.app_role[]));

drop policy if exists "inventory_select_members" on public.inventory_items;
create policy "inventory_select_members"
on public.inventory_items
for select
to authenticated
using (public.is_org_member(organization_id));

drop policy if exists "inventory_write_managers" on public.inventory_items;
create policy "inventory_write_managers"
on public.inventory_items
for all
to authenticated
using (public.has_org_role(organization_id, array['owner', 'manager']::public.app_role[]))
with check (public.has_org_role(organization_id, array['owner', 'manager']::public.app_role[]));

drop policy if exists "reminders_select_members" on public.reminders;
create policy "reminders_select_members"
on public.reminders
for select
to authenticated
using (public.is_org_member(organization_id));

drop policy if exists "reminders_write_managers" on public.reminders;
create policy "reminders_write_managers"
on public.reminders
for all
to authenticated
using (public.has_org_role(organization_id, array['owner', 'manager']::public.app_role[]))
with check (public.has_org_role(organization_id, array['owner', 'manager']::public.app_role[]));

drop policy if exists "reminder_assignments_select_members" on public.reminder_assignments;
create policy "reminder_assignments_select_members"
on public.reminder_assignments
for select
to authenticated
using (
  exists (
    select 1
    from public.reminders reminder
    where reminder.id = reminder_assignments.reminder_id
      and public.is_org_member(reminder.organization_id)
  )
);

drop policy if exists "reminder_assignments_write_managers" on public.reminder_assignments;
create policy "reminder_assignments_write_managers"
on public.reminder_assignments
for all
to authenticated
using (
  exists (
    select 1
    from public.reminders reminder
    where reminder.id = reminder_assignments.reminder_id
      and public.has_org_role(reminder.organization_id, array['owner', 'manager']::public.app_role[])
  )
)
with check (
  exists (
    select 1
    from public.reminders reminder
    where reminder.id = reminder_assignments.reminder_id
      and public.has_org_role(reminder.organization_id, array['owner', 'manager']::public.app_role[])
  )
);

drop policy if exists "reminder_runs_select_members" on public.reminder_runs;
create policy "reminder_runs_select_members"
on public.reminder_runs
for select
to authenticated
using (public.is_org_member(organization_id));

drop policy if exists "reminder_runs_update_members" on public.reminder_runs;
create policy "reminder_runs_update_members"
on public.reminder_runs
for update
to authenticated
using (public.is_org_member(organization_id))
with check (public.is_org_member(organization_id));

drop policy if exists "reminder_runs_insert_managers" on public.reminder_runs;
create policy "reminder_runs_insert_managers"
on public.reminder_runs
for insert
to authenticated
with check (public.has_org_role(organization_id, array['owner', 'manager']::public.app_role[]));

drop policy if exists "notifications_select_own" on public.notifications;
create policy "notifications_select_own"
on public.notifications
for select
to authenticated
using (clerk_user_id = public.auth_user_id());

drop policy if exists "notifications_update_own" on public.notifications;
create policy "notifications_update_own"
on public.notifications
for update
to authenticated
using (clerk_user_id = public.auth_user_id())
with check (clerk_user_id = public.auth_user_id());

drop policy if exists "activity_logs_select_members" on public.activity_logs;
create policy "activity_logs_select_members"
on public.activity_logs
for select
to authenticated
using (public.is_org_member(organization_id));

drop policy if exists "activity_logs_insert_members" on public.activity_logs;
create policy "activity_logs_insert_members"
on public.activity_logs
for insert
to authenticated
with check (public.is_org_member(organization_id));

drop policy if exists "subscriptions_select_members" on public.subscriptions;
create policy "subscriptions_select_members"
on public.subscriptions
for select
to authenticated
using (public.is_org_member(organization_id));

drop policy if exists "subscriptions_update_owners" on public.subscriptions;
create policy "subscriptions_update_owners"
on public.subscriptions
for all
to authenticated
using (public.has_org_role(organization_id, array['owner']::public.app_role[]))
with check (public.has_org_role(organization_id, array['owner']::public.app_role[]));
