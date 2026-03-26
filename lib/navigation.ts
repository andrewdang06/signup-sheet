import type { LucideIcon } from "lucide-react";
import { BellRing, Boxes, LayoutDashboard, MapPinned, Settings2 } from "lucide-react";

export const appNavigation: Array<{ href: string; label: string; icon: LucideIcon }> = [
  { href: "/app", label: "Dashboard", icon: LayoutDashboard },
  { href: "/app/locations", label: "Locations", icon: MapPinned },
  { href: "/app/inventory", label: "Inventory", icon: Boxes },
  { href: "/app/reminders", label: "Reminders", icon: BellRing },
  { href: "/app/settings", label: "Settings", icon: Settings2 },
];
