create extension if not exists pgcrypto;

do $$
begin
  if not exists (select 1 from pg_type where typname = 'app_role') then
    create type public.app_role as enum ('owner', 'manager', 'staff');
  end if;

  if not exists (select 1 from pg_type where typname = 'reminder_type') then
    create type public.reminder_type as enum ('recurring', 'threshold', 'checklist');
  end if;

  if not exists (select 1 from pg_type where typname = 'reminder_schedule') then
    create type public.reminder_schedule as enum ('daily', 'weekly', 'weekdays');
  end if;

  if not exists (select 1 from pg_type where typname = 'reminder_run_status') then
    create type public.reminder_run_status as enum ('pending', 'completed', 'overdue', 'dismissed');
  end if;

  if not exists (select 1 from pg_type where typname = 'notification_channel') then
    create type public.notification_channel as enum ('in_app', 'email');
  end if;

  if not exists (select 1 from pg_type where typname = 'subscription_status') then
    create type public.subscription_status as enum ('trialing', 'active', 'past_due', 'canceled', 'incomplete', 'inactive');
  end if;
end $$;

create or replace function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = timezone('utc', now());
  return new;
end;
$$;

create or replace function public.auth_user_id()
returns text
language sql
stable
as $$
  select coalesce(auth.jwt() ->> 'sub', '');
$$;

create or replace function public.is_org_member(target_org_id uuid)
returns boolean
language sql
stable
as $$
  select exists(
    select 1
    from public.organization_members member
    where member.organization_id = target_org_id
      and member.clerk_user_id = public.auth_user_id()
  );
$$;

create or replace function public.has_org_role(target_org_id uuid, allowed_roles public.app_role[])
returns boolean
language sql
stable
as $$
  select exists(
    select 1
    from public.organization_members member
    where member.organization_id = target_org_id
      and member.clerk_user_id = public.auth_user_id()
      and member.role = any(allowed_roles)
  );
$$;

create table if not exists public.organizations (
  id uuid primary key default gen_random_uuid(),
  clerk_organization_id text not null unique,
  name text not null,
  slug text not null unique,
  trial_ends_at timestamptz not null default (timezone('utc', now()) + interval '14 days'),
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now())
);

create table if not exists public.user_profiles (
  clerk_user_id text primary key,
  email text not null,
  first_name text,
  last_name text,
  image_url text,
  last_seen_at timestamptz,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now())
);

create table if not exists public.organization_members (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations(id) on delete cascade,
  clerk_user_id text not null references public.user_profiles(clerk_user_id) on delete cascade,
  email text,
  full_name text,
  role public.app_role not null default 'staff',
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now()),
  unique (organization_id, clerk_user_id)
);

create table if not exists public.locations (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations(id) on delete cascade,
  name text not null,
  code text,
  address_line_1 text,
  address_line_2 text,
  city text,
  state text,
  postal_code text,
  country text,
  timezone text not null default 'America/Chicago',
  created_by text references public.user_profiles(clerk_user_id) on delete set null,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now())
);

create table if not exists public.inventory_items (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations(id) on delete cascade,
  location_id uuid not null references public.locations(id) on delete cascade,
  name text not null,
  category text not null,
  unit text not null,
  current_quantity numeric(12,2) not null default 0,
  par_level numeric(12,2) not null default 0,
  reorder_threshold numeric(12,2) not null default 0,
  vendor_name text,
  sku text,
  notes text,
  archived_at timestamptz,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now()),
  constraint inventory_quantities_non_negative check (
    current_quantity >= 0 and par_level >= 0 and reorder_threshold >= 0
  )
);

create table if not exists public.reminders (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations(id) on delete cascade,
  location_id uuid not null references public.locations(id) on delete cascade,
  inventory_item_id uuid references public.inventory_items(id) on delete set null,
  title text not null,
  description text,
  type public.reminder_type not null,
  schedule_type public.reminder_schedule,
  weekdays smallint[],
  due_time time not null default '09:00:00',
  is_active boolean not null default true,
  archived_at timestamptz,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now()),
  constraint reminders_schedule_required check (
    (type = 'threshold' and schedule_type is null)
    or (type <> 'threshold' and schedule_type is not null)
  ),
  constraint reminders_inventory_threshold check (
    (type = 'threshold' and inventory_item_id is not null)
    or (type <> 'threshold')
  )
);

create table if not exists public.reminder_assignments (
  id uuid primary key default gen_random_uuid(),
  reminder_id uuid not null references public.reminders(id) on delete cascade,
  assignment_type text not null check (assignment_type in ('role', 'user')),
  role public.app_role,
  clerk_user_id text references public.user_profiles(clerk_user_id) on delete cascade,
  created_at timestamptz not null default timezone('utc', now()),
  constraint reminder_assignments_target check (
    (assignment_type = 'role' and role is not null and clerk_user_id is null)
    or (assignment_type = 'user' and clerk_user_id is not null and role is null)
  )
);

create table if not exists public.reminder_runs (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations(id) on delete cascade,
  location_id uuid not null references public.locations(id) on delete cascade,
  reminder_id uuid not null references public.reminders(id) on delete cascade,
  due_at timestamptz not null,
  status public.reminder_run_status not null default 'pending',
  completed_at timestamptz,
  completed_by text references public.user_profiles(clerk_user_id) on delete set null,
  completion_notes text,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now()),
  unique (reminder_id, due_at)
);

create table if not exists public.notifications (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations(id) on delete cascade,
  location_id uuid references public.locations(id) on delete cascade,
  clerk_user_id text not null references public.user_profiles(clerk_user_id) on delete cascade,
  channel public.notification_channel not null default 'in_app',
  type text not null,
  title text not null,
  body text not null,
  related_type text,
  related_id uuid,
  read_at timestamptz,
  created_at timestamptz not null default timezone('utc', now())
);

create table if not exists public.activity_logs (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations(id) on delete cascade,
  location_id uuid references public.locations(id) on delete cascade,
  actor_user_id text references public.user_profiles(clerk_user_id) on delete set null,
  action text not null,
  entity_type text not null,
  entity_id uuid,
  message text not null,
  metadata jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default timezone('utc', now())
);

create table if not exists public.subscriptions (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null unique references public.organizations(id) on delete cascade,
  stripe_customer_id text unique,
  stripe_subscription_id text unique,
  stripe_price_id text,
  status public.subscription_status not null default 'trialing',
  current_period_start timestamptz,
  current_period_end timestamptz,
  cancel_at_period_end boolean not null default false,
  trial_ends_at timestamptz,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now())
);

create index if not exists idx_org_members_user on public.organization_members (clerk_user_id);
create index if not exists idx_locations_org on public.locations (organization_id);
create index if not exists idx_inventory_org_location on public.inventory_items (organization_id, location_id);
create index if not exists idx_inventory_low_stock on public.inventory_items (organization_id, location_id, reorder_threshold, current_quantity) where archived_at is null;
create index if not exists idx_reminders_org_location on public.reminders (organization_id, location_id) where archived_at is null;
create index if not exists idx_reminder_runs_due on public.reminder_runs (organization_id, due_at, status);
create index if not exists idx_notifications_user on public.notifications (clerk_user_id, read_at, created_at desc);
create index if not exists idx_activity_logs_org_created on public.activity_logs (organization_id, created_at desc);

drop trigger if exists set_organizations_updated_at on public.organizations;
create trigger set_organizations_updated_at before update on public.organizations for each row execute function public.set_updated_at();

drop trigger if exists set_user_profiles_updated_at on public.user_profiles;
create trigger set_user_profiles_updated_at before update on public.user_profiles for each row execute function public.set_updated_at();

drop trigger if exists set_organization_members_updated_at on public.organization_members;
create trigger set_organization_members_updated_at before update on public.organization_members for each row execute function public.set_updated_at();

drop trigger if exists set_locations_updated_at on public.locations;
create trigger set_locations_updated_at before update on public.locations for each row execute function public.set_updated_at();

drop trigger if exists set_inventory_items_updated_at on public.inventory_items;
create trigger set_inventory_items_updated_at before update on public.inventory_items for each row execute function public.set_updated_at();

drop trigger if exists set_reminders_updated_at on public.reminders;
create trigger set_reminders_updated_at before update on public.reminders for each row execute function public.set_updated_at();

drop trigger if exists set_reminder_runs_updated_at on public.reminder_runs;
create trigger set_reminder_runs_updated_at before update on public.reminder_runs for each row execute function public.set_updated_at();

drop trigger if exists set_subscriptions_updated_at on public.subscriptions;
create trigger set_subscriptions_updated_at before update on public.subscriptions for each row execute function public.set_updated_at();
