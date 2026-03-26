import { loadEnvFile } from "node:process";

import { createClient } from "@supabase/supabase-js";

loadEnvFile(".env.local");
loadEnvFile(".env");

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
const ownerUserId = process.env.SEED_DEMO_OWNER_USER_ID;
const ownerEmail = process.env.SEED_DEMO_OWNER_EMAIL;

if (!supabaseUrl || !serviceRoleKey || !ownerUserId || !ownerEmail) {
  throw new Error("Missing NEXT_PUBLIC_SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY, SEED_DEMO_OWNER_USER_ID, or SEED_DEMO_OWNER_EMAIL.");
}

const supabase = createClient(supabaseUrl, serviceRoleKey, {
  auth: {
    persistSession: false,
    autoRefreshToken: false,
  },
});

async function ensureOrganization() {
  const { data: existing } = await supabase
    .from("organizations")
    .select("id")
    .eq("clerk_organization_id", "seed-demo-org")
    .maybeSingle();

  if (existing) {
    return existing.id as string;
  }

  const { data, error } = await supabase
    .from("organizations")
    .insert({
      clerk_organization_id: "seed-demo-org",
      name: "Demo Bistro Group",
      slug: "demo-bistro-group",
    })
    .select("id")
    .single();

  if (error || !data) {
    throw error ?? new Error("Failed to create demo organization.");
  }

  return data.id as string;
}

async function ensureLocation(organizationId: string, name: string, code: string) {
  const { data: existing } = await supabase
    .from("locations")
    .select("id")
    .eq("organization_id", organizationId)
    .eq("name", name)
    .maybeSingle();

  if (existing) {
    return existing.id as string;
  }

  const { data, error } = await supabase
    .from("locations")
    .insert({
      organization_id: organizationId,
      name,
      code,
      city: "Chicago",
      state: "IL",
      country: "USA",
      timezone: "America/Chicago",
      created_by: ownerUserId,
    })
    .select("id")
    .single();

  if (error || !data) {
    throw error ?? new Error(`Failed to create location ${name}.`);
  }

  return data.id as string;
}

async function ensureInventoryItem(
  organizationId: string,
  locationId: string,
  item: {
    name: string;
    category: string;
    unit: string;
    current_quantity: number;
    par_level: number;
    reorder_threshold: number;
    vendor_name?: string;
  },
) {
  const { data: existing } = await supabase
    .from("inventory_items")
    .select("id")
    .eq("organization_id", organizationId)
    .eq("location_id", locationId)
    .eq("name", item.name)
    .is("archived_at", null)
    .maybeSingle();

  if (existing) {
    return existing.id as string;
  }

  const { data, error } = await supabase.from("inventory_items").insert({ organization_id: organizationId, location_id: locationId, ...item }).select("id").single();

  if (error || !data) {
    throw error ?? new Error(`Failed to create inventory item ${item.name}.`);
  }

  return data.id as string;
}

async function ensureReminder(
  organizationId: string,
  locationId: string,
  reminder: {
    title: string;
    type: "recurring" | "threshold" | "checklist";
    schedule_type: "daily" | "weekly" | "weekdays" | null;
    weekdays: number[] | null;
    due_time: string;
    inventory_item_id?: string | null;
  },
  assignment: {
    assignment_type: "role" | "user";
    role?: "owner" | "manager" | "staff";
    clerk_user_id?: string;
  },
) {
  const { data: existing } = await supabase
    .from("reminders")
    .select("id")
    .eq("organization_id", organizationId)
    .eq("location_id", locationId)
    .eq("title", reminder.title)
    .is("archived_at", null)
    .maybeSingle();

  const reminderId =
    existing?.id ||
    (
      await supabase
        .from("reminders")
        .insert({
          organization_id: organizationId,
          location_id: locationId,
          title: reminder.title,
          type: reminder.type,
          schedule_type: reminder.schedule_type,
          weekdays: reminder.weekdays,
          due_time: reminder.due_time,
          inventory_item_id: reminder.inventory_item_id ?? null,
        })
        .select("id")
        .single()
    ).data?.id;

  if (!reminderId) {
    throw new Error(`Failed to create reminder ${reminder.title}.`);
  }

  const { data: existingAssignment } = await supabase.from("reminder_assignments").select("id").eq("reminder_id", reminderId).maybeSingle();
  if (!existingAssignment) {
    await supabase.from("reminder_assignments").insert({
      reminder_id: reminderId,
      assignment_type: assignment.assignment_type,
      role: assignment.assignment_type === "role" ? assignment.role : null,
      clerk_user_id: assignment.assignment_type === "user" ? assignment.clerk_user_id : null,
    });
  }
}

async function main() {
  const organizationId = await ensureOrganization();

  await supabase.from("user_profiles").upsert(
    {
      clerk_user_id: ownerUserId,
      email: ownerEmail,
      first_name: "Demo",
      last_name: "Owner",
    },
    { onConflict: "clerk_user_id" },
  );

  await supabase.from("organization_members").upsert(
    {
      organization_id: organizationId,
      clerk_user_id: ownerUserId,
      email: ownerEmail,
      full_name: "Demo Owner",
      role: "owner",
    },
    { onConflict: "organization_id,clerk_user_id" },
  );

  await supabase.from("subscriptions").upsert({ organization_id: organizationId, status: "trialing" }, { onConflict: "organization_id" });

  const riverNorthId = await ensureLocation(organizationId, "River North", "RN-01");
  const westLoopId = await ensureLocation(organizationId, "West Loop", "WL-01");

  const chickenId = await ensureInventoryItem(organizationId, riverNorthId, {
    name: "Chicken thighs",
    category: "Protein",
    unit: "lbs",
    current_quantity: 12,
    par_level: 30,
    reorder_threshold: 15,
    vendor_name: "US Foods",
  });

  await ensureInventoryItem(organizationId, riverNorthId, {
    name: "Fryer oil",
    category: "Dry goods",
    unit: "bottles",
    current_quantity: 8,
    par_level: 12,
    reorder_threshold: 6,
    vendor_name: "Sysco",
  });

  await ensureInventoryItem(organizationId, westLoopId, {
    name: "Romaine lettuce",
    category: "Produce",
    unit: "cases",
    current_quantity: 4,
    par_level: 8,
    reorder_threshold: 3,
    vendor_name: "FreshPoint",
  });

  await ensureReminder(
    organizationId,
    riverNorthId,
    {
      title: "Morning line count",
      type: "recurring",
      schedule_type: "daily",
      weekdays: null,
      due_time: "09:00:00",
    },
    { assignment_type: "role", role: "manager" },
  );

  await ensureReminder(
    organizationId,
    westLoopId,
    {
      title: "Weekly walk-in audit",
      type: "checklist",
      schedule_type: "weekly",
      weekdays: [2],
      due_time: "15:00:00",
    },
    { assignment_type: "role", role: "staff" },
  );

  await ensureReminder(
    organizationId,
    riverNorthId,
    {
      title: "Chicken thighs low-stock alert",
      type: "threshold",
      schedule_type: null,
      weekdays: null,
      due_time: "10:00:00",
      inventory_item_id: chickenId,
    },
    { assignment_type: "user", clerk_user_id: ownerUserId },
  );

  console.log("Seeded StockPing demo data for Demo Bistro Group.");
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
