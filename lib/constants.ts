export const APP_NAME = "StockPing";
export const APP_TAGLINE = "Inventory reminders and checklist tracking for busy restaurant teams.";
export const TRIAL_LENGTH_DAYS = 14;
export const PREMIUM_PRICE_MONTHLY = 79;
export const ROLE_OPTIONS = ["owner", "manager", "staff"] as const;
export const REMINDER_STATUS_OPTIONS = ["pending", "completed", "overdue", "dismissed"] as const;
export const REMINDER_TYPE_OPTIONS = ["recurring", "threshold", "checklist"] as const;
export const REMINDER_SCHEDULE_OPTIONS = ["daily", "weekly", "weekdays"] as const;
export const WEEKDAY_OPTIONS = [
  { label: "Sun", value: 0 },
  { label: "Mon", value: 1 },
  { label: "Tue", value: 2 },
  { label: "Wed", value: 3 },
  { label: "Thu", value: 4 },
  { label: "Fri", value: 5 },
  { label: "Sat", value: 6 },
];
