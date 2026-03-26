"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { OrganizationSwitcher, UserButton } from "@clerk/nextjs";
import { AlertTriangle, CreditCard, Sparkles } from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import { appNavigation } from "@/lib/navigation";
import { cn } from "@/lib/utils";
import type { CurrentOrganizationContext } from "@/lib/auth";

export function AppShell({
  context,
  hasPremiumAccess,
  children,
}: {
  context: CurrentOrganizationContext;
  hasPremiumAccess: boolean;
  children: React.ReactNode;
}) {
  const pathname = usePathname();

  if (!context.organization) {
    return <div className="mx-auto flex min-h-screen max-w-5xl items-center justify-center px-4 py-12">{children}</div>;
  }

  return (
    <div className="min-h-screen bg-transparent">
      <div className="mx-auto grid min-h-screen max-w-[1600px] grid-cols-1 lg:grid-cols-[280px_minmax(0,1fr)]">
        <aside className="hidden border-r border-line/80 bg-surface/80 px-6 py-8 backdrop-blur lg:block">
          <Link className="inline-flex items-center gap-3 font-display text-2xl text-foreground" href="/app">
            <span className="rounded-2xl bg-primary px-3 py-2 text-primary-foreground">SP</span>
            StockPing
          </Link>
          <div className="mt-8 rounded-2xl border border-line bg-white p-4">
            <p className="text-xs font-semibold uppercase tracking-[0.28em] text-muted">Active restaurant</p>
            <div className="mt-3">
              <OrganizationSwitcher
                afterCreateOrganizationUrl="/app"
                afterLeaveOrganizationUrl="/app"
                afterSelectOrganizationUrl="/app"
                appearance={{ elements: { organizationSwitcherTrigger: "w-full justify-between" } }}
                hidePersonal
              />
            </div>
          </div>

          <nav className="mt-8 space-y-2">
            {appNavigation.map((item) => {
              const Icon = item.icon;
              const active = pathname === item.href || pathname.startsWith(`${item.href}/`);

              return (
                <Link
                  className={cn(
                    "flex items-center gap-3 rounded-2xl px-4 py-3 text-sm font-medium transition",
                    active ? "bg-stone-900 text-white shadow-card" : "text-foreground hover:bg-white",
                  )}
                  href={item.href}
                  key={item.href}
                >
                  <Icon className="h-4 w-4" />
                  {item.label}
                </Link>
              );
            })}
          </nav>

          <Card className="mt-8 bg-stone-900 p-5 text-stone-50">
            <div className="flex items-center gap-2">
              <Sparkles className="h-4 w-4 text-amber-300" />
              <p className="text-sm font-semibold">Built for shift reality</p>
            </div>
            <p className="mt-3 text-sm text-stone-300">
              Keep counts, checklists, and low-stock follow-through in one lightweight workspace.
            </p>
          </Card>
        </aside>

        <main className="flex min-h-screen flex-col">
          <header className="sticky top-0 z-20 border-b border-line/80 bg-[#fffaf2]/90 backdrop-blur">
            <div className="flex items-center justify-between gap-4 px-4 py-4 md:px-8">
              <div>
                <p className="text-xs font-semibold uppercase tracking-[0.28em] text-primary">Operations</p>
                <div className="mt-1 flex items-center gap-3">
                  <h2 className="text-lg font-semibold text-foreground">{context.organization.name}</h2>
                  <Badge variant={hasPremiumAccess ? "success" : "warning"}>
                    {hasPremiumAccess ? "Active plan" : "Trial or billing needed"}
                  </Badge>
                </div>
              </div>

              <div className="flex items-center gap-3">
                <OrganizationSwitcher
                  afterCreateOrganizationUrl="/app"
                  afterLeaveOrganizationUrl="/app"
                  afterSelectOrganizationUrl="/app"
                  appearance={{ elements: { organizationSwitcherTrigger: "hidden md:flex" } }}
                  hidePersonal
                />
                <UserButton afterSignOutUrl="/" />
              </div>
            </div>
            <nav className="flex gap-2 overflow-x-auto px-4 pb-4 lg:hidden">
              {appNavigation.map((item) => {
                const Icon = item.icon;
                const active = pathname === item.href || pathname.startsWith(`${item.href}/`);

                return (
                  <Link
                    className={cn(
                      "inline-flex items-center gap-2 whitespace-nowrap rounded-full px-4 py-2 text-sm font-medium transition",
                      active ? "bg-stone-900 text-white" : "bg-white text-foreground",
                    )}
                    href={item.href}
                    key={item.href}
                  >
                    <Icon className="h-4 w-4" />
                    {item.label}
                  </Link>
                );
              })}
            </nav>
          </header>

          {!hasPremiumAccess ? (
            <div className="border-b border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-950 md:px-8">
              <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
                <div className="flex items-start gap-3">
                  <AlertTriangle className="mt-0.5 h-4 w-4" />
                  <p>
                    Your trial has ended. Owners can reactivate premium access from billing to keep location creation, inventory updates,
                    and reminder management available.
                  </p>
                </div>
                <Link
                  className="inline-flex h-11 items-center justify-center rounded-xl border border-line bg-white px-4 text-sm font-medium text-foreground transition hover:bg-stone-50"
                  href="/app/settings/billing"
                >
                  <CreditCard className="mr-2 h-4 w-4" />
                  Open billing
                </Link>
              </div>
            </div>
          ) : null}

          <div className="flex-1 px-4 py-8 md:px-8">{children}</div>
        </main>
      </div>
    </div>
  );
}
