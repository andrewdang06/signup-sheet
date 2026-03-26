"use server";

import { revalidatePath } from "next/cache";

import { assertRole, getCurrentOrganizationContext, hasActiveSubscription } from "@/lib/auth";
import { logActivity } from "@/lib/activity";
import { captureServerEvent } from "@/lib/integrations/posthog";
import { createUserSupabaseClient } from "@/lib/supabase/server";
import { locationSchema, type LocationInput } from "@/lib/validators/location";

function requirePremiumAccess(active: boolean) {
  if (!active) {
    throw new Error("Billing is required to manage locations after the trial ends.");
  }
}

export async function createLocationAction(input: LocationInput) {
  const parsed = locationSchema.safeParse(input);

  if (!parsed.success) {
    return { success: false, error: parsed.error.issues[0]?.message ?? "Invalid location details." };
  }

  try {
    const context = await getCurrentOrganizationContext();

    if (!context.organization) {
      throw new Error("Create an organization before adding a location.");
    }

    assertRole(context.membership?.role, ["owner", "manager"]);
    requirePremiumAccess(hasActiveSubscription(context.organization, context.subscription));

    const supabase = await createUserSupabaseClient();
    const { data, error } = await supabase
      .from("locations")
      .insert({
        organization_id: context.organization.id,
        name: parsed.data.name,
        code: parsed.data.code ?? null,
        address_line_1: parsed.data.addressLine1 ?? null,
        address_line_2: parsed.data.addressLine2 ?? null,
        city: parsed.data.city ?? null,
        state: parsed.data.state ?? null,
        postal_code: parsed.data.postalCode ?? null,
        country: parsed.data.country ?? null,
        timezone: parsed.data.timezone,
        created_by: context.userId,
      })
      .select("id, name")
      .single();

    if (error || !data) {
      throw error ?? new Error("Failed to create location.");
    }

    await logActivity(supabase, {
      organizationId: context.organization.id,
      locationId: data.id,
      actorUserId: context.userId,
      action: "location.created",
      entityType: "location",
      entityId: data.id,
      message: `Created location ${data.name}.`,
    });

    await captureServerEvent({
      distinctId: context.userId,
      event: "location created",
      properties: {
        organizationId: context.organization.id,
        locationId: data.id,
      },
    });

    revalidatePath("/app");
    revalidatePath("/app/locations");
    return { success: true };
  } catch (error) {
    return { success: false, error: error instanceof Error ? error.message : "Could not create location." };
  }
}

export async function updateLocationAction(locationId: string, input: LocationInput) {
  const parsed = locationSchema.safeParse(input);

  if (!parsed.success) {
    return { success: false, error: parsed.error.issues[0]?.message ?? "Invalid location details." };
  }

  try {
    const context = await getCurrentOrganizationContext();

    if (!context.organization) {
      throw new Error("Organization required.");
    }

    assertRole(context.membership?.role, ["owner", "manager"]);
    requirePremiumAccess(hasActiveSubscription(context.organization, context.subscription));

    const supabase = await createUserSupabaseClient();
    const { data: existingLocation } = await supabase
      .from("locations")
      .select("id, organization_id, name")
      .eq("organization_id", context.organization.id)
      .eq("id", locationId)
      .single();

    if (!existingLocation) {
      throw new Error("Location not found.");
    }

    const { error } = await supabase
      .from("locations")
      .update({
        name: parsed.data.name,
        code: parsed.data.code ?? null,
        address_line_1: parsed.data.addressLine1 ?? null,
        address_line_2: parsed.data.addressLine2 ?? null,
        city: parsed.data.city ?? null,
        state: parsed.data.state ?? null,
        postal_code: parsed.data.postalCode ?? null,
        country: parsed.data.country ?? null,
        timezone: parsed.data.timezone,
      })
      .eq("id", existingLocation.id);

    if (error) {
      throw error;
    }

    await logActivity(supabase, {
      organizationId: context.organization.id,
      locationId: existingLocation.id,
      actorUserId: context.userId,
      action: "location.updated",
      entityType: "location",
      entityId: existingLocation.id,
      message: `Updated location ${parsed.data.name}.`,
    });

    revalidatePath("/app");
    revalidatePath("/app/locations");
    return { success: true };
  } catch (error) {
    return { success: false, error: error instanceof Error ? error.message : "Could not update location." };
  }
}

export async function deleteLocationAction(locationId: string) {
  try {
    const context = await getCurrentOrganizationContext();

    if (!context.organization) {
      throw new Error("Organization required.");
    }

    assertRole(context.membership?.role, ["owner"]);
    requirePremiumAccess(hasActiveSubscription(context.organization, context.subscription));

    const supabase = await createUserSupabaseClient();
    const [{ count: inventoryCount }, { count: reminderCount }, { data: existingLocation }] = await Promise.all([
      supabase.from("inventory_items").select("*", { head: true, count: "exact" }).eq("location_id", locationId),
      supabase.from("reminders").select("*", { head: true, count: "exact" }).eq("location_id", locationId).is("archived_at", null),
      supabase.from("locations").select("id, name").eq("organization_id", context.organization.id).eq("id", locationId).single(),
    ]);

    if (!existingLocation) {
      throw new Error("Location not found.");
    }

    if ((inventoryCount ?? 0) > 0 || (reminderCount ?? 0) > 0) {
      throw new Error("Delete inventory items and reminders for this location before removing it.");
    }

    const { error } = await supabase.from("locations").delete().eq("id", locationId);

    if (error) {
      throw error;
    }

    await logActivity(supabase, {
      organizationId: context.organization.id,
      actorUserId: context.userId,
      action: "location.deleted",
      entityType: "location",
      entityId: locationId,
      message: `Deleted location ${existingLocation.name}.`,
    });

    revalidatePath("/app");
    revalidatePath("/app/locations");
    return { success: true };
  } catch (error) {
    return { success: false, error: error instanceof Error ? error.message : "Could not delete location." };
  }
}
