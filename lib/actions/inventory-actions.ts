"use server";

import { revalidatePath } from "next/cache";

import { assertRole, getCurrentOrganizationContext, hasActiveSubscription } from "@/lib/auth";
import { logActivity } from "@/lib/activity";
import { captureServerEvent } from "@/lib/integrations/posthog";
import { createUserSupabaseClient } from "@/lib/supabase/server";
import { inventoryItemSchema, quantityUpdateSchema, type InventoryItemInput, type QuantityUpdateInput } from "@/lib/validators/inventory";

function requirePremiumAccess(active: boolean) {
  if (!active) {
    throw new Error("Billing is required to manage inventory after the trial ends.");
  }
}

async function requireOwnedLocation(supabase: any, organizationId: string, locationId: string) {
  const { data } = await supabase
    .from("locations")
    .select("id, name")
    .eq("organization_id", organizationId)
    .eq("id", locationId)
    .single();

  if (!data) {
    throw new Error("Location access could not be verified.");
  }

  return data as { id: string; name: string };
}

export async function createInventoryItemAction(input: InventoryItemInput) {
  const parsed = inventoryItemSchema.safeParse(input);

  if (!parsed.success) {
    return { success: false, error: parsed.error.issues[0]?.message ?? "Invalid inventory details." };
  }

  try {
    const context = await getCurrentOrganizationContext();

    if (!context.organization) {
      throw new Error("Create an organization before adding inventory.");
    }

    assertRole(context.membership?.role, ["owner", "manager"]);
    requirePremiumAccess(hasActiveSubscription(context.organization, context.subscription));

    const supabase = await createUserSupabaseClient();
    const location = await requireOwnedLocation(supabase, context.organization.id, parsed.data.locationId);

    const { data, error } = await supabase
      .from("inventory_items")
      .insert({
        organization_id: context.organization.id,
        location_id: location.id,
        name: parsed.data.name,
        category: parsed.data.category,
        unit: parsed.data.unit,
        current_quantity: parsed.data.currentQuantity,
        par_level: parsed.data.parLevel,
        reorder_threshold: parsed.data.reorderThreshold,
        vendor_name: parsed.data.vendorName ?? null,
        sku: parsed.data.sku ?? null,
        notes: parsed.data.notes ?? null,
      })
      .select("id, name")
      .single();

    if (error || !data) {
      throw error ?? new Error("Failed to create inventory item.");
    }

    await logActivity(supabase, {
      organizationId: context.organization.id,
      locationId: location.id,
      actorUserId: context.userId,
      action: "inventory_item.created",
      entityType: "inventory_item",
      entityId: data.id,
      message: `Added ${data.name} to ${location.name}.`,
    });

    await captureServerEvent({
      distinctId: context.userId,
      event: "inventory item created",
      properties: {
        organizationId: context.organization.id,
        locationId: location.id,
        inventoryItemId: data.id,
      },
    });

    revalidatePath("/app");
    revalidatePath("/app/inventory");
    return { success: true };
  } catch (error) {
    return { success: false, error: error instanceof Error ? error.message : "Could not create inventory item." };
  }
}

export async function updateInventoryItemAction(itemId: string, input: InventoryItemInput) {
  const parsed = inventoryItemSchema.safeParse(input);

  if (!parsed.success) {
    return { success: false, error: parsed.error.issues[0]?.message ?? "Invalid inventory details." };
  }

  try {
    const context = await getCurrentOrganizationContext();

    if (!context.organization) {
      throw new Error("Organization required.");
    }

    assertRole(context.membership?.role, ["owner", "manager"]);
    requirePremiumAccess(hasActiveSubscription(context.organization, context.subscription));

    const supabase = await createUserSupabaseClient();
    const location = await requireOwnedLocation(supabase, context.organization.id, parsed.data.locationId);
    const { data: existingItem } = await supabase
      .from("inventory_items")
      .select("id, name")
      .eq("organization_id", context.organization.id)
      .eq("id", itemId)
      .single();

    if (!existingItem) {
      throw new Error("Inventory item not found.");
    }

    const { error } = await supabase
      .from("inventory_items")
      .update({
        location_id: location.id,
        name: parsed.data.name,
        category: parsed.data.category,
        unit: parsed.data.unit,
        current_quantity: parsed.data.currentQuantity,
        par_level: parsed.data.parLevel,
        reorder_threshold: parsed.data.reorderThreshold,
        vendor_name: parsed.data.vendorName ?? null,
        sku: parsed.data.sku ?? null,
        notes: parsed.data.notes ?? null,
      })
      .eq("id", itemId);

    if (error) {
      throw error;
    }

    await logActivity(supabase, {
      organizationId: context.organization.id,
      locationId: location.id,
      actorUserId: context.userId,
      action: "inventory_item.updated",
      entityType: "inventory_item",
      entityId: itemId,
      message: `Updated ${parsed.data.name}.`,
    });

    revalidatePath("/app");
    revalidatePath("/app/inventory");
    return { success: true };
  } catch (error) {
    return { success: false, error: error instanceof Error ? error.message : "Could not update inventory item." };
  }
}

export async function updateInventoryQuantityAction(itemId: string, input: QuantityUpdateInput) {
  const parsed = quantityUpdateSchema.safeParse(input);

  if (!parsed.success) {
    return { success: false, error: parsed.error.issues[0]?.message ?? "Invalid quantity." };
  }

  try {
    const context = await getCurrentOrganizationContext();

    if (!context.organization) {
      throw new Error("Organization required.");
    }

    assertRole(context.membership?.role, ["owner", "manager", "staff"]);
    requirePremiumAccess(hasActiveSubscription(context.organization, context.subscription));

    const supabase = await createUserSupabaseClient();
    const { data: existingItem } = await supabase
      .from("inventory_items")
      .select("id, name, location_id")
      .eq("organization_id", context.organization.id)
      .eq("id", itemId)
      .single();

    if (!existingItem) {
      throw new Error("Inventory item not found.");
    }

    const { error } = await supabase.from("inventory_items").update({ current_quantity: parsed.data.currentQuantity }).eq("id", itemId);

    if (error) {
      throw error;
    }

    await logActivity(supabase, {
      organizationId: context.organization.id,
      locationId: existingItem.location_id,
      actorUserId: context.userId,
      action: "inventory_quantity.updated",
      entityType: "inventory_item",
      entityId: itemId,
      message: `Updated ${existingItem.name} quantity to ${parsed.data.currentQuantity}.`,
      metadata: { currentQuantity: parsed.data.currentQuantity },
    });

    revalidatePath("/app");
    revalidatePath("/app/inventory");
    return { success: true };
  } catch (error) {
    return { success: false, error: error instanceof Error ? error.message : "Could not update quantity." };
  }
}

export async function archiveInventoryItemAction(itemId: string) {
  try {
    const context = await getCurrentOrganizationContext();

    if (!context.organization) {
      throw new Error("Organization required.");
    }

    assertRole(context.membership?.role, ["owner", "manager"]);
    requirePremiumAccess(hasActiveSubscription(context.organization, context.subscription));

    const supabase = await createUserSupabaseClient();
    const { data: existingItem } = await supabase
      .from("inventory_items")
      .select("id, name, location_id")
      .eq("organization_id", context.organization.id)
      .eq("id", itemId)
      .single();

    if (!existingItem) {
      throw new Error("Inventory item not found.");
    }

    const { error } = await supabase.from("inventory_items").update({ archived_at: new Date().toISOString() }).eq("id", itemId);

    if (error) {
      throw error;
    }

    await logActivity(supabase, {
      organizationId: context.organization.id,
      locationId: existingItem.location_id,
      actorUserId: context.userId,
      action: "inventory_item.archived",
      entityType: "inventory_item",
      entityId: itemId,
      message: `Archived ${existingItem.name}.`,
    });

    revalidatePath("/app");
    revalidatePath("/app/inventory");
    return { success: true };
  } catch (error) {
    return { success: false, error: error instanceof Error ? error.message : "Could not archive inventory item." };
  }
}
