import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { PageHeader } from "@/components/ui/page-header";
import { hasActiveSubscription, requireOrganizationContext } from "@/lib/auth";
import { openBillingPortalAction, startCheckoutAction } from "@/lib/actions/billing-actions";

function getBillingBadge(status: string | null, premium: boolean) {
  if (premium) {
    return <Badge variant="success">{status || "trialing"}</Badge>;
  }

  return <Badge variant="danger">{status || "inactive"}</Badge>;
}

export default async function BillingPage() {
  const context = await requireOrganizationContext();
  const premium = hasActiveSubscription(context.organization, context.subscription);
  const trialEndsAt = new Date(context.organization.trial_ends_at).toLocaleDateString();

  return (
    <div className="space-y-8">
      <PageHeader
        eyebrow="Billing"
        title="Subscription and billing"
        description="Keep StockPing active for your organization after the trial by checking out through Stripe."
      />

      <div className="grid gap-6 xl:grid-cols-[1fr_340px]">
        <Card>
          <CardHeader>
            <CardTitle>Current plan</CardTitle>
            <CardDescription>Stripe subscription state is synced to the organization through webhook events.</CardDescription>
          </CardHeader>
          <CardContent className="space-y-5">
            <div className="flex items-center gap-3">
              <p className="text-lg font-semibold text-foreground">{premium ? "Premium access available" : "Trial expired or inactive"}</p>
              {getBillingBadge(context.subscription?.status ?? null, premium)}
            </div>

            <div className="grid gap-4 md:grid-cols-2">
              <div className="rounded-2xl bg-stone-100 p-4">
                <p className="text-xs uppercase tracking-[0.22em] text-muted">Trial ends</p>
                <p className="mt-1 font-semibold text-foreground">{trialEndsAt}</p>
              </div>
              <div className="rounded-2xl bg-stone-100 p-4">
                <p className="text-xs uppercase tracking-[0.22em] text-muted">Stripe customer</p>
                <p className="mt-1 font-semibold text-foreground">{context.subscription?.stripe_customer_id || "Not created yet"}</p>
              </div>
              <div className="rounded-2xl bg-stone-100 p-4">
                <p className="text-xs uppercase tracking-[0.22em] text-muted">Billing period end</p>
                <p className="mt-1 font-semibold text-foreground">
                  {context.subscription?.current_period_end ? new Date(context.subscription.current_period_end).toLocaleDateString() : "Not started"}
                </p>
              </div>
              <div className="rounded-2xl bg-stone-100 p-4">
                <p className="text-xs uppercase tracking-[0.22em] text-muted">Cancel at period end</p>
                <p className="mt-1 font-semibold text-foreground">{context.subscription?.cancel_at_period_end ? "Yes" : "No"}</p>
              </div>
            </div>

            <div className="flex flex-col gap-3 sm:flex-row">
              <form action={startCheckoutAction}>
                <button className="inline-flex h-11 items-center justify-center rounded-xl bg-primary px-4 text-sm font-medium text-primary-foreground transition hover:bg-primary/90">
                  Start checkout
                </button>
              </form>
              <form action={openBillingPortalAction}>
                <button className="inline-flex h-11 items-center justify-center rounded-xl border border-line bg-white px-4 text-sm font-medium text-foreground transition hover:bg-stone-50">
                  Open billing portal
                </button>
              </form>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>How billing works</CardTitle>
            <CardDescription>The implementation is intentionally simple for the MVP.</CardDescription>
          </CardHeader>
          <CardContent className="space-y-3 text-sm text-muted">
            <p>1. Owners start hosted checkout from this page.</p>
            <p>2. Stripe sends webhook events back to the app.</p>
            <p>3. Subscription status is stored per organization.</p>
            <p>4. When the trial expires without an active subscription, write actions are blocked until reactivation.</p>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
