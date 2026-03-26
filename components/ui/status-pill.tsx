import { Badge } from "@/components/ui/badge";
import type { ReminderRunStatus } from "@/types/database";

const statusMap: Record<ReminderRunStatus, "default" | "warning" | "danger" | "success"> = {
  pending: "warning",
  completed: "success",
  overdue: "danger",
  dismissed: "default",
};

export function StatusPill({ status }: { status: ReminderRunStatus }) {
  return <Badge variant={statusMap[status]}>{status.replace("_", " ")}</Badge>;
}
