import Link from "next/link";
import { ArrowRight, BellRing, CheckSquare2, MapPinned, Warehouse } from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { APP_NAME, APP_TAGLINE, PREMIUM_PRICE_MONTHLY } from "@/lib/constants";
import { toCurrency } from "@/lib/utils";

const features = [
  {
    icon: Warehouse,
    title: "Low-stock visibility by location",
    description: "Catch shortages before prep starts with clear threshold flags for each store.",
  },
  {
    icon: BellRing,
    title: "Recurring operational reminders",
    description: "Run daily counts, weekly audits, and role-based follow-up without chasing people in chat.",
  },
  {
    icon: CheckSquare2,
    title: "Checklist completion tracking",
    description: "See what was completed, what is overdue, and who handled it last.",
  },
  {
    icon: MapPinned,
    title: "Multi-location control",
    description: "Owners and managers can monitor multiple restaurants without cluttered enterprise software.",
  },
];

export default function MarketingPage() {
  return (
    <main className="grain">
      <section className="mx-auto max-w-7xl px-4 py-8 md:px-8">
        <header className="flex items-center justify-between gap-4 rounded-full border border-line bg-white/80 px-5 py-3 backdrop-blur">
          <Link className="font-display text-2xl text-foreground" href="/">
            {APP_NAME}
          </Link>
          <div className="flex items-center gap-3">
            <Link className="inline-flex h-11 items-center justify-center rounded-xl px-3 text-sm font-medium text-foreground transition hover:bg-stone-100" href="/sign-in">
              Sign in
            </Link>
            <Link
              className="inline-flex h-11 items-center justify-center rounded-xl bg-primary px-4 text-sm font-medium text-primary-foreground transition hover:bg-primary/90"
              href="/sign-up"
            >
              Start free trial
            </Link>
          </div>
        </header>

        <div className="grid gap-12 py-16 lg:grid-cols-[1.15fr_0.85fr] lg:py-24">
          <div className="space-y-8">
            <Badge variant="warning">Built for restaurant managers, not corporate procurement teams</Badge>
            <div className="space-y-6">
              <h1 className="max-w-4xl font-display text-5xl leading-tight text-foreground md:text-7xl">
                Keep stock counts, reminders, and operational follow-through from slipping through the cracks.
              </h1>
              <p className="max-w-2xl text-lg leading-8 text-muted md:text-xl">{APP_TAGLINE}</p>
            </div>

            <div className="flex flex-col gap-4 sm:flex-row">
              <Link
                className="inline-flex h-12 items-center justify-center rounded-xl bg-primary px-5 text-base font-medium text-primary-foreground transition hover:bg-primary/90"
                href="/sign-up"
              >
                Start free trial
                <ArrowRight className="ml-2 h-4 w-4" />
              </Link>
              <Link
                className="inline-flex h-12 items-center justify-center rounded-xl border border-line bg-white px-5 text-base font-medium text-foreground transition hover:bg-stone-50"
                href="/sign-in"
              >
                Open the app
              </Link>
            </div>

            <div className="grid gap-4 md:grid-cols-3">
              <Card className="bg-white/90">
                <CardHeader>
                  <CardTitle>Urgent first</CardTitle>
                  <CardDescription>Overdue and low-stock items stay visually loud.</CardDescription>
                </CardHeader>
              </Card>
              <Card className="bg-white/90">
                <CardHeader>
                  <CardTitle>Multi-location</CardTitle>
                  <CardDescription>One organization, as many locations as your trial or plan allows.</CardDescription>
                </CardHeader>
              </Card>
              <Card className="bg-white/90">
                <CardHeader>
                  <CardTitle>Simple billing</CardTitle>
                  <CardDescription>{toCurrency(PREMIUM_PRICE_MONTHLY)}/month after a 14-day trial.</CardDescription>
                </CardHeader>
              </Card>
            </div>
          </div>

          <Card className="overflow-hidden bg-stone-900 text-stone-50">
            <CardHeader>
              <CardTitle className="font-display text-3xl text-stone-50">What the day actually looks like</CardTitle>
              <CardDescription className="text-stone-300">
                StockPing keeps each location’s tasks visible without turning the workflow into admin overhead.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="rounded-2xl bg-stone-800 p-4">
                <p className="text-xs font-semibold uppercase tracking-[0.28em] text-amber-300">Due today</p>
                <div className="mt-3 space-y-3 text-sm">
                  <div className="rounded-xl border border-stone-700 bg-stone-900 p-3">Count fryer oil bottles before lunch</div>
                  <div className="rounded-xl border border-stone-700 bg-stone-900 p-3">Walk-in audit for downtown location</div>
                </div>
              </div>
              <div className="rounded-2xl bg-red-950/70 p-4">
                <p className="text-xs font-semibold uppercase tracking-[0.28em] text-red-200">Overdue and low stock</p>
                <div className="mt-3 space-y-3 text-sm">
                  <div className="rounded-xl border border-red-900 bg-red-950 p-3">Chicken thighs below reorder threshold at River North</div>
                  <div className="rounded-xl border border-red-900 bg-red-950 p-3">Weekly closing checklist missed yesterday</div>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>
      </section>

      <section className="mx-auto max-w-7xl px-4 pb-24 md:px-8">
        <div className="grid gap-5 md:grid-cols-2 xl:grid-cols-4">
          {features.map((feature) => {
            const Icon = feature.icon;

            return (
              <Card className="bg-white/85" key={feature.title}>
                <CardHeader>
                  <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-amber-100 text-primary">
                    <Icon className="h-5 w-5" />
                  </div>
                  <CardTitle className="pt-4">{feature.title}</CardTitle>
                  <CardDescription>{feature.description}</CardDescription>
                </CardHeader>
              </Card>
            );
          })}
        </div>
      </section>
    </main>
  );
}
