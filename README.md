# Commun.dev

**Commun.dev is a developer community for publishing technical work, connecting with other developers, discovering engineering content, and building projects together.**

The application is a single **Next.js App Router** deployment backed by **Supabase**. It combines first-party Commun posts and discussions with clearly attributed, read-only previews from external developer publishers.

[Repository](https://github.com/Pradumnsaindane/Commun) · [Architecture](ARCHITECTURE.md) · [API contracts](docs/api-contracts.md) · [Deployment guide](docs/deployment.md)

---

## Contents

- [Product overview](#product-overview)
- [Technology stack](#technology-stack)
- [Application architecture](#application-architecture)
- [Core application workflows](#core-application-workflows)
- [Developer news aggregation](#developer-news-aggregation)
- [Data model and security](#data-model-and-security)
- [Repository structure](#repository-structure)
- [Local development](#local-development)
- [Environment configuration](#environment-configuration)
- [CI, preview, and release workflow](#ci-preview-and-release-workflow)
- [Scripts and verification](#scripts-and-verification)
- [Deployment and operations](#deployment-and-operations)
- [Feature boundaries](#feature-boundaries)
- [Further documentation](#further-documentation)

## Product overview

Commun is designed around a practical developer journey: **learn → build → share → discuss → collaborate**.

### Product capabilities

| Area | What the application provides |
| --- | --- |
| Identity and onboarding | Email/password authentication, email verification, password recovery, profiles, username availability, and onboarding completion |
| Publishing | Long-form articles, short posts, code snippets, and link posts |
| Social interactions | Public latest feed, authenticated Following feed, likes, saves, comments, replies, and notifications |
| Developer discovery | Search, developer profiles, follows, topics, and discussions |
| Projects | Project pages, visibility, repository/site links, project stages, and owner-managed team membership |
| Developer network | Attributed previews from DEV Community, GitHub Engineering, Hacker News, Stack Overflow, and optional daily.dev |
| Dashboard | Supabase-backed account, publishing, network, notification, activity, project, and developer-news summaries |
| Trust and operations | Reports, moderation actions, admin user management, audit logs, and product telemetry |
| Creator monetization | Membership and billing capabilities backed by configured payment integrations |

**External publisher stories are not Commun posts.** They are displayed as attributed, read-only previews and link readers to the original publisher. Commun does not present third-party stories as if they were authored by Commun members.

Some product areas have visible routes or early UI but are not complete persisted workflows. See [Feature boundaries](#feature-boundaries) and the [engineering report](docs/engineering-report.md) before treating a surface as production-ready.

## Technology stack

| Layer | Technology | Responsibility |
| --- | --- | --- |
| Web application | Next.js 16 App Router, React 19 | Server-rendered pages, layouts, client interactions, and route handlers |
| Language | TypeScript | Strict application and API contracts |
| Styling | Tailwind CSS 4, CSS custom properties | Responsive UI and semantic design tokens |
| Authentication and database | Supabase Auth, PostgreSQL, Row Level Security | Identity, relational data, and authorization at the database boundary |
| API validation | Zod | Runtime validation of request and query inputs |
| Frontend API client | Typed feature API modules and a shared API client | Consistent requests, parsing, and error handling |
| Rate limiting | Upstash Redis REST API | Shared rate-limit state across server instances |
| Payments | Stripe integration and billing modules | Membership and creator billing workflows when configured |
| Developer content | DEV Community, GitHub Engineering RSS, Hacker News, Stack Exchange, optional daily.dev | External engineering-story metadata |
| Testing | Vitest, TypeScript, ESLint | Unit/service tests, static validation, and code quality |
| Package manager/runtime | npm, Node.js 22.22.2 or newer | Dependency installation and application scripts |

The root directory is the deployable Next.js application. Older static HTML/Vite files and visual prototypes remain in the repository as historical/reference material; they are not the production Next.js application entry point.

## Application architecture

Commun uses a **modular monolith**: one Next.js application and one deployment boundary, with explicit logical layers for UI, API transport, business logic, data access, and shared contracts. This keeps deployment straightforward without mixing route handlers, UI components, and database queries into one layer.

### High-level architecture

```mermaid
flowchart TB
    Browser["Browser"]
    UI["Next.js pages and React components"]
    Feature["features/<domain>/api.ts"]
    Client["features/api-client.ts"]
    Route["app/api/v1/* route adapters"]
    HTTP["server/http/*"]
    Service["server/modules/* domain services"]
    Repo["server/repositories/*"]
    Supabase[("Supabase Auth + PostgreSQL")]
    RSC["Server Components / server-side read models"]
    SSR["Supabase server client"]

    Browser --> UI
    UI -->|Interactive actions| Feature
    Feature --> Client
    Client -->|Versioned HTTP| Route
    Route --> HTTP
    HTTP --> Service
    Service --> Repo
    Repo --> Supabase
    UI -->|Initial page data| RSC
    RSC --> SSR
    SSR --> Supabase
```

There are two read/write paths:

1. **Interactive client operations** use a typed feature API, the shared API client, and the versioned route/service/repository layers.
2. **Server-rendered page data** is loaded by Server Components and server-side read models using the Supabase server client. The user session is resolved on the server; database policies remain the final data-access boundary.

### Backend request lifecycle

```mermaid
sequenceDiagram
    autonumber
    participant UI as React UI
    participant Feature as Feature API
    participant Client as Shared API client
    participant Route as /api/v1 route
    participant Service as Domain service
    participant Repo as Repository
    participant DB as Supabase

    UI->>Feature: User action
    Feature->>Client: Typed request
    Client->>Route: HTTP request
    Route->>Service: Validated input + request context
    Service->>Repo: Domain operation
    Repo->>DB: Supabase query or mutation
    DB-->>Repo: Data / database result
    Repo-->>Service: Repository result
    Service-->>Route: Service result
    Route-->>Client: JSON response + HTTP status
    Client-->>Feature: Typed payload or API error
    Feature-->>UI: Update the interface
```

### Layer responsibilities

| Layer | Location | Responsibility |
| --- | --- | --- |
| Pages and UI | `app/**/page.tsx`, `components/` | Routing, rendering, forms, state, and user feedback |
| Feature API | `features/<domain>/api.ts` | Typed functions for a product domain |
| Shared API client | `features/api-client.ts` | API base path, JSON transport, response parsing, and typed errors |
| HTTP adapters | `app/api/v1/**/route.ts` | HTTP method handling and delegation to backend services |
| HTTP infrastructure | `server/http/` | Request context, response envelopes, bounded body parsing, and common helpers |
| Domain services | `server/modules/` | Business rules, authorization decisions, and domain workflows |
| Repositories | `server/repositories/` | Supabase data-access operations |
| Shared contracts | `packages/shared/` | Shared TypeScript types, Zod schemas, constants, and pure utilities |
| Cross-cutting libraries | `lib/` | Supabase clients, news providers, rate limits, billing, environment checks, and utilities |
| Database history | `supabase/migrations/` | Version-controlled schema, indexes, grants, RLS policies, and database functions |

### API conventions

- **`/api/v1/*` is the canonical application API prefix.** The shared `API_BASE` constant is defined in `packages/shared/constants/index.ts`.
- Frontend components should call functions in `features/<domain>/api.ts`; they should not construct API URLs or call `fetch('/api/...')` directly.
- `features/api-client.ts` centralizes JSON serialization, response parsing, and errors such as `ApiError`, `SessionExpiredError`, and `NetworkError`.
- New route handlers should be thin adapters. Put domain behavior in `server/modules/` and data-access code in `server/repositories/`.
- Legacy unversioned `/api/*` routes are compatibility adapters. Do not add new frontend calls to those paths.
- Provider callbacks such as the Stripe webhook and Supabase auth callback remain unversioned integration endpoints by design.

See [API contracts](docs/api-contracts.md) for endpoint inventory, status codes, error shapes, and the procedure for adding an endpoint.

## Core application workflows

### 1. Registration and authenticated session

```mermaid
flowchart TD
    A["Visitor opens Register"] --> B["Submit validated account details"]
    B --> C["Supabase Auth creates identity"]
    C --> D["Email verification / callback"]
    D --> E["Server resolves verified session"]
    E --> F["Profile and onboarding flow"]
    F --> G["Active authenticated Commun session"]
    G --> H["RLS-scoped reads and writes"]
```

- Authentication is handled by Supabase Auth.
- Server-side code resolves the current user from the verified Supabase session.
- User identity and ownership are derived from the session, not trusted from a client-supplied user ID.
- Profile role and status changes are server-managed; privileged operations require explicit authorization.

### 2. Publishing and community interaction

```mermaid
flowchart TD
    A["Developer writes article, post, snippet, or link"] --> B["Client validates input"]
    B --> C["Typed feature API request"]
    C --> D["Versioned API route"]
    D --> E["Service checks session, ownership, and rules"]
    E --> F["Repository writes to Supabase"]
    F --> G["Post and related records become readable under RLS"]
    G --> H["Feed, profile, search, and notifications"]
```

Typical journeys include:

1. Create or edit an article, short post, code snippet, or link.
2. Publish content and associate it with relevant topics.
3. Discover developers and follow their profiles.
4. Read the public Latest feed or the authenticated Following feed.
5. Like, save, comment, reply, and receive notifications.
6. Start a discussion around an engineering topic or external story.

### 3. Project collaboration

Project pages use the existing project persistence model. Owners can manage project details, visibility, repository/site links, project stages, and team membership. Authorization is scoped to the authenticated owner/member and enforced by backend checks and database policies.

### 4. Dashboard reads

The dashboard is a **community overview**, not a general-purpose project-management workspace. It combines account/profile information, authored posts, followers/following, saved content, unread notifications, recent account activity, project records, and developer-news summaries. When a data query is unavailable, the UI should distinguish an unavailable metric from a real zero.

## Developer news aggregation

Commun's Developer network combines independent public engineering sources while preserving publisher attribution.

### News architecture

```mermaid
flowchart TB
    subgraph Sources["External publishers"]
        DEV["DEV Community API"]
        GH["GitHub Engineering RSS"]
        HN["Hacker News Firebase API"]
        SO["Stack Exchange API"]
        DD["daily.dev Public API (optional token)"]
    end

    Adapters["lib/news-providers.ts"]
    Normalize["Validate, normalize, categorize, deduplicate"]
    Cache["Per-provider Next.js fetch cache"]
    ReadModel["lib/news.ts read model"]
    DB[("Supabase developer_news")]
    Consumers["Feed · News page · Dashboard · Learning"]

    DEV --> Adapters
    GH --> Adapters
    HN --> Adapters
    SO --> Adapters
    DD --> Adapters
    Adapters --> Normalize
    Normalize --> Cache
    Cache --> ReadModel
    ReadModel <--> DB
    ReadModel --> Consumers

    Scheduler["GitHub Actions or Vercel scheduled trigger"]
    Ingest["POST /api/v1/news/ingest"]
    Admin["CRON_SECRET / admin authorization"]
    Upsert["Service-role metadata upsert"]
    Scheduler --> Ingest
    Ingest --> Admin
    Admin --> Upsert
    Upsert --> DB
```

### Provider behavior

| Source | Integration | Refresh window |
| --- | --- | --- |
| DEV Community | Public fresh-articles API | 5 minutes |
| GitHub Engineering | RSS feed | 15 minutes |
| Hacker News | Firebase top-stories and item APIs | 5 minutes |
| Stack Overflow | Stack Exchange questions API | 15 minutes |
| daily.dev | Public popular feed; server-side bearer token required | 8 hours |

The read model merges persisted metadata with cached upstream responses, normalizes canonical URLs, removes duplicates, assigns developer-topic categories, and reports provider/database status. If Supabase is unavailable or not configured, public provider previews can still be returned where the upstream feeds are reachable.

**The integration is cached near-real-time, not a WebSocket stream.** Refresh windows are cache policies, not a promise that every publisher update appears instantly. Commun stores story metadata and links; readers open the original publisher for the full article.

### Scheduled ingestion

The repository currently contains two scheduler configurations:

- **GitHub Actions:** `.github/workflows/news-ingest.yml` runs every 5 minutes and supports manual dispatch.
- **Vercel Cron:** `vercel.json` defines a 15-minute POST schedule for `/api/v1/news/ingest`.

Use **one scheduled trigger per deployment environment** unless duplicate invocations are intentional. The upsert is designed to avoid duplicate story records, but enabling both schedulers can create unnecessary requests and consume provider quota.

To activate the GitHub Actions workflow, configure:

- Repository variable `NEWS_INGESTION_URL`: the deployed site origin, without the route suffix.
- Repository secret `CRON_SECRET`.
- The same `CRON_SECRET` in the application hosting environment.
- Server-only `SUPABASE_SERVICE_ROLE_KEY` in the application hosting environment.

The ingestion route accepts the matching bearer secret or an authorized admin session and requires the server-only Supabase service-role client to persist metadata. daily.dev remains optional; leaving `DAILY_DEV_API_TOKEN` blank disables only that provider.

## Data model and security

### Domain data

The version-controlled Supabase migrations describe the application's relational model. Core domain groups include:

| Domain | Representative records |
| --- | --- |
| Identity | Supabase Auth users and Commun profiles |
| Publishing | Posts, post topics, topics, article metadata |
| Social graph | Follows, likes, saves, comments, replies, discussions |
| Community operations | Notifications, reports, moderation/audit records, product events |
| Projects | Community projects and project team membership |
| Developer news | Publisher metadata in `developer_news`; user saved-news records where enabled |
| Monetization | Membership, billing, payout, and payment-provider records |

The exact schema and policies are defined by the ordered files in `supabase/migrations/`. Do not infer that a hosted Supabase project is current simply because a migration exists in Git.

### Security boundaries

- **Authentication:** resolve users through Supabase Auth on the server.
- **Authorization:** validate ownership, active status, and role for each protected operation.
- **Row Level Security:** use Supabase RLS as the database-level boundary for user-owned and publicly readable records.
- **Privileged access:** keep `SUPABASE_SERVICE_ROLE_KEY` server-only and use it only after the appropriate server-side authorization check.
- **Input validation:** validate request bodies and query parameters with Zod or shared schemas; clamp pagination and sanitize search filters.
- **Rate limiting:** use Upstash for shared rate-limit state. The in-process fallback is for local development only; hosted environments must fail closed when the shared store is unavailable.
- **Payments:** verify signed provider webhooks. Do not grant entitlements based only on a browser redirect or client-side success state.
- **Secrets:** never put service-role, cron, daily.dev, Stripe, or other private credentials in a `NEXT_PUBLIC_*` variable or commit them to the repository.

The public engagement-count RPC returns aggregate counts for eligible published posts; it does not grant public access to individual like/save records.

## Repository structure

```text
Commun/
├── app/
│   ├── (product pages)/       Next.js pages, layouts, and route segments
│   └── api/
│       ├── v1/                Canonical versioned API route handlers
│       └── webhooks/          Provider callbacks (for example Stripe)
├── components/                Shared UI and product components
├── features/
│   ├── api-client.ts          Centralized typed HTTP client
│   └── */api.ts               Feature-scoped API functions
├── lib/                       Supabase, news, billing, security, and utilities
├── server/
│   ├── http/                  Request context and response helpers
│   ├── modules/               Domain services
│   └── repositories/          Supabase data-access layer
├── packages/shared/            Shared API types, schemas, constants, utilities
├── supabase/
│   └── migrations/             Versioned database schema and policy changes
├── docs/                       Architecture, API, setup, and operations guides
├── .github/workflows/          CI and scheduled automation
├── amplify.jsonc               AWS Amplify Gen 3 build configuration
├── vercel.json                 Vercel framework / schedule configuration
└── package.json                Dependencies and developer scripts
```

## Local development

### Requirements

- Node.js **22.22.2 or newer** (see the `engines` field in `package.json`)
- npm 10 or newer
- A Supabase project for authenticated, persisted application workflows
- Optional: Supabase CLI for local database development
- Optional: Upstash, Stripe, and daily.dev credentials for the corresponding integrations

### 1. Clone and install

~~~bash
git clone https://github.com/Pradumnsaindane/Commun.git
cd Commun
npm ci
~~~

### 2. Configure local environment

~~~bash
cp .env.example .env.local
~~~

Fill the required public Supabase values and local site URL in `.env.local`. Add server-only integration secrets only when you are testing those integrations. Keep `.env.local` out of Git.

### 3. Start the application

~~~bash
npm run dev
~~~

Open <http://localhost:3000>.

### 4. Optional: use local Supabase

~~~bash
npm run supabase:start
npm run supabase:status
~~~

Apply/reset the local development database only when you intend to rebuild the local database:

~~~bash
npm run db:reset
~~~

**Do not run a local reset or seed workflow against a hosted staging or production project.** Review [Supabase production setup](docs/supabase-production-setup.md) before applying migrations to a hosted database.

## Environment configuration

Copy `.env.example` to `.env.local`. The committed template intentionally leaves secrets blank.

| Variable | Scope | Purpose |
| --- | --- | --- |
| `NEXT_PUBLIC_APP_ENV` | Public | Environment identity, such as local, staging, or production |
| `NEXT_PUBLIC_SUPABASE_URL` | Public | Supabase project URL |
| `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` | Public | Supabase publishable/anon key |
| `NEXT_PUBLIC_SITE_URL` | Public | Canonical application origin |
| `SUPABASE_SERVICE_ROLE_KEY` | Server-only | Privileged Supabase operations after authorization |
| `KV_REST_API_URL`, `KV_REST_API_TOKEN` | Server-only | Upstash REST rate-limit connection |
| `UPSTASH_REDIS_REST_URL`, `UPSTASH_REDIS_REST_TOKEN` | Server-only | Canonical Upstash variable names; take precedence when configured |
| `CRON_SECRET` | Server-only | Protects scheduled developer-news ingestion |
| `DAILY_DEV_API_TOKEN` | Server-only, optional | Enables the daily.dev public feed |
| `STRIPE_SECRET_KEY`, `STRIPE_WEBHOOK_SECRET` | Server-only | Stripe API and webhook verification |
| `STRIPE_PRICE_MEMBERSHIP_MONTHLY` | Server-only | Membership price identifier |
| `STRIPE_PLATFORM_FEE_PERCENT` | Server-only | Platform fee percentage; defaults to 10 |

Some integrations require additional provider-specific configuration not listed in the basic template. Follow the relevant deployment and billing documentation rather than copying secrets into source files.

## CI, preview, and release workflow

### Pull request lifecycle

```mermaid
flowchart TD
    A["Create feature branch from main"] --> B["Implement change and add tests"]
    B --> C["Open pull request targeting main"]
    C --> D["GitHub Actions CI"]
    D --> E{"All required checks pass?"}
    E -->|No| F["Inspect logs, fix, and push update"]
    F --> D
    E -->|Yes| G["Review code and preview deployment"]
    G --> H["Merge pull request"]
    H --> I["Main branch deployment workflow"]
    I --> J["Smoke test and verify integrations"]
```

### GitHub Actions CI

The workflow at `.github/workflows/ci.yml` runs for:

- Pushes to `main`.
- Pull requests targeting `main`.
- Manual workflow dispatch.

Its validation job runs in this order:

1. Check out the repository.
2. Set up Node.js 22 and npm cache.
3. Install locked dependencies with `npm ci`.
4. Run the Vitest suite.
5. Run TypeScript validation.
6. Run ESLint.
7. Build the production Next.js application.
8. Audit production dependencies with `npm audit --omit=dev --audit-level=high`.
9. Publish a development-dependency audit summary.

A connected hosting provider may also report a separate preview deployment status on the pull request. Treat the GitHub Actions checks and the hosting provider's deployment status as separate signals; a successful preview does not replace the test, typecheck, lint, build, or security checks.

### Recommended release sequence

1. Keep changes on a focused feature or documentation branch.
2. Add/update tests when application behavior changes.
3. Open a pull request against `main`.
4. Wait for required CI checks and preview deployment to complete.
5. Review the diff, database migrations, environment requirements, and preview behavior.
6. Merge only after the checks and review are satisfactory.
7. Deploy through the configured hosting environment.
8. Run the post-deploy smoke test and verify authentication, database access, rate limiting, and any enabled external integrations.

## Scripts and verification

| Command | Purpose |
| --- | --- |
| `npm run dev` | Start the Next.js development server |
| `npm run build` | Create the production build |
| `npm run start` | Serve the production build |
| `npm run typecheck` | Run TypeScript without emitting files |
| `npm run lint` | Run ESLint |
| `npm test` | Run the Vitest suite |
| `npm run test:smoke` | Run the HTTP smoke-test script against a running deployment |
| `npm run verify:connectivity` | Check required environment shape and external connectivity |
| `npm run verify:integration` | Run the isolated-project integration harness |
| `npm run supabase:start` | Start local Supabase services |
| `npm run supabase:stop` | Stop local Supabase services |
| `npm run supabase:status` | Show local Supabase status |
| `npm run db:reset` | Reset the local Supabase database |

Before opening a pull request, run:

~~~bash
npm run typecheck
npm run lint
npm test
npm run build
~~~

Integration verification scripts use explicit environment-variable gates and isolated project identity checks. Read their corresponding documentation before running them. Do not point test/verification scripts at production unless a documented procedure explicitly permits a read-only check.

## Deployment and operations

### Hosting

The repository includes an **AWS Amplify Gen 3** configuration in `amplify.jsonc`; the detailed deployment guide documents Amplify as the hosting target, with Supabase retained as the application backend. A Vercel configuration is also present in `vercel.json` and may be used by connected preview/scheduling workflows.

Choose and configure the production hosting provider deliberately. In every hosted environment:

- Use separate Supabase projects and Upstash namespaces for preview/staging and production.
- Store private keys in the provider's server-side secret manager.
- Configure Supabase Auth site URL and callback allowlists for the exact deployed origin.
- Keep public and server-only variables in the correct scopes.
- Configure the health/readiness check at `/api/health`.
- Confirm the shared rate-limit store is reachable; hosted rate-limited operations fail closed when it is missing.
- Verify the database schema, migration ledger, RLS, storage policies, and auth flows before release.
- Configure and test payment webhooks independently from browser redirects.
- Enable only the intended scheduled news-ingestion trigger for that environment.

### Database migration safety

The repository contains ordered Supabase migrations, including a reconstructed core baseline and later additive changes. A migration in Git is not proof that the same change is applied to a hosted project.

Before applying changes to staging or production:

1. Confirm the Supabase project reference and environment.
2. Inspect the hosted migration ledger and current schema.
3. Review the migration diff and backup/rollback plan.
4. Apply changes to an isolated staging project first.
5. Verify RLS and two-user ownership behavior.
6. Promote the reviewed migration through the production change process.

Do not use `supabase db reset` or development seed data on hosted environments.

### Health and observability

`GET /api/health` is a readiness endpoint. It checks deployment configuration and required backend dependencies using bounded, read-only probes. Its response is designed to report readiness without exposing credentials, database records, or provider details.

See [deployment](docs/deployment.md), [AWS Amplify deployment](docs/aws-amplify-deployment.md), [Supabase production setup](docs/supabase-production-setup.md), and [production notes](PRODUCTION.md) before deploying.

## Feature boundaries

The README intentionally distinguishes a visible route from a completed persisted product workflow.

- The dashboard is a community and publishing overview; it is not yet a full task/calendar/workspace product.
- Standalone topic communities, jobs, meetings, notes, knowledge documents, saved learning progress, and calendar/task workflows remain in development unless the engineering report marks a specific slice as completed.
- External news is publisher metadata with attribution and original-source links, not mirrored full articles.
- daily.dev is optional and requires a server-side token; other configured public providers remain independent of it.
- Live Supabase behavior, payment fulfillment, auth email delivery, and hosted RLS cannot be certified from unit tests alone. They require isolated environment credentials and integration verification.

## Further documentation

| Document | Contents |
| --- | --- |
| [ARCHITECTURE.md](ARCHITECTURE.md) | Detailed application boundaries, request lifecycle, authorization, and design decisions |
| [docs/api-contracts.md](docs/api-contracts.md) | Versioned endpoint inventory, request/response contracts, errors, and API development rules |
| [docs/deployment.md](docs/deployment.md) | Environment setup, preflight, deployment, and rollback |
| [docs/aws-amplify-deployment.md](docs/aws-amplify-deployment.md) | AWS Amplify Gen 3 hosting configuration and release procedure |
| [docs/supabase-production-setup.md](docs/supabase-production-setup.md) | Supabase project setup, migrations, RLS, Auth, and administrator bootstrap |
| [docs/engineering-report.md](docs/engineering-report.md) | Implemented, partial, blocked, and in-development product areas |
| [PRODUCTION.md](PRODUCTION.md) | Production security and payment notes |
| [docs/security-dependency-audit.md](docs/security-dependency-audit.md) | Dependency audit findings and remediation notes |

---

**Commun.dev** — a place to build in public, learn from the developer ecosystem, and grow through collaboration.
