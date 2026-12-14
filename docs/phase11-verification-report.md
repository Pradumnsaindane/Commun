# Phase 11 — Verification Report

Date: 2026-12-14

Branch: `fix/community-project-api-rls` (based on `origin/main`)

## 1. Local verification

| Command | Result | Notes |
| --- | --- | --- |
| `npm run typecheck` | **PASS** | exit 0 |
| `npm run lint` | **PASS** | 0 errors; 14 existing warnings outside these backend changes |
| `npm test` | **PASS** | 41 files, 241 tests |
| `npm run build` | **PASS** | production build compiled; 107 static pages generated |
| `npm run db:reset` | **PASS** | local disposable database; all 10 migrations and local seed applied |
| `PHASE11_ALLOW_WRITES=1 npm run verify:local` | **PASS** | 7/7 real Auth, Postgres, CRUD, and RLS checks |
| `PROJECT_API_TEST_URL=http://127.0.0.1:3001 npm run verify:projects:local` | **PASS** | 11/11 project API, membership, privacy, and cleanup checks |
| `supabase db lint --schema public --fail-on error` | **PASS** | no public schema errors |
| `TARGET_URL=http://127.0.0.1:3001 npm run test:smoke` | **PASS** | 25 passed, 0 blocked, 0 failed |
| `git diff --check` | **PASS** | no whitespace errors |

## 2. Hosted verification status

| Item | Status |
| --- | --- |
| Separate hosted Supabase staging project | **BLOCKED** — no confirmed isolated project |
| Dedicated AWS Amplify staging app and verified hostname | **BLOCKED** — no app or domain configured |
| Hosted Auth lifecycle, persistent CRUD, and two-user RLS | **BLOCKED** — no staging credentials or public staging origin |
| Stripe test mode and shared Upstash rate limits | **BLOCKED** — no isolated provider credentials |
| Production schema equivalence | **NOT VERIFIED** — no schema comparison performed |
| Production database writes or deployment | **NONE** |

## 3. Safety and follow-up

- `.env.local` contains local-only Supabase keys and is gitignored. It must not
  be used for staging or production.
- No cloud project, API key, deploy, or production migration was created here.
  Hosted credentials must be issued by the account owners and stored in the
  provider secret managers.
- Store hosted credentials only in provider secret managers, and rotate them
  promptly if exposure is suspected. No hosted secret values are included here.
- The production schema remains untouched. Use
  `docs/supabase-production-setup.md` and `docs/aws-amplify-deployment.md` for
  isolated staging and eventual production rollout.
