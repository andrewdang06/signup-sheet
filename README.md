# StockPing

StockPing is a production-minded MVP SaaS for restaurant teams that need lightweight inventory reminders, low-stock alerts, recurring operational checklists, and multi-location visibility without heavyweight enterprise software.

## Stack

- Next.js 15 App Router
- TypeScript
- Tailwind CSS
- Clerk authentication and organizations
- Supabase Postgres with RLS
- Stripe subscriptions
- Resend transactional email
- PostHog product analytics
- Sentry monitoring
- Vercel deployment target

## Product Scope

- Multi-tenant organizations with multiple locations
- Roles: `owner`, `manager`, `staff`
- Inventory items with thresholds and par levels
- Recurring reminders, threshold alerts, and checklist reminders
- Reminder runs with completion tracking
- Dashboard with low-stock, due today, overdue, activity, and location summaries
- In-app notifications and reminder email infrastructure
- Organization-level Stripe billing

## Project Structure

```text
stockping/
  app/
    (marketing)/
    (auth)/
    app/
      inventory/
      locations/
      reminders/
      settings/
        billing/
    api/
      cron/reminders/
      health/
      webhooks/clerk/
      webhooks/stripe/
  components/
    app/
    forms/
    ui/
  emails/
  lib/
    actions/
    billing/
    email/
    integrations/
    queries/
    supabase/
    validators/
  scripts/
    seed.ts
  supabase/
    schema.sql
    rls.sql
```

## Routes

- `/`
- `/sign-in`
- `/sign-up`
- `/app`
- `/app/locations`
- `/app/inventory`
- `/app/reminders`
- `/app/settings`
- `/app/settings/billing`
- `/api/webhooks/clerk`
- `/api/webhooks/stripe`
- `/api/cron/reminders`
- `/api/health`

## Environment Variables

Use `.env.example` as the source of truth. The most important values are:

- Clerk: `NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY`, `CLERK_SECRET_KEY`, `CLERK_WEBHOOK_SECRET`
- Supabase: `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`, `SUPABASE_SERVICE_ROLE_KEY`
- Clerk JWT template name: `CLERK_SUPABASE_TEMPLATE`
- Stripe: `STRIPE_SECRET_KEY`, `STRIPE_PRICE_ID`, `STRIPE_WEBHOOK_SECRET`
- Resend: `RESEND_API_KEY`, `RESEND_FROM_EMAIL`
- PostHog: `POSTHOG_KEY`, `NEXT_PUBLIC_POSTHOG_KEY`, `NEXT_PUBLIC_POSTHOG_HOST`
- Sentry: `NEXT_PUBLIC_SENTRY_DSN`, `SENTRY_AUTH_TOKEN`, `SENTRY_ORG`, `SENTRY_PROJECT`
- Cron protection: `CRON_SECRET`
- Seed data: `SEED_DEMO_OWNER_USER_ID`, `SEED_DEMO_OWNER_EMAIL`

## Local Setup

1. Install dependencies.

```bash
npm install
```

2. Create a Supabase project and run the SQL in this order:

```sql
-- run first
supabase/schema.sql

-- run second
supabase/rls.sql
```

3. Create a Clerk application and enable organizations.

4. In Clerk, create a JWT template for Supabase named `supabase` or match `CLERK_SUPABASE_TEMPLATE`. Use claims compatible with Supabase, including:

```json
{
  "aud": "authenticated",
  "role": "authenticated",
  "sub": "{{user.id}}",
  "email": "{{user.primary_email_address.email_address}}"
}
```

5. In Supabase, configure third-party auth / JWT verification for Clerk so Clerk-issued tokens are accepted by Postgres RLS.

6. Copy `.env.example` to `.env.local` and fill in your keys.

7. Create a Stripe product and recurring monthly price, then set `STRIPE_PRICE_ID`.

8. Configure webhooks:

- Clerk -> `/api/webhooks/clerk`
- Stripe -> `/api/webhooks/stripe`

9. Optionally seed demo data after creating a real Clerk user whose ID you place in `SEED_DEMO_OWNER_USER_ID`.

```bash
npm run seed
```

10. Start development.

```bash
npm run dev
```

## Seed Data

The seed script creates:

- `Demo Bistro Group`
- two locations: `River North` and `West Loop`
- low-stock and healthy inventory examples
- recurring, checklist, and threshold reminders
- an owner membership for the Clerk user specified in `SEED_DEMO_OWNER_USER_ID`

## Billing Flow

1. Owner opens `/app/settings/billing`
2. Hosted Stripe Checkout is created server-side
3. Stripe webhook syncs the subscription into `subscriptions`
4. The app gates write actions after the trial expires unless the organization has an active or trialing subscription

## Reminder Emails

- Immediate reminder emails and digest emails are sent from `/api/cron/reminders`
- Protect the cron route with `Authorization: Bearer <CRON_SECRET>`
- In Vercel, configure a scheduled job to call the cron route

## Deployment

This app is Vercel-ready:

1. Import the repo into Vercel
2. Set all environment variables in the Vercel project
3. Add Clerk and Stripe webhook endpoints for the deployed URL
4. Configure a Vercel Cron job for `/api/cron/reminders`
5. Set the production app URL in `NEXT_PUBLIC_APP_URL`

## Notes

- Tenant reads and writes are validated in server code and backed by Supabase RLS.
- The app mirrors Clerk organizations into Postgres and uses organization membership rows for app roles.
- Reminder runs are generated lazily in-app and through the cron route so the MVP works both locally and in production.
