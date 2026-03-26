import { CreateOrganization } from "@clerk/nextjs";

import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";

export function OrganizationOnboarding() {
  return (
    <div className="grid gap-8 lg:grid-cols-[1.1fr_0.9fr]">
      <div className="space-y-6">
        <div className="space-y-3">
          <p className="text-xs font-semibold uppercase tracking-[0.28em] text-primary">First step</p>
          <h1 className="font-display text-4xl text-foreground">Create your restaurant organization</h1>
          <p className="max-w-xl text-base text-muted">
            Start with the business you manage. Once that is created, you can add locations, stock items, and recurring checklists for each
            team.
          </p>
        </div>

        <Card className="bg-stone-900 text-stone-50">
          <CardHeader>
            <CardTitle>What happens next</CardTitle>
            <CardDescription className="text-stone-300">
              StockPing is designed for small operations teams, so setup stays deliberately short.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-3 text-sm text-stone-300">
            <p>1. Create the restaurant business organization.</p>
            <p>2. Add your first location.</p>
            <p>3. Add inventory items and thresholds.</p>
            <p>4. Schedule reminder checklists for counts and audits.</p>
          </CardContent>
        </Card>
      </div>

      <Card className="p-4 md:p-6">
        <CreateOrganization afterCreateOrganizationUrl="/app" />
      </Card>
    </div>
  );
}
