function readEnv(name: string) {
  return process.env[name]?.trim() || "";
}

export function getRequiredEnv(name: string) {
  const value = readEnv(name);
  if (!value) {
    throw new Error(`Missing required environment variable: ${name}`);
  }

  return value;
}

export const env = {
  appUrl: readEnv("NEXT_PUBLIC_APP_URL"),
  clerkPublishableKey: readEnv("NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY"),
  clerkSecretKey: readEnv("CLERK_SECRET_KEY"),
  clerkWebhookSecret: readEnv("CLERK_WEBHOOK_SECRET"),
  clerkSupabaseTemplate: readEnv("CLERK_SUPABASE_TEMPLATE") || "supabase",
  supabaseUrl: readEnv("NEXT_PUBLIC_SUPABASE_URL"),
  supabaseAnonKey: readEnv("NEXT_PUBLIC_SUPABASE_ANON_KEY"),
  supabaseServiceRoleKey: readEnv("SUPABASE_SERVICE_ROLE_KEY"),
  stripeSecretKey: readEnv("STRIPE_SECRET_KEY"),
  stripeWebhookSecret: readEnv("STRIPE_WEBHOOK_SECRET"),
  stripePriceId: readEnv("STRIPE_PRICE_ID"),
  stripeBillingPortalReturnUrl: readEnv("STRIPE_BILLING_PORTAL_RETURN_URL"),
  resendApiKey: readEnv("RESEND_API_KEY"),
  resendFromEmail: readEnv("RESEND_FROM_EMAIL"),
  posthogKey: readEnv("POSTHOG_KEY"),
  nextPublicPosthogKey: readEnv("NEXT_PUBLIC_POSTHOG_KEY"),
  nextPublicPosthogHost: readEnv("NEXT_PUBLIC_POSTHOG_HOST"),
  sentryDsn: readEnv("NEXT_PUBLIC_SENTRY_DSN"),
};
