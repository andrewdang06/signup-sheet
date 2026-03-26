import { z } from "zod";

import { optionalTrimmedString } from "@/lib/validators/shared";

export const reminderSchema = z
  .object({
    title: z.string().trim().min(2, "Reminder title is required."),
    description: optionalTrimmedString,
    locationId: z.string().uuid("Choose a location."),
    type: z.enum(["recurring", "threshold", "checklist"]),
    scheduleType: z.enum(["daily", "weekly", "weekdays"]).optional(),
    weekdays: z.array(z.number().min(0).max(6)).default([]),
    dueTime: z.string().regex(/^\d{2}:\d{2}$/, "Use HH:MM format."),
    inventoryItemId: z.string().uuid().optional(),
    assignmentType: z.enum(["role", "user"]),
    role: z.enum(["owner", "manager", "staff"]).optional(),
    assigneeUserId: z.string().optional(),
  })
  .superRefine((value, ctx) => {
    if (value.type === "threshold" && !value.inventoryItemId) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: "Threshold reminders require an inventory item.",
        path: ["inventoryItemId"],
      });
    }

    if (value.type !== "threshold" && !value.scheduleType) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: "Choose a schedule for recurring reminders.",
        path: ["scheduleType"],
      });
    }

    if (value.scheduleType === "weekly" && value.weekdays.length !== 1) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: "Weekly reminders need exactly one weekday.",
        path: ["weekdays"],
      });
    }

    if (value.scheduleType === "weekdays" && value.weekdays.length < 1) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: "Choose at least one weekday.",
        path: ["weekdays"],
      });
    }

    if (value.assignmentType === "role" && !value.role) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: "Choose a role assignment.",
        path: ["role"],
      });
    }

    if (value.assignmentType === "user" && !value.assigneeUserId) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: "Choose a user assignment.",
        path: ["assigneeUserId"],
      });
    }
  });

export const reminderCompletionSchema = z.object({
  completionNotes: optionalTrimmedString,
});

export type ReminderInput = z.infer<typeof reminderSchema>;
export type ReminderCompletionInput = z.infer<typeof reminderCompletionSchema>;
