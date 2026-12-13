# Supabase database setup for real users

Commun uses Supabase for Auth, Postgres, Row Level Security, Realtime, and
Storage. AWS Amplify hosts the Next.js app and its API route handlers; it does
not replace or create the Supabase database.

This repository includes versioned database migrations in
`supabase/migrations/`. The original baseline was reconstructed from app code,
not captured from a production catalog. **Use a new isolated staging project
first. Do not push these migrations to an existing production database until
you have inspected and reconciled its current schema and migration history.**

## 1. Create an isolated staging project

In the Supabase dashboard:

1. Create a new project named `commun-staging` (or another clearly distinct
   name). Choose a region close to the Amplify app's primary audience and set a
   strong database password.
2. Record the staging project ref and project URL. Confirm they are not the
   production project's ref or URL. The previously linked ref
   `gmhhvrbyjidfhdxakkkm` is treated as production by this repository.
3. Keep production and staging projects separate. Do not copy real user data
   into a public test project unless you have a documented, approved
   anonymization process.
4. In **Authentication → Providers**, enable email sign-in and email
   confirmation. In **URL Configuration**, set the Site URL to the verified
   staging hostname and allow the exact callback and recovery URLs for that
   hostname. Do not add the production hostname to staging redirects.
5. Configure a real SMTP sender for staging. Test signup confirmation and
   password recovery using controlled inboxes. Enable Supabase Auth rate limits
   and CAPTCHA if available for the project's plan.
6. Enable backups for any environment with data you need to retain. Before
   production release, confirm the recovery window and perform a restore drill
   into an isolated project.

## 2. Install and authenticate the Supabase CLI

The repository pins `supabase@3.4.0` in `package.json` and has a compatible
`supabase/config.jsonc`. From the repo root:

```bash
npm ci
npx supabase --version
npx supabase login
```

The login token is for the CLI; it is not the database password, publishable
key, or service-role key. Keep it in the CLI's secure local store.

## 3. Inspect the empty staging database before applying migrations

Set the project ref to the staging ref you recorded. Do not substitute the
production ref.

```bash
export COMMUN_STAGING_REF=<your-staging-project-ref>
npx supabase link --project-ref "$COMMUN_STAGING_REF"
npx supabase migration list --remote
npx supabase db push --dry-run --remote
```

Read the output before applying anything. Confirm the linked project ref in the
Supabase dashboard and local CLI link metadata, then compare the remote ledger
with the local migrations in filename order. A newly created empty project
should have no application schema or migration history yet; the dry run should
show the repository migrations, including
`20261213000000_production_write_guards.sql` and
`20261213120000_commun_projects.sql`. If the project ref is unexpected,
the remote history already has rows, or the plan differs from what you expect,
stop and reconcile first.

For an empty, confirmed staging project only, apply the migrations:

```bash
npx supabase db push --remote
```

Do not use `db reset`, `--include-seed`, or `--include-all` on a hosted
environment. `supabase/seed.sql` contains local development accounts and must
never be loaded into staging or production.

Supabase tracks applied migration timestamps in
`supabase_migrations.schema_migrations`; a dry run previews pending migrations,
and `db push` applies them in order. See the [Supabase database migration
guide](https://supabase.com/docs/guides/deployment/database-migrations) and
[CLI reference](https://supabase.com/docs/reference/cli/introduction).

## 4. Check schema and Row Level Security

After migration, confirm the schema exists and RLS is enabled for every
application table. The authoritative expected table list lives in
`scripts/phase11-staging-identity.mjs` (`REQUIRED_TABLES`). Review these items
in the Supabase dashboard:

- The migrations created `avatars` as public and `post-media` as private, with
  the expected path ownership policies.
- Authenticated users can read and write only rows they own where the feature
  allows it. Anonymous users can read published/public data only.
- Profile `role` and `status` cannot be set by a user. New profile inserts must
  use the ordinary `USER` role and start as `PENDING_VERIFICATION`.
- A follow target cannot delete another user's follow row.
- Comments cannot be moved to another post or changed to another author; users
  cannot set moderation fields or restore removed comments.
- Discussion and reply owners cannot set moderation, closed, pinned, or solution
  flags through direct database updates.
- A report created by a user starts `OPEN`; the user cannot assign or resolve
  it. Notifications are written by trusted server code.
- Billing and webhook tables deny writes to browser roles. Only the server
  service-role client and provider callbacks write those records.
- `public.is_active_user()` denies writes if the profile is not active or
  trusted `app_metadata.status` indicates suspension/deactivation.
- The Commun project migration bootstraps a profile for new Auth users and
  creates `community_projects` and `community_project_members`. Project owners
  manage membership; project visibility and membership are enforced by RLS.
- Public projects can be read without signing in. Private project details and
  team membership require an owner or member session. The project owner is
  added automatically when the project row is created.

The newest migration adds `NOT VALID` same-parent constraints for comments and
replies so it does not silently rewrite old rows. Before validating these
constraints on an existing dataset, inspect for legacy cross-parent rows:

```sql
select c.id, c.post_id, parent.post_id as parent_post_id
from public.comments c
join public.comments parent on parent.id = c.parent_id
where c.parent_id is not null and c.post_id <> parent.post_id;

select r.id, r.discussion_id, parent.discussion_id as parent_discussion_id
from public.replies r
join public.replies parent on parent.id = r.parent_id
where r.parent_id is not null and r.discussion_id <> parent.discussion_id;
```

Fix or remove any returned legacy rows by an approved data-cleanup plan, then
validate the constraints:

```sql
alter table public.comments validate constraint comments_parent_same_post_fk;
alter table public.replies validate constraint replies_parent_same_discussion_fk;
```

## 5. Configure real Auth users and the first administrator

1. Create two **staging-only** test users with unique passwords; verify each
   email and complete onboarding. The RLS verification harness requires active
   profiles.
2. Keep role data in Supabase `app_metadata`. Do not put `ADMIN` or
   `MODERATOR` in user-editable `user_metadata`. Supabase documents that users
   can edit their own `user_metadata`, while trusted server code must set
   `app_metadata`.
3. Bootstrap the first administrator from a trusted terminal after the schema
   is migrated. The script prompts for a verified user's UUID and exact email,
   checks both against Auth, requires a typed confirmation containing the
   project ref, then updates the profile and Auth `app_metadata` and records an
   audit row. Set these environment values in a secure local shell or secret
   manager; never commit them or paste them into chat:

   ```text
   NEXT_PUBLIC_APP_ENV=staging
   NEXT_PUBLIC_SUPABASE_URL=https://<staging-ref>.supabase.co
   SUPABASE_PROJECT_REF=<staging-ref>
   SUPABASE_SERVICE_ROLE_KEY=<staging secret/service-role key>
   ```

   Then run:

   ```bash
   npm run admin:bootstrap
   ```

   The service-role key is used only by this server-side script. After
   promotion, have the new admin sign out and back in so the session receives
   updated claims. Use the same procedure against production only after staging
   has passed and you have verified the production project ref twice.

## 6. Verify the staged backend before production

Set the staging-only values from the previous sections in your secure shell:

- `PHASE11_STAGING_CONFIRMED=yes`
- `PHASE11_STAGING_PROJECT_REF=<staging-ref>`
- `PHASE11_STAGING_HOSTING_PROVIDER=amplify`
- `PHASE11_STAGING_HOSTING_APP=<dedicated-name-containing-staging>`
- `NEXT_PUBLIC_APP_ENV=staging`
- `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`, and
  `SUPABASE_SERVICE_ROLE_KEY`
- `NEXT_PUBLIC_SITE_URL=<verified-staging-https-origin>`
- `PHASE11_STAGING_USER_A_EMAIL` / `PHASE11_STAGING_USER_A_PASSWORD`
- `PHASE11_STAGING_USER_B_EMAIL` / `PHASE11_STAGING_USER_B_PASSWORD`

First run the no-network identity gate:

```bash
npm run verify:staging:identity
```

Continue only when all checks pass and the ref, URL, hostname, and Amplify app
name are correct. Then explicitly allow the staging harness to create and clean
temporary rows:

```bash
PHASE11_STAGING_ALLOW_WRITES=1 npm run verify:staging
```

This harness checks schema presence, two-user Postgres access, and ownership
isolation. It is a staging write test; never point it at production.
Email delivery, browser redirects, payment-provider callbacks, and the public
Amplify hostname also need manual end-to-end checks in staging.

## 7. Production cutover

Only after staging passes:

1. Confirm the production Supabase project name and ref in the dashboard and
   compare them to the values in your secure environment store.
2. Take/confirm a recoverable backup and verify a restore path before schema
   changes. Export the current schema and inspect `migration list` read-only.
3. The baseline migration was reconstructed, not produced from a production
   catalog dump. If production already contains application tables or real user
   data, **do not run the whole history blindly**. Compare the production
   catalog and migration ledger with staging. Reconcile any drift and prepare a
   reviewed forward-only migration before writing.
4. For an empty production project that has been confirmed to match the tested
   clean staging path, run `supabase db push --dry-run --remote` again and
   verify its target. Only then apply the exact planned migrations with
   `supabase db push --remote`.
5. Configure Amplify production with production-only Supabase URL and
   publishable key. Store the service-role key, Redis token, billing secrets,
   and cron secret as Amplify secrets. Never reuse preview/staging credentials.
6. Configure the production Supabase Auth hostname/redirect allowlist, SMTP,
   Storage and Realtime. Provision the first admin with `npm run admin:bootstrap`
   only after checking the production project ref in the terminal output.
7. Keep production writes behind a release window, verify signup, profile,
   publishing, comments, follows, notifications and RLS, then monitor logs and
   error rates before opening traffic.

There is no migration rollback script. For a failed schema release, stop the
application rollout and use a reviewed forward fix or restore the verified
backup into an isolated recovery project. Do not reset the production database
or edit migration history to make a failed push appear successful.
