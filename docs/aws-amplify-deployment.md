# AWS Amplify deployment

This deploys the root Next.js application to AWS Amplify. Supabase remains the
application backend: Auth, Postgres, Row Level Security, Realtime, and Storage
continue to run in Supabase. Next.js API route handlers and server-rendered
pages run in Amplify's server compute. No Amplify database or auth backend is
created by this configuration.

The repository has an `amplify.jsonc` for the current Amplify Gen 3 workflow.
It builds the Next.js app with AWS's adapter and writes deployable output to
`.amplify/`. Do not use the legacy `amplify.yml` buildspec for this workflow.
The deployed version of Next.js must remain 16.2 or newer because the app uses
`proxy.ts`.

## Environments

Use separate Supabase projects for preview/staging and production. Configure the
Amplify `preview` environment to use only staging Supabase credentials. The
`production` environment uses production values. Do not use production keys in
preview, and do not apply `supabase/seed.sql` to any hosted project.

For production, use the AWS region closest to the majority of users that
supports Amplify SSR. `ap-south-1` (Mumbai) is supported. Keep Supabase in an
appropriate region too; cross-region requests add latency. This repository
does not choose or create either cloud region/project automatically.

## Prerequisites

- AWS CLI v2 with the `amplifygen3` commands and an AWS identity authorized to
  create and operate Amplify apps.
- Node.js 22.12 or newer and npm 10 or newer for the current AWS Amplify CLI.
- A GitHub or GitLab remote if you want automatic deployments and pull request
  previews. Git-based deployments to the Amplify Gen 3 workflow currently
  support GitHub.com and GitLab.com.
- A verified app hostname and separate staging and production Supabase
  projects, including the migrations applied and Auth redirect URLs configured.

Check the AWS identity before provisioning:

```bash
aws sts get-caller-identity
aws amplifygen3 help
```

## First preview deployment

From the repository root, create the Amplify app in the intended AWS account.
This provisions AWS app resources, so confirm the account and region first.
The checked-in `amplify.jsonc` contains the Next.js adapter settings:

```bash
aws amplifygen3 create --name commun-dev
```

Set the preview environment's public settings to the isolated staging project
before its first deployment.
The Supabase publishable key is designed for browser use; the service-role key
must never use a `NEXT_PUBLIC_` name.

```bash
aws amplifygen3 var set NEXT_PUBLIC_APP_ENV staging
aws amplifygen3 var set NEXT_PUBLIC_SITE_URL https://staging.example.com
aws amplifygen3 var set NEXT_PUBLIC_SUPABASE_URL https://staging-project-ref.supabase.co
aws amplifygen3 var set NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY <staging-publishable-key>
```

Set server-only credentials as secrets. The CLI prompts for values without
putting them in shell history:

```bash
aws amplifygen3 var set SUPABASE_SERVICE_ROLE_KEY --secret
aws amplifygen3 var set KV_REST_API_URL https://staging-rate-limit.upstash.io
aws amplifygen3 var set KV_REST_API_TOKEN --secret
aws amplifygen3 var set CRON_SECRET --secret
```

Add Stripe **test-mode** or PhonePe **sandbox** variables only if that provider
will be exercised in preview. Keep the billing provider selection consistent
with the configured provider. Do not use live payment credentials in preview.

Then deploy the preview and inspect its URL and logs:

```bash
aws amplifygen3 deploy
```

The first deployment creates AWS resources and may incur charges. Verify the
account and region before running it. Once preview has passed the release
checklist below, connect the Git remote and deploy production with separate
variables. For this repo, use the actual Git URL and production hostname rather
than copying sample values:

```bash
aws amplifygen3 app edit --git <https-git-url> --git-branch main
aws amplifygen3 deploy --env production
```

Before deploying production, set `NEXT_PUBLIC_APP_ENV=production`, the
production `NEXT_PUBLIC_SITE_URL`, production Supabase URL and publishable key,
and production-only secrets in the production environment. Configure the
production Supabase Auth site URL and callback allowlist for the same hostname.

## Runtime configuration

Set public values as regular variables in each Amplify environment:

- `NEXT_PUBLIC_APP_ENV`
- `NEXT_PUBLIC_SITE_URL`
- `NEXT_PUBLIC_SUPABASE_URL`
- `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`

Set these as secrets when the corresponding feature is enabled:

- `SUPABASE_SERVICE_ROLE_KEY`
- `KV_REST_API_TOKEN` or `UPSTASH_REDIS_REST_TOKEN`
- `STRIPE_SECRET_KEY`, `STRIPE_WEBHOOK_SECRET`
- `PHONEPE_CLIENT_SECRET`, `PHONEPE_WEBHOOK_SECRET` (or the configured
  PhonePe webhook credentials)
- `CRON_SECRET`

`KV_REST_API_URL`, `UPSTASH_REDIS_REST_URL`, Stripe price IDs, and PhonePe
non-secret identifiers can be regular variables. Keep each provider's secrets
unique per environment. Never place secrets in `amplify.jsonc`, CI logs, or a
`NEXT_PUBLIC_` variable. After changing a variable or secret, redeploy that
environment for the change to take effect.

The current app's route handlers depend on Node APIs and must run on the
server-side runtime. Amplify's Next.js adapter supports SSR, route handlers,
`proxy.ts` on Next.js 16.2+, and `next.config` response headers. The `proxy.ts`
auth check is an early redirect only: protected data access must continue to
enforce the authenticated user and database RLS in server routes and Supabase.

## Database and auth release gate

Use [`supabase-production-setup.md`](supabase-production-setup.md) for the
full migration, RLS, auth, staging verification, and first administrator
procedure. The migration baseline was reconstructed from repository code and
has not been reconciled against the existing hosted production catalog.

1. Create or identify a **separate staging Supabase project**. Inspect its
   migration ledger and schema read-only before applying migrations.
2. Apply the repository migrations to staging in timestamp order. Do not run
   `db reset` or seed against a hosted environment.
3. Verify RLS and grants for every application table, storage bucket policies,
   notification realtime publication, and the profile privilege-escalation
   guard. Migrations are source-controlled, but production equivalence has not
   been verified by this repository.
4. Configure staging Auth's Site URL, callback allowlist, email delivery,
   verification email, and password recovery flow for the staging hostname.
5. Set Amplify preview variables and deploy. Run two-user ownership checks,
   auth flows, core publishing/interactions, and webhook tests with isolated
   staging credentials.
6. Repeat the schema review and migration process for production only after
   staging passes. Do not reset production data.

The existing `npm run verify:staging:identity` and `npm run verify:staging`
scripts are gated by explicit staging identity and credentials. Use them only
after a dedicated staging project is provisioned; they will report BLOCKED
without those values.

## Release checklist

- Preview and production use different Supabase projects and separate secrets.
- Supabase redirects match the deployed host; sign-up, verification, recovery,
  and sign-out have been exercised with real test accounts.
- RLS denies cross-user reads and writes; privileged operations require
  server-side role checks.
- `/api/v1/*` endpoints, protected pages, route handlers, file uploads, and
  Supabase Realtime behave on the Amplify hostname.
- Stripe uses test mode and its webhook points to the preview URL for preview
  testing; production webhook configuration is added only at the production
  release gate. PhonePe uses sandbox credentials during preview.
- Rate limiting requires isolated Upstash credentials in staging and
  production. The in-process fallback is local-development only; hosted
  requests fail closed with HTTP 503 while the shared store is unavailable.
- Configure the deployment health check at `/api/health`; it verifies
  Supabase database access and the hosted rate-limit store without returning
  user data or secrets.
- Rate limiting uses isolated Upstash credentials. The in-process fallback is
  local-development only; staging and production fail closed with HTTP 503 when
  shared Redis is missing or unavailable.
- Build logs and server logs contain no secrets. Health, error, and database
  outage behavior have been reviewed.
- Custom hostname, HTTPS, email deliverability, monitoring, rollback, and cost
  budgets have been configured in AWS and Supabase.

## Current limits

The repo is prepared for Amplify deployment, but no AWS app, domain, secrets,
staging Supabase project, or production migration was created by this change.
Hosted Auth, RLS, payments, webhook delivery, scaling, and rollback still need
to be verified against those real environments. Production readiness cannot
be claimed until that release gate passes.
