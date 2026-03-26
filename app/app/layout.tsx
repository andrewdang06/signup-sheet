import { AppShell } from "@/components/app/app-shell";
import { hasActiveSubscription, requireUser, getCurrentOrganizationContext } from "@/lib/auth";

export default async function AuthenticatedLayout({ children }: { children: React.ReactNode }) {
  await requireUser();
  const context = await getCurrentOrganizationContext();
  const premium = context.organization ? hasActiveSubscription(context.organization, context.subscription) : true;

  return (
    <AppShell context={context} hasPremiumAccess={premium}>
      {children}
    </AppShell>
  );
}
