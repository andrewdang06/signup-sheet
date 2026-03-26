"use client";

import { useTransition, useState } from "react";
import { useRouter } from "next/navigation";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";

import { createLocationAction, deleteLocationAction, updateLocationAction } from "@/lib/actions/location-actions";
import { locationSchema, type LocationInput } from "@/lib/validators/location";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

export function LocationForm({
  mode,
  locationId,
  defaultValues,
}: {
  mode: "create" | "edit";
  locationId?: string;
  defaultValues?: Partial<LocationInput>;
}) {
  const router = useRouter();
  const [error, setError] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();
  const form = useForm<LocationInput>({
    resolver: zodResolver(locationSchema),
    defaultValues: {
      name: defaultValues?.name ?? "",
      code: defaultValues?.code ?? "",
      addressLine1: defaultValues?.addressLine1 ?? "",
      addressLine2: defaultValues?.addressLine2 ?? "",
      city: defaultValues?.city ?? "",
      state: defaultValues?.state ?? "",
      postalCode: defaultValues?.postalCode ?? "",
      country: defaultValues?.country ?? "",
      timezone: defaultValues?.timezone ?? "America/Chicago",
    },
  });

  const submitLabel = mode === "create" ? "Add location" : "Save location";

  const onSubmit = form.handleSubmit((values) => {
    setError(null);

    startTransition(async () => {
      const result =
        mode === "create" ? await createLocationAction(values) : await updateLocationAction(locationId ?? "", values);

      if (!result.success) {
        setError(result.error ?? "Could not save location.");
        return;
      }

      if (mode === "create") {
        form.reset({
          name: "",
          code: "",
          addressLine1: "",
          addressLine2: "",
          city: "",
          state: "",
          postalCode: "",
          country: "",
          timezone: "America/Chicago",
        });
      }

      router.refresh();
    });
  });

  return (
    <form className="space-y-4" onSubmit={onSubmit}>
      <div className="grid gap-4 md:grid-cols-2">
        <div className="space-y-2 md:col-span-2">
          <Label htmlFor={`${mode}-location-name`}>Location name</Label>
          <Input id={`${mode}-location-name`} placeholder="West Loop" {...form.register("name")} />
          <FormError message={form.formState.errors.name?.message} />
        </div>
        <div className="space-y-2">
          <Label htmlFor={`${mode}-location-code`}>Code</Label>
          <Input id={`${mode}-location-code`} placeholder="WL-01" {...form.register("code")} />
        </div>
        <div className="space-y-2">
          <Label htmlFor={`${mode}-location-timezone`}>Timezone</Label>
          <Input id={`${mode}-location-timezone`} placeholder="America/Chicago" {...form.register("timezone")} />
        </div>
        <div className="space-y-2 md:col-span-2">
          <Label htmlFor={`${mode}-address1`}>Address line 1</Label>
          <Input id={`${mode}-address1`} placeholder="123 Main Street" {...form.register("addressLine1")} />
        </div>
        <div className="space-y-2 md:col-span-2">
          <Label htmlFor={`${mode}-address2`}>Address line 2</Label>
          <Input id={`${mode}-address2`} placeholder="Suite 200" {...form.register("addressLine2")} />
        </div>
        <div className="space-y-2">
          <Label htmlFor={`${mode}-city`}>City</Label>
          <Input id={`${mode}-city`} placeholder="Chicago" {...form.register("city")} />
        </div>
        <div className="space-y-2">
          <Label htmlFor={`${mode}-state`}>State</Label>
          <Input id={`${mode}-state`} placeholder="IL" {...form.register("state")} />
        </div>
        <div className="space-y-2">
          <Label htmlFor={`${mode}-postalCode`}>Postal code</Label>
          <Input id={`${mode}-postalCode`} placeholder="60607" {...form.register("postalCode")} />
        </div>
        <div className="space-y-2">
          <Label htmlFor={`${mode}-country`}>Country</Label>
          <Input id={`${mode}-country`} placeholder="USA" {...form.register("country")} />
        </div>
      </div>

      <FormError message={error} />

      <Button disabled={isPending} type="submit">
        {isPending ? "Saving..." : submitLabel}
      </Button>
    </form>
  );
}

export function DeleteLocationButton({ locationId }: { locationId: string }) {
  const router = useRouter();
  const [error, setError] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  return (
    <div className="space-y-2">
      <Button
        disabled={isPending}
        onClick={() => {
          if (!window.confirm("Delete this location? This only works if there are no inventory items or reminders attached.")) {
            return;
          }

          startTransition(async () => {
            setError(null);
            const result = await deleteLocationAction(locationId);

            if (!result.success) {
              setError(result.error ?? "Could not delete location.");
              return;
            }

            router.refresh();
          });
        }}
        type="button"
        variant="danger"
      >
        {isPending ? "Deleting..." : "Delete location"}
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
