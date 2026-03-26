import { z } from "zod";

import { optionalTrimmedString, requiredNumber } from "@/lib/validators/shared";

export const inventoryItemSchema = z.object({
  locationId: z.string().uuid("Choose a location."),
  name: z.string().trim().min(2, "Item name is required."),
  category: z.string().trim().min(2, "Category is required."),
  unit: z.string().trim().min(1, "Unit is required."),
  currentQuantity: requiredNumber,
  parLevel: requiredNumber,
  reorderThreshold: requiredNumber,
  vendorName: optionalTrimmedString,
  sku: optionalTrimmedString,
  notes: optionalTrimmedString,
});

export const quantityUpdateSchema = z.object({
  currentQuantity: requiredNumber,
});

export type InventoryItemInput = z.infer<typeof inventoryItemSchema>;
export type QuantityUpdateInput = z.infer<typeof quantityUpdateSchema>;
