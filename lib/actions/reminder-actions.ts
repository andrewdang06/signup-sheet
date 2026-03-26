"use server";

import { revalidatePath } from "next/cache";

import { assertRole, getCurrentOrganizationContext, hasActiveSubscription } from "@/lib/auth";
import { logActivity } from "@/lib/activity";
import { captureServerEvent } from "@/lib/integrations/posthog";
import { syncReminderRuns } from "@/lib/reminders";
import { createUserSupabaseClient } from "@/lib/supabase/server";
import {
  reminderCompletionSchema,
  reminderSchema,
  type ReminderCompletionInput,
  type ReminderInput,
} from "@/lib/validators/reminder";

function requirePremiumAccess(active: boolean) {
  if (!active) {
    throw new Error("Billing is required to manage reminders after the trial ends.");
  }
}

async function verifyLocation(supabase: any, organizationId: string, locationId: string) {
  const { data } = await supabase.from("locations").select("id, name").eq("organization_id", organizationId).eq("id", locationId).single();

  if (!data) {
    throw new Error("Location access could not be verified.");
  }

  return data as { id: string; name: string };
}

export async function createReminderAction(input: ReminderInput) {
  const parsed = reminderSchema.safeParse(input);

  if (!parsed.success) {
    return { success: false, error: parsed.error.issues[0]?.message ?? "Invalid reminder." };
  }

  try {
    const context = await getCurrentOrganizationContext();
    if (!context.organization) {
      throw new Error("Create an organization before adding reminders.");
    }

    assertRole(context.membership?.role, ["owner", "manager"]);
    requirePremiumAccess(hasActiveSubscription(context.organization, context.subscription));

    const supabase = await createUserSupabaseClient();
    const location = await verifyLocation(supabase, context.organization.id, parsed.data.locationId);

    if (parsed.data.inventoryItemId) {
      const { data: item } = await supabase
        .from("inventory_items")
        .select("id")
        .eq("organization_id", context.organization.id)
        .eq("location_id", location.id)
        .eq("id", parsed.data.inventoryItemId)
        .single();

      if (!item) {
        throw new Error("Inventory item could not be verified for this location.");
      }
    }

    const { data, error } = await supabase
      .from("reminders")
      .insert({
        organization_id: context.organization.id,
        location_id: location.id,
        inventory_item_id: parsed.data.inventoryItemId ?? null,
        title: parsed.data.title,
        description: parsed.data.description ?? null,
        type: parsed.data.type,
        schedule_type: parsed.data.type === "threshold" ? null : parsed.data.scheduleType,
        weekdays:
          parsed.data.type === "threshold" || parsed.data.scheduleType === "daily"
            ? null
            : parsed.data.weekdays,
        due_time: `${parsed.data.dueTime}:00`,
        is_active: true,
      })
      .select("id")
      .single();

    if (error || !data) {
      throw error ?? new Error("Failed to create reminder.");
    }

    await supabase.from("reminder_assignments").insert({
      reminder_id: data.id,
      assignment_type: parsed.data.assignmentType,
      role: parsed.data.assignmentType === "role" ? parsed.data.role : null,
      clerk_user_id: parsed.data.assignmentType === "user" ? parsed.data.assigneeUserId : null,
    });

    await logActivity(supabase, {
      organizationId: context.organization.id,
      locationId: location.id,
      actorUserId: context.userId,
      action: "reminder.created",
      entityType: "reminder",
      entityId: data.id,
      message: `Created reminder ${parsed.data.title}.`,
    });

    await captureServerEvent({
      distinctId: context.userId,
      event: "reminder created",
      properties: {
        organizationId: context.organization.id,
        reminderId: data.id,
        type: parsed.data.type,
      },
    });

    await syncReminderRuns(context.organization.id);
    revalidatePath("/app");
    revalidatePath("/app/reminders");
    return { success: true };
  } catch (error) {
    return { success: false, error: error instanceof Error ? error.message : "Could not create reminder." };
  }
}

export async function updateReminderAction(reminderId: string, input: ReminderInput) {
  const parsed = reminderSchema.safeParse(input);

  if (!parsed.success) {
    return { success: false, error: parsed.error.issues[0]?.message ?? "Invalid reminder." };
  }

  try {
    const context = await getCurrentOrganizationContext();
    if (!context.organization) {
      throw new Error("Organization required.");
    }

    assertRole(context.membership?.role, ["owner", "manager"]);
    requirePremiumAccess(hasActiveSubscription(context.organization, context.subscription));

    const supabase = await createUserSupabaseClient();
    const location = await verifyLocation(supabase, context.organization.id, parsed.data.locationId);

    const { data: existingReminder } = await supabase
      .from("reminders")
      .select("id")
      .eq("organization_id", context.organization.id)
      .eq("id", reminderId)
      .single();

    if (!existingReminder) {
      throw new Error("Reminder not found.");
    }

    const { error } = await supabase
      .from("reminders")
      .update({
        location_id: location.id,
        inventory_item_id: parsed.data.inventoryItemId ?? null,
        title: parsed.data.title,
        description: parsed.data.description ?? null,
        type: parsed.data.type,
        schedule_type: parsed.data.type === "threshold" ? null : parsed.data.scheduleType,
        weekdays:
          parsed.data.type === "threshold" || parsed.data.scheduleType === "daily"
            ? null
            : parsed.data.weekdays,
        due_time: `${parsed.data.dueTime}:00`,
      })
      .eq("id", reminderId);

    if (error) {
      throw error;
    }

    await supabase.from("reminder_assignments").delete().eq("reminder_id", reminderId);
    await supabase.from("reminder_assignments").insert({
      reminder_id: reminderId,
      assignment_type: parsed.data.assignmentType,
      role: parsed.data.assignmentType === "role" ? parsed.data.role : null,
      clerk_user_id: parsed.data.assignmentType === "user" ? parsed.data.assigneeUserId : null,
    });

    await logActivity(supabase, {
      organizationId: context.organization.id,
      locationId: location.id,
      actorUserId: context.userId,
      action: "reminder.updated",
      entityType: "reminder",
      entityId: reminderId,
      message: `Updated reminder ${parsed.data.title}.`,
    });

    await syncReminderRuns(context.organization.id);
    revalidatePath("/app");
    revalidatePath("/app/reminders");
    return { success: true };
  } catch (error) {
    return { success: false, error: error instanceof Error ? error.message : "Could not update reminder." };
  }
}

export async function archiveReminderAction(reminderId: string) {
  try {
    const context = await getCurrentOrganizationContext();
    if (!context.organization) {
      throw new Error("Organization required.");
    }

    assertRole(context.membership?.role, ["owner", "manager"]);
    requirePremiumAccess(hasActiveSubscription(context.organization, context.subscription));

    const supabase = await createUserSupabaseClient();
    const { data: reminder } = await supabase
      .from("reminders")
      .select("id, title, location_id")
      .eq("organization_id", context.organization.id)
      .eq("id", reminderId)
      .single();

    if (!reminder) {
      throw new Error("Reminder not found.");
    }

    const { error } = await supabase.from("reminders").update({ archived_at: new Date().toISOString(), is_active: false }).eq("id", reminderId);

    if (error) {
      throw error;
    }

    await logActivity(supabase, {
      organizationId: context.organization.id,
      locationId: reminder.location_id,
      actorUserId: context.userId,
      action: "reminder.archived",
      entityType: "reminder",
      entityId: reminderId,
      message: `Archived reminder ${reminder.title}.`,
    });

    revalidatePath("/app");
    revalidatePath("/app/reminders");
    return { success: true };
  } catch (error) {
    return { success: false, error: error instanceof Error ? error.message : "Could not archive reminder." };
  }
}

export async function completeReminderRunAction(runId: string, input: ReminderCompletionInput) {
  const parsed = reminderCompletionSchema.safeParse(input);

  if (!parsed.success) {
    return { success: false, error: parsed.error.issues[0]?.message ?? "Invalid completion details." };
  }

  try {
    const context = await getCurrentOrganizationContext();
    if (!context.organization) {
      throw new Error("Organization required.");
    }

    const supabase = await createUserSupabaseClient();
    const { data: run } = await supabase
      .from("reminder_runs")
      .select("id, organization_id, location_id, reminder_id, reminders(title)")
      .eq("organization_id", context.organization.id)
      .eq("id", runId)
      .single();

    if (!run) {
      throw new Error("Reminder run not found.");
    }

    const { error } = await supabase
      .from("reminder_runs")
      .update({
        status: "completed",
        completed_at: new Date().toISOString(),
        completed_by: context.userId,
        completion_notes: parsed.data.completionNotes ?? null,
      })
      .eq("id", runId);

    if (error) {
      throw error;
    }

    await logActivity(supabase, {
      organizationId: context.organization.id,
      locationId: run.location_id,
      actorUserId: context.userId,
      action: "reminder.completed",
      entityType: "reminder_run",
      entityId: runId,
      message: `Completed ${run.reminders?.title ?? "reminder"}.`,
    });

    await captureServerEvent({
      distinctId: context.userId,
      event: "reminder completed",
      properties: {
        organizationId: context.organization.id,
        reminderRunId: runId,
      },
    });

    revalidatePath("/app");
    revalidatePath("/app/reminders");
    return { success: true };
  } catch (error) {
    return { success: false, error: error instanceof Error ? error.message : "Could not complete reminder." };
  }
}
