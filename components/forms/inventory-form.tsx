"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";

import {
  archiveInventoryItemAction,
  createInventoryItemAction,
  updateInventoryItemAction,
  updateInventoryQuantityAction,
} from "@/lib/actions/inventory-actions";
import { inventoryItemSchema, quantityUpdateSchema, type InventoryItemInput } from "@/lib/validators/inventory";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";

interface LocationOption {
  id: string;
  name: string;
}

export function InventoryItemForm({
  mode,
  itemId,
  locations,
  defaultValues,
}: {
  mode: "create" | "edit";
  itemId?: string;
  locations: LocationOption[];
  defaultValues?: Partial<InventoryItemInput>;
}) {
  const router = useRouter();
  const [error, setError] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();
  const form = useForm<InventoryItemInput>({
    resolver: zodResolver(inventoryItemSchema),
    defaultValues: {
      locationId: defaultValues?.locationId ?? locations[0]?.id ?? "",
      name: defaultValues?.name ?? "",
      category: defaultValues?.category ?? "",
      unit: defaultValues?.unit ?? "",
      currentQuantity: defaultValues?.currentQuantity ?? 0,
      parLevel: defaultValues?.parLevel ?? 0,
      reorderThreshold: defaultValues?.reorderThreshold ?? 0,
      vendorName: defaultValues?.vendorName ?? "",
      sku: defaultValues?.sku ?? "",
      notes: defaultValues?.notes ?? "",
    },
  });

  const onSubmit = form.handleSubmit((values) => {
    setError(null);

    startTransition(async () => {
      const result =
        mode === "create" ? await createInventoryItemAction(values) : await updateInventoryItemAction(itemId ?? "", values);

      if (!result.success) {
        setError(result.error ?? "Could not save inventory item.");
        return;
      }

      if (mode === "create") {
        form.reset({
          locationId: locations[0]?.id ?? "",
          name: "",
          category: "",
          unit: "",
          currentQuantity: 0,
          parLevel: 0,
          reorderThreshold: 0,
          vendorName: "",
          sku: "",
          notes: "",
        });
      }

      router.refresh();
    });
  });

  return (
    <form className="space-y-4" onSubmit={onSubmit}>
      <div className="grid gap-4 md:grid-cols-2">
        <div className="space-y-2">
          <Label htmlFor={`${mode}-inventory-location`}>Location</Label>
          <Select id={`${mode}-inventory-location`} {...form.register("locationId")}>
            {locations.map((location) => (
              <option key={location.id} value={location.id}>
                {location.name}
              </option>
            ))}
          </Select>
          <FormError message={form.formState.errors.locationId?.message} />
        </div>
        <div className="space-y-2">
          <Label htmlFor={`${mode}-inventory-name`}>Item name</Label>
          <Input id={`${mode}-inventory-name`} placeholder="Chicken thighs" {...form.register("name")} />
          <FormError message={form.formState.errors.name?.message} />
        </div>
        <div className="space-y-2">
          <Label htmlFor={`${mode}-inventory-category`}>Category</Label>
          <Input id={`${mode}-inventory-category`} placeholder="Protein" {...form.register("category")} />
        </div>
        <div className="space-y-2">
          <Label htmlFor={`${mode}-inventory-unit`}>Unit</Label>
          <Input id={`${mode}-inventory-unit`} placeholder="lbs" {...form.register("unit")} />
        </div>
        <div className="space-y-2">
          <Label htmlFor={`${mode}-currentQuantity`}>Current quantity</Label>
          <Input id={`${mode}-currentQuantity`} min="0" step="0.01" type="number" {...form.register("currentQuantity", { valueAsNumber: true })} />
        </div>
        <div className="space-y-2">
          <Label htmlFor={`${mode}-parLevel`}>Par level</Label>
          <Input id={`${mode}-parLevel`} min="0" step="0.01" type="number" {...form.register("parLevel", { valueAsNumber: true })} />
        </div>
        <div className="space-y-2">
          <Label htmlFor={`${mode}-reorderThreshold`}>Reorder threshold</Label>
          <Input
            id={`${mode}-reorderThreshold`}
            min="0"
            step="0.01"
            type="number"
            {...form.register("reorderThreshold", { valueAsNumber: true })}
          />
        </div>
        <div className="space-y-2">
          <Label htmlFor={`${mode}-vendorName`}>Vendor</Label>
          <Input id={`${mode}-vendorName`} placeholder="US Foods" {...form.register("vendorName")} />
        </div>
        <div className="space-y-2 md:col-span-2">
          <Label htmlFor={`${mode}-sku`}>SKU</Label>
          <Input id={`${mode}-sku`} placeholder="CHK-001" {...form.register("sku")} />
        </div>
        <div className="space-y-2 md:col-span-2">
          <Label htmlFor={`${mode}-notes`}>Notes</Label>
          <Textarea id={`${mode}-notes`} placeholder="Use for Friday prep only." {...form.register("notes")} />
        </div>
      </div>

      <FormError message={error} />

      <Button disabled={isPending} type="submit">
        {isPending ? "Saving..." : mode === "create" ? "Add inventory item" : "Save inventory item"}
      </Button>
    </form>
  );
}

export function QuantityUpdateForm({
  itemId,
  currentQuantity,
}: {
  itemId: string;
  currentQuantity: number;
}) {
  const router = useRouter();
  const [error, setError] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();
  const form = useForm<{ currentQuantity: number }>({
    resolver: zodResolver(quantityUpdateSchema),
    defaultValues: { currentQuantity },
  });

  return (
    <form
      className="flex flex-col gap-3 md:flex-row md:items-end"
      onSubmit={form.handleSubmit((values) => {
        setError(null);

        startTransition(async () => {
          const result = await updateInventoryQuantityAction(itemId, values);

          if (!result.success) {
            setError(result.error ?? "Could not update quantity.");
            return;
          }

          router.refresh();
        });
      })}
    >
      <div className="flex-1 space-y-2">
        <Label htmlFor={`qty-${itemId}`}>Current quantity</Label>
        <Input id={`qty-${itemId}`} min="0" step="0.01" type="number" {...form.register("currentQuantity", { valueAsNumber: true })} />
      </div>
      <Button disabled={isPending} type="submit" variant="secondary">
        {isPending ? "Saving..." : "Update quantity"}
      </Button>
      <FormError message={error} />
    </form>
  );
}

export function ArchiveInventoryButton({ itemId }: { itemId: string }) {
  const router = useRouter();
  const [error, setError] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  return (
    <div className="space-y-2">
      <Button
        disabled={isPending}
        onClick={() => {
          if (!window.confirm("Archive this inventory item? Existing logs stay intact.")) {
            return;
          }

          startTransition(async () => {
            setError(null);
            const result = await archiveInventoryItemAction(itemId);

            if (!result.success) {
              setError(result.error ?? "Could not archive item.");
              return;
            }

            router.refresh();
          });
        }}
        type="button"
        variant="danger"
      >
        {isPending ? "Archiving..." : "Archive item"}
      </Button>
      <FormError message={error} />
    </div>
  );
}

function FormError({ message }: { message?: string | null }) {
  if (!message) {
    return null;
  }

  return <p className="text-sm text-red-700">{message}</p>;
}
