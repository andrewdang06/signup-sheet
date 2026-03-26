"use client";

import { useMemo, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";

import { archiveReminderAction, completeReminderRunAction, createReminderAction, updateReminderAction } from "@/lib/actions/reminder-actions";
import { WEEKDAY_OPTIONS } from "@/lib/constants";
import { reminderSchema, type ReminderInput } from "@/lib/validators/reminder";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";

interface Option {
  id: string;
  name: string;
}

interface MemberOption {
  clerk_user_id: string;
  full_name: string | null;
  email: string | null;
  role: "owner" | "manager" | "staff";
}

export function ReminderForm({
  mode,
  reminderId,
  locations,
  inventoryItems,
  members,
  defaultValues,
}: {
  mode: "create" | "edit";
  reminderId?: string;
  locations: Option[];
  inventoryItems: Array<Option & { locationId: string }>;
  members: MemberOption[];
  defaultValues?: Partial<ReminderInput>;
}) {
  const router = useRouter();
  const [error, setError] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();
  const form = useForm<ReminderInput>({
    resolver: zodResolver(reminderSchema),
    defaultValues: {
      title: defaultValues?.title ?? "",
      description: defaultValues?.description ?? "",
      locationId: defaultValues?.locationId ?? locations[0]?.id ?? "",
      type: defaultValues?.type ?? "recurring",
      scheduleType: defaultValues?.scheduleType ?? "daily",
      weekdays: defaultValues?.weekdays ?? [],
      dueTime: defaultValues?.dueTime ?? "09:00",
      inventoryItemId: defaultValues?.inventoryItemId ?? "",
      assignmentType: defaultValues?.assignmentType ?? "role",
      role: defaultValues?.role ?? "manager",
      assigneeUserId: defaultValues?.assigneeUserId ?? members[0]?.clerk_user_id ?? "",
    },
  });

  const locationId = form.watch("locationId");
  const type = form.watch("type");
  const scheduleType = form.watch("scheduleType");
  const assignmentType = form.watch("assignmentType");
  const selectedItems = useMemo(
    () => inventoryItems.filter((item) => item.locationId === locationId),
    [inventoryItems, locationId],
  );

  const onSubmit = form.handleSubmit((values) => {
    setError(null);

    startTransition(async () => {
      const result = mode === "create" ? await createReminderAction(values) : await updateReminderAction(reminderId ?? "", values);

      if (!result.success) {
        setError(result.error ?? "Could not save reminder.");
        return;
      }

      if (mode === "create") {
        form.reset({
          title: "",
          description: "",
          locationId: locations[0]?.id ?? "",
          type: "recurring",
          scheduleType: "daily",
          weekdays: [],
          dueTime: "09:00",
          inventoryItemId: "",
          assignmentType: "role",
          role: "manager",
          assigneeUserId: members[0]?.clerk_user_id ?? "",
        });
      }

      router.refresh();
    });
  });

  return (
    <form className="space-y-4" onSubmit={onSubmit}>
      <div className="grid gap-4 md:grid-cols-2">
        <div className="space-y-2 md:col-span-2">
          <Label htmlFor={`${mode}-reminder-title`}>Reminder title</Label>
          <Input id={`${mode}-reminder-title`} placeholder="Weekly walk-in audit" {...form.register("title")} />
          <FormError message={form.formState.errors.title?.message} />
        </div>
        <div className="space-y-2 md:col-span-2">
          <Label htmlFor={`${mode}-reminder-description`}>Description</Label>
          <Textarea id={`${mode}-reminder-description`} placeholder="Check labels, temperature, and open prep." {...form.register("description")} />
        </div>
        <div className="space-y-2">
          <Label htmlFor={`${mode}-reminder-location`}>Location</Label>
          <Select id={`${mode}-reminder-location`} {...form.register("locationId")}>
            {locations.map((location) => (
              <option key={location.id} value={location.id}>
                {location.name}
              </option>
            ))}
          </Select>
        </div>
        <div className="space-y-2">
          <Label htmlFor={`${mode}-reminder-type`}>Reminder type</Label>
          <Select id={`${mode}-reminder-type`} {...form.register("type")}>
            <option value="recurring">Recurring reminder</option>
            <option value="checklist">Checklist reminder</option>
            <option value="threshold">Threshold alert</option>
          </Select>
        </div>

        {type === "threshold" ? (
          <div className="space-y-2 md:col-span-2">
            <Label htmlFor={`${mode}-inventory-item`}>Inventory item</Label>
            <Select id={`${mode}-inventory-item`} {...form.register("inventoryItemId")}>
              <option value="">Select item</option>
              {selectedItems.map((item) => (
                <option key={item.id} value={item.id}>
                  {item.name}
                </option>
              ))}
            </Select>
            <FormError message={form.formState.errors.inventoryItemId?.message} />
          </div>
        ) : (
          <>
            <div className="space-y-2">
              <Label htmlFor={`${mode}-schedule-type`}>Schedule</Label>
              <Select id={`${mode}-schedule-type`} {...form.register("scheduleType")}>
                <option value="daily">Daily</option>
                <option value="weekly">Weekly</option>
                <option value="weekdays">Custom weekdays</option>
              </Select>
            </div>
            <div className="space-y-2">
              <Label htmlFor={`${mode}-due-time`}>Due time</Label>
              <Input id={`${mode}-due-time`} type="time" {...form.register("dueTime")} />
            </div>
            {scheduleType !== "daily" ? (
              <div className="space-y-3 md:col-span-2">
                <Label>Weekdays</Label>
                <div className="flex flex-wrap gap-2">
                  {WEEKDAY_OPTIONS.map((weekday) => {
                    const selected = form.watch("weekdays").includes(weekday.value);

                    return (
                      <button
                        className={`rounded-full border px-3 py-2 text-sm ${
                          selected ? "border-primary bg-primary text-primary-foreground" : "border-line bg-white text-foreground"
                        }`}
                        key={weekday.value}
                        onClick={(event) => {
                          event.preventDefault();
                          const current = form.getValues("weekdays");
                          const next = current.includes(weekday.value)
                            ? current.filter((value) => value !== weekday.value)
                            : scheduleType === "weekly"
                              ? [weekday.value]
                              : [...current, weekday.value];
                          form.setValue("weekdays", next, { shouldValidate: true });
                        }}
                        type="button"
                      >
                        {weekday.label}
                      </button>
                    );
                  })}
                </div>
                <FormError message={form.formState.errors.weekdays?.message as string | undefined} />
              </div>
            ) : null}
          </>
        )}

        <div className="space-y-2">
          <Label htmlFor={`${mode}-assignment-type`}>Assign to</Label>
          <Select id={`${mode}-assignment-type`} {...form.register("assignmentType")}>
            <option value="role">Role</option>
            <option value="user">Specific user</option>
          </Select>
        </div>

        {assignmentType === "role" ? (
          <div className="space-y-2">
            <Label htmlFor={`${mode}-role`}>Role</Label>
            <Select id={`${mode}-role`} {...form.register("role")}>
              <option value="owner">Owner</option>
              <option value="manager">Manager</option>
              <option value="staff">Staff</option>
            </Select>
          </div>
        ) : (
          <div className="space-y-2">
            <Label htmlFor={`${mode}-assignee`}>User</Label>
            <Select id={`${mode}-assignee`} {...form.register("assigneeUserId")}>
              {members.map((member) => (
                <option key={member.clerk_user_id} value={member.clerk_user_id}>
                  {member.full_name || member.email || member.clerk_user_id}
                </option>
              ))}
            </Select>
          </div>
        )}
      </div>

      <FormError message={error} />

      <Button disabled={isPending} type="submit">
        {isPending ? "Saving..." : mode === "create" ? "Add reminder" : "Save reminder"}
      </Button>
    </form>
  );
}

export function ArchiveReminderButton({ reminderId }: { reminderId: string }) {
  const router = useRouter();
  const [error, setError] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  return (
    <div className="space-y-2">
      <Button
        disabled={isPending}
        onClick={() => {
          if (!window.confirm("Archive this reminder? Existing activity and runs will remain.")) {
            return;
          }

          startTransition(async () => {
            setError(null);
            const result = await archiveReminderAction(reminderId);

            if (!result.success) {
              setError(result.error ?? "Could not archive reminder.");
              return;
            }

            router.refresh();
          });
        }}
        type="button"
        variant="danger"
      >
        {isPending ? "Archiving..." : "Archive reminder"}
      </Button>
      <FormError message={error} />
    </div>
  );
}

export function CompleteReminderRunForm({ runId }: { runId: string }) {
  const router = useRouter();
  const [completionNotes, setCompletionNotes] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  return (
    <form
      className="space-y-3"
      onSubmit={(event) => {
        event.preventDefault();
        setError(null);

        startTransition(async () => {
          const result = await completeReminderRunAction(runId, { completionNotes });

          if (!result.success) {
            setError(result.error ?? "Could not complete reminder.");
            return;
          }

          setCompletionNotes("");
          router.refresh();
        });
      }}
    >
      <div className="space-y-2">
        <Label htmlFor={`completion-notes-${runId}`}>Completion notes</Label>
        <Textarea
          id={`completion-notes-${runId}`}
          onChange={(event) => setCompletionNotes(event.target.value)}
          placeholder="Optional notes"
          value={completionNotes}
        />
      </div>
      <Button disabled={isPending} type="submit" variant="secondary">
        {isPending ? "Saving..." : "Mark complete"}
      </Button>
      <FormError message={error} />
    </form>
  );
}

function FormError({ message }: { message?: string | null }) {
  if (!message) {
    return null;
  }

  return <p className="text-sm text-red-700">{message}</p>;
}
