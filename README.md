# Commun.dev

Commun.dev is a developer community built with the Next.js App Router, React, TypeScript, Tailwind CSS, and Supabase. Developers can publish posts and code snippets, discuss technical work, discover people, share projects, and build small teams around their work.

The deployed application is the root Next.js project. Legacy static HTML/Vite prototypes remain in the repository as reference material, but they are not part of the Next.js deployment.

## Product surface

Implemented and connected to persisted data:

- Email/password authentication, verification, reset flows, and onboarding.
- Developer profiles with username availability checks and profile completion state.
- Public latest social feed and authenticated Following feed, with publishing, likes, saves, comments, and notifications.
- Developer news proxy for DEV Community, GitHub Engineering RSS, Hacker News, Stack Exchange, and optional daily.dev; external stories remain attributed and read-only.
- Global discussions and replies.
- Developer/search discovery and current developer news from external engineering sources.
- Project pages with public/private visibility, repository and site links, project stages, and owner-managed team membership.
- Public reading paths assembled from cached external developer stories. Reading progress is not saved.
- A Supabase-backed developer dashboard for published posts, followers, following, saved posts, recent activity, and external reading.
- Reports, moderator queue actions, admin user management, and audit logs.
- Stripe memberships, gated article access, Connect payouts, earnings ledger, and signed webhook fulfillment.

Still in development: standalone topic communities, jobs, tasks, meetings, notes, knowledge documents, saved learning progress, and calendar events. The dashboard is a community overview, not a general task/calendar workspace.

## Technology

| Layer | Choice |
| --- | --- |
| Framework | Next.js 16 App Router, React 19 |
| Language | TypeScript (strict) |
| Styling | Tailwind CSS 3 with CSS custom-property design tokens |
| Identity/data | Supabase Auth, Postgres, RLS, Realtime |
| Validation | Zod at API boundaries |
| Payments | Stripe Checkout, Billing Portal, Connect, signed webhooks |
| Rate limiting | Shared Upstash Redis; process-local fallback is restricted to local development |
| Tests | Vitest |
| Deployment | AWS Amplify Hosting for Next.js; Supabase remains the backend |

## Design system

The application uses a light, warm printed palette with beige paper, cocoa ink, taupe labels, thin rules, and code-editor surfaces. `app/globals.css` declares the shared semantic tokens, and `lib/design-tokens.ts` documents the palette. The public site adds a dotted rail frame and restrained motion; system-wide dark mode is not enabled.

The dark styles in root `style.css`, `main.js`, `index.html`, `dist/`, and `commun.dev/` belong to non-deployed prototypes and are preserved only as historical references.

## Request architecture

```mermaid
flowchart LR
  UI[React features and components] --> Client[features/api-client.ts]
  Client --> V1[/api/v1/* route adapters]
  V1 --> Services[server/modules/* business services]
  Services --> Repos[server/repositories/*]
  Repos --> Supabase[(Supabase Postgres)]
  Legacy[/api/* legacy routes] --> V1
```

- `features/*/api.ts` is the only frontend layer that builds API calls.
- `app/api/v1/*` is the canonical HTTP boundary.
- `server/modules/*` contains domain business rules and authorization-aware service results.
- `server/repositories/*` owns Supabase query construction.
- `packages/shared/*` contains API types, schemas, constants, and shared utilities imported through `@shared/*`.
- Legacy `/api/*` paths are thin compatibility re-exports of `/api/v1/*` handlers.

See `ARCHITECTURE.md` and `docs/api-contracts.md` for details.

## Getting started

Requirements:

- Node.js 20 or newer
- npm
- Access to a Supabase project with the application schema and Auth configured

```bash
npm install
cp .env.example .env.local
npm run dev
```

The development server runs at <http://localhost:3000>. Fill `.env.local` with Supabase values before testing data-backed journeys. Do not put service-role or Stripe secret keys in client-side variables.

## Scripts

```bash
npm run typecheck   # TypeScript strict check
npm run lint        # ESLint
npm test            # Vitest suite
npm run build       # Production Next.js build
npm run test:smoke  # HTTP smoke script against a running deployment
```

## Documentation

- `ARCHITECTURE.md` — application boundaries and request lifecycle
- `docs/api-contracts.md` — canonical endpoints and frontend API conventions
- `docs/deployment.md` — environment, preflight, deployment, and rollback notes
- `docs/aws-amplify-deployment.md` — AWS Amplify app deployment with Supabase retained as backend
- `docs/supabase-production-setup.md` — staging-first Supabase project, migration, RLS, Auth, and first-admin instructions
- `docs/engineering-report.md` — completed/partial/not implemented/blocked status
- `PRODUCTION.md` — production security and payment notes
- `docs/phase-0-audit-and-transformation-plan.md` — original transformation plan

## Important constraints

- No database migrations, production data changes, commits, or deployments are performed by this repository work unless explicitly requested and reviewed.
- Billing, admin, and moderator capabilities require additional environment variables and provisioned accounts.
- Data-backed journeys cannot be verified without reachable Supabase credentials and a test account.
