# Deployment guide

The root directory is the deployable Next.js application. The selected production target is AWS Amplify Hosting with Supabase retained for Auth, Postgres, Storage, and Realtime. Use [\`docs/aws-amplify-deployment.md\`](aws-amplify-deployment.md) for current hosting steps and [\`docs/supabase-production-setup.md\`](supabase-production-setup.md) for database setup.

## 1. Environment variables

Copy \`.env.example\` to \`.env.local\` for local development. Never commit real credentials.

| Variable | Scope | Required | Purpose |
| --- | --- | --- | --- |
| \`NEXT_PUBLIC_SUPABASE_URL\` | Client + server | Yes | Supabase project gateway |
| \`NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY\` | Client + server | Yes | Supabase publishable/anon key; legacy anon name is accepted by helpers |
| \`NEXT_PUBLIC_SITE_URL\` | Client + server | Yes | Canonical origin for redirects, sitemap, and robots |
| \`SUPABASE_SERVICE_ROLE_KEY\` | Server only | Yes for admin/moderation and news ingestion | Privileged Supabase operations after role checks |
| \`KV_REST_API_URL\` / \`KV_REST_API_TOKEN\` | Server only | Required outside local | Upstash REST rate-limit namespace |
| \`UPSTASH_REDIS_REST_URL\` / \`UPSTASH_REDIS_REST_TOKEN\` | Server only | Required outside local | Canonical Upstash names; preferred when both sets are present |
| \`CRON_SECRET\` | Server only | For scheduled ingestion | Bearer secret for \`/api/v1/news/ingest\` |
| \`DAILY_DEV_API_TOKEN\` | Server only | Optional | Enables the daily.dev popular feed; leave blank to disable it |
| \`STRIPE_SECRET_KEY\` | Server only | For billing | Stripe API client |
| \`STRIPE_WEBHOOK_SECRET\` | Server only | For billing | Verifies webhook signatures |
| \`STRIPE_PRICE_MEMBERSHIP_MONTHLY\` | Server only | For billing | Recurring platform price id |
| \`STRIPE_PLATFORM_FEE_PERCENT\` | Server only | Optional | Platform fee, default \`10\` |

Configuration rules:

- Server-only values must not start with \`NEXT_PUBLIC_\`.
- Use separate Supabase projects or schemas and separate Upstash namespaces for local, preview, and production.
- Configure Supabase Site URL and redirect allowlist with exact origins before testing auth.
- Configure the Stripe webhook endpoint to \`https://<origin>/api/webhooks/stripe\` and subscribe to the checkout/completion, subscription lifecycle, account, full-refund, and dispute events handled by \`app/api/webhooks/stripe/route.ts\`.
- Billing actions return HTTP 503 and hide purchase controls when Stripe variables are missing or still contain \`.env.example\` placeholders.
- Placeholder detection lives in \`lib/env.ts\`. Production and staging require HTTPS Supabase, a server-only service key, a secure site origin, and Upstash Redis. Rate-limit checks fail closed with HTTP 503 if the shared store is missing or unavailable; the in-process limiter is local-only.
- \`GET /api/health\` is a readiness check. It verifies environment configuration and makes a bounded, read-only database probe. It returns only check statuses, never host names, credentials, or user data.
- Protected pages fail closed (redirect to \`/login\`) when Supabase is unconfigured or an auth check fails.

## 2. Preflight checks

Run from the repository root:

\`\`\`bash
npm install
npm run typecheck
npm run lint
npm test
npm run build
\`\`\`

## 3. Supabase preflight

Run the secret-safe connectivity check first:

\`\`\`bash
npm run verify:connectivity
\`\`\`

It prints only masked hosts and configuration shapes, then exits non-zero if the URL or keys are missing, still placeholders, or unreachable.

For an isolated project with the four test accounts and fixtures, run the read-only account/RLS harness:

\`\`\`bash
npm run verify:integration
\`\`\`

It requires \`PHASE_D_CONFIRM_ISOLATED=yes\`, a matching \`PHASE_D_PROJECT_REF\`, and the \`PHASE_D_*\` credentials. It refuses the application project and performs no writes. See \`docs/phase-d-integration-report.md\` for the full isolated-project procedure.

Before release, confirm that the deployed Supabase database has the current social schema/RLS migrations, profile privilege guard, and the additive post-engagement-count migration. Do not apply migrations to the production project until its project ref, migration ledger, schema, and backup have been verified.

## 4. Deployment

Use the AWS Amplify deployment flow documented in \`docs/aws-amplify-deployment.md\`. The build command is \`npm run build\`; Next.js produces the application output. Treat Vercel preview deployments as previews only unless the production target is intentionally changed.

After deployment, verify sign-in, onboarding, publishing, follows, likes, saves, comments, notifications, public feed browsing, Following feed access, the developer network stream, project creation, and admin/moderation flows using approved test accounts.

## 5. Responsive smoke matrix

Check these widths on the homepage, feed, article, profile, discussion, search, and login flows:

\`\`\`text
1920  1440  1280  1024  768  390  375
\`\`\`

For each, verify no horizontal overflow, reachable navigation/actions, and readable cards/code blocks.

## 6. Rollback

If a release fails:

1. Roll back the AWS Amplify deployment to the last known-good build.
2. Do not reset or reseed production data.
3. Revert environment variable changes only after confirming which deployment scope they affect.
4. Re-run the preflight suite against the restored deployment.
5. If a Stripe webhook caused incorrect state, reconcile from the Stripe event ledger rather than granting access from a browser redirect.

## 7. Known external dependencies

| Capability | External requirement |
| --- | --- |
| All persisted data and auth journeys | Reachable Supabase project with correct schema/RLS |
| Rate limiting across instances | Upstash Redis credentials |
| Memberships, payouts, billing portal | Stripe keys, price, webhook endpoint, Connect configuration |
| On-demand developer news | Public DEV Community, GitHub Engineering RSS, Hacker News, and Stack Exchange endpoints |
| daily.dev developer feed | Optional server-only \`DAILY_DEV_API_TOKEN\` |
| Scheduled news refresh | GitHub Actions workflow plus the repository variable and secret described below |
| Moderator/admin smoke tests | Provisioned accounts with the corresponding app metadata |

## 8. Developer news proxy

The social feed separates first-party Commun posts from a read-only developer-network stream. External stories retain their publisher, source URL, date, tags, and any available short publisher-provided summary; readers open the original story rather than interacting with a copied post.

The server applies per-source fetch caching: DEV Community and Hacker News at 5 minutes, GitHub Engineering RSS and Stack Exchange at 15 minutes, and daily.dev at 8 hours. daily.dev's free API tier allows 200 requests per 30 days; an 8-hour cache window means a normal refresh schedule uses about 90 calls per month before manual refreshes or cache misses. These are freshness windows, not a promise of instantaneous updates. Stack Exchange and Hacker News results are discussion/story metadata; they are not presented as editorial endorsements.

\`DAILY_DEV_API_TOKEN\` is optional. Keep it only in the server environment/hosting secret manager. Leaving it blank disables daily.dev while the other public providers continue working. Never prefix it with \`NEXT_PUBLIC_\`, add it to browser code, or commit a real token.

The scheduled GitHub Actions workflow runs every 5 minutes and can also be started manually. To activate it:

1. Set the GitHub repository variable \`NEWS_INGESTION_URL\` to the deployed site origin (for example, \`https://commun.dev\`).
2. Add a GitHub repository secret named \`CRON_SECRET\`.
3. Set the same \`CRON_SECRET\` in the application hosting environment.

The workflow skips safely while either GitHub setting is absent. It calls \`POST /api/v1/news/ingest\`, which persists normalized story metadata into the Supabase \`developer_news\` cache using the service-role client. The code change does not provision hosting secrets or modify any live Supabase project.
