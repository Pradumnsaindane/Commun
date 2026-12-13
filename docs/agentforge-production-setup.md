# AgentForge environment and database setup

AgentForge is a new application surface in this repository. Its workspace tables are separate from Commun's existing product tables. Apply the migration to an isolated AgentForge Supabase project first; do not apply it to an existing production database until you have reviewed the schema and backup.

## 1. Create an isolated Supabase project

1. Create a Supabase project for AgentForge in the region where your users and legal requirements permit data storage.
2. Turn on email confirmation and configure SMTP before inviting real users. Configure the Auth site URL and allowed redirects for local development and your Amplify domain, including `/auth/callback` and `/reset-password`.
3. In SQL Editor, review and run `supabase/migrations/20261213110000_agentforge_core.sql`.
4. Confirm the migration completed, then inspect Table Editor: every `agentforge_*` table should have RLS enabled. Test as two separate confirmed users: neither should read the other's workspace unless invited.
5. Enable automated backups/PITR appropriate to the plan, retain a tested restore procedure, and keep a separate staging project for future migrations.

The migration creates profile bootstrap and workspace owner membership, workspace-scoped policies, immutable published workflow snapshots, hashed invitation tokens, and server-only credential/event tables. `service_role` bypasses RLS: use it only in server modules and never put it in a `NEXT_PUBLIC_` variable.

## 2. Local environment

Copy `.env.example` to `.env.local` and set:

```dotenv
NEXT_PUBLIC_SUPABASE_URL=https://<project-ref>.supabase.co
NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY=<Supabase publishable key>
SUPABASE_SERVICE_ROLE_KEY=<server-only service role key>
NEXT_PUBLIC_SITE_URL=http://localhost:3000
UPSTASH_REDIS_REST_URL=https://<database>.upstash.io
UPSTASH_REDIS_REST_TOKEN=<server-only token>
```

Restart the dev server after editing environment variables. For a quick local run, use `npm ci` and `npm run dev`.

## 3. AWS Amplify Hosting

1. Connect the repository and select the branch to deploy. Keep preview/staging and production branches pointed at separate Supabase projects.
2. Amplify should detect the Next.js application from the root `package.json`; use Node.js 22 or 24 and the lockfile install. This repo currently uses Next.js 16.4, so check the current Amplify SSR support matrix before deployment. The AWS documentation currently lists Next.js 16.2+ as recommended and supports SSR, middleware/proxy, API routes, and dynamic routes. See [Amplify SSR supported features](https://docs.aws.amazon.com/amplify/latest/userguide/ssr-supported-features.html).
3. Add the Supabase and site URL values above, plus the Upstash URL/token for shared production rate limiting, in Amplify's application environment settings. Never add server secrets as browser-visible variables. Use Amplify's secret/environment handling, restrict console access, and rotate any key if exposed. AgentForge write routes fail closed in production if shared rate-limit storage is missing.
4. Set `NEXT_PUBLIC_SITE_URL` to the final HTTPS domain. Add that domain and the Auth callback/reset URLs to Supabase's allow list.
5. Deploy staging first. Check signup, confirmation, sign-in, recovery, workspace isolation, app routes, server logs, and the migration version before promoting a branch to production.
6. Attach the production domain only after those checks pass; configure DNS/TLS in Amplify and monitor SSR/API errors and Supabase usage.

## 4. Current implementation boundary

The repository currently persists profiles, workspaces, memberships, invitations, agents, workflow drafts and versions, run records, integration metadata, subscriptions, and transactions. Workspace reads/writes use authenticated Supabase sessions and RLS. The invitation link is single-use, email-bound, expires after seven days, and stores only a SHA-256 token hash; SMTP delivery is not connected, so an admin must share the displayed link securely.

These services still need implementation/configuration before accepting production traffic for the related capability:

- **Agent execution:** no trusted worker/provider runtime adapter exists. Run creation, streaming logs, cancellation, retries, output storage, token accounting, and provider calls are intentionally unavailable.
- **Payments:** checkout, Stripe webhook verification/idempotency, plan changes, refunds, invoice generation, and paid-access enforcement are not implemented. Do not add live billing credentials or sell plans yet. Existing `STRIPE_*` values belong to Commun creator memberships and are not AgentForge billing config.
- **Integrations:** credential encryption/key rotation and provider adapters are not implemented. The UI does not collect credentials.
- **Account lifecycle:** profile editing works; avatar upload, connected account OAuth, and account deletion are not implemented. Account deletion needs retention, ownership-transfer, and billing policies first.
- **Deployment proof:** this runbook is a checklist, not a report of an applied migration or completed AWS deployment. You must run the migration and validate using your own Supabase/AWS accounts.

The public product preview and marketing examples are demonstration content. Metrics are labeled illustrative, testimonials are marked pending approval, and live application analytics only use stored run records.

## 5. Operational checklist before real users

- Apply and review the migration in staging; test owner/admin/member access with distinct accounts.
- Configure Supabase SMTP, email rate limits, Auth redirect allowlists, database backups, and an incident contact.
- Configure Amplify HTTPS, environment separation, least-privilege access, log retention, and alerting.
- Complete privacy/terms content, data retention, support and billing policies, and approval of quotes/company names.
- Build, threat-model, and load-test the execution worker, encrypted provider-secret vault, and verified payment webhook before enabling those features.
- Run the repository tests and production preflight after credentials are configured. No production credentials or user data were available to validate this setup here.
