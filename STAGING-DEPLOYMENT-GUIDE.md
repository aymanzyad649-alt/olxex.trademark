# OLXEX — Controlled Staging Deployment Guide

This procedure targets **a new, isolated OLXEX Staging environment only**. It is not approval to provision resources or deploy. Do not use Production secrets, data, volumes, backup buckets, or the CHRONICLES OF YOU application.

## 1. Freeze and review the revision

1. Inspect `git status --short --branch`; the current `olxex/staging-launch` worktree is dirty.
2. Review the intended security and launch changes, including untracked reports, backup code, and tests. Do not discard existing changes.
3. Run validation under the supported Node `>=22.13.0 <23` runtime. The current local machine has only Node 24 available, so its successful build and tests do not satisfy this gate.
4. Once the operator approves, create and review an exact clean revision. Do not deploy directly from a mutable dirty workspace.

## 2. Provision isolated resources

After explicit approval to create Staging resources:

1. Create a dedicated Railway Staging project/environment and a separate OLXEX service. Confirm the service URL and project identity say Staging before adding any values.
2. Attach a new persistent volume mounted at `/data`. Set `DATABASE_URL=file:/data/olxex-staging.sqlite` and `UPLOADS_DIR=/data/uploads`. Do not attach or copy a Production volume or database.
3. Add a new Staging-only `AUTH_SECRET` and `NEXT_PUBLIC_SITE_URL=https://<olxex-staging-host>`.
4. Create a separate Staging Upstash database. Set its REST URL and token on the Staging app only.
5. Determine the actual trusted proxy chain in this Staging environment before setting `TRUSTED_PROXY_HOPS`. It must be a positive integer. Do not guess or rely on a client-supplied forwarding header as proof of the platform chain. With invalid/missing production rate-limit settings, protected rate-limited operations fail closed with HTTP 503.
6. If backup validation is required, create a separate private, encrypted AWS S3 Staging bucket in `eu-central-1` and a dedicated prefix with limited Staging identities; retain all signing keys required by its backups. Create a separate Staging Cron service. Do not reuse existing Production identities or buckets.

Refer to [STAGING-ENV-TEMPLATE.md](STAGING-ENV-TEMPLATE.md). Resource creation, paid services, and deployment are outside the completed local work and require approval.

## 3. Build and deploy the reviewed revision

1. Confirm the frozen revision is the one approved for Staging and contains no accidental `.env*`, database, credential, or backup files.
2. Configure Railway to use Node `>=22.13.0 <23`. `railway.toml` specifies:
   - Build: `npx prisma generate && npm run build`
   - Start: `prisma migrate deploy`, `prisma/seed-if-empty.mjs`, then `npm run start`
   - Health check: `/`
3. Deploy only after explicit approval. Watch the Staging service logs for build, migration, initialization, and startup failures. The migration is applied by the configured start command; do not substitute `prisma migrate dev`, reset, or seed demo data.
4. Confirm the root page responds and visibly identifies itself as OLXEX on the Staging host. `/` is the configured health check; no separate health endpoint was verified. Stop if the URL or page identity is unexpected.
5. Confirm the initial migration and schema status in Staging. Production-mode initialization seeds categories only; create disposable test users and listings through the normal application flow instead of inserting demo accounts.

## 4. Validate Staging with synthetic data

1. Create two disposable synthetic user accounts and synthetic listings with synthetic images. Do not import Production or real-user data.
2. From a separate test runner, set `APP_BASE_URL` to the verified Staging host and run:

   ```powershell
   $env:APP_BASE_URL = 'https://<olxex-staging-host>'
   npm.cmd test
   ```

   Confirm the target again before running. The tests are not a safe Production test suite.
3. Exercise login/session behavior, ad creation/edit/delete, ownership denial using the second account, upload persistence, favorites, dashboard data isolation, filtering, and direct listing URLs.
4. Verify rate limiting against Staging Upstash. Exercise the configured limit using synthetic requests, confirm expected limiting responses, and verify service behavior with deliberately invalid Staging-only configuration only if it can be done without disrupting other testers. Do not test against a shared or Production Upstash database.
5. If backup acceptance is in scope, configure the separate Cron schedule (`0 2 * * *`, UTC) to run `npm run backup:trigger`; verify a Staging-only archive **and its manifest** exist. Then restore to a new isolated Staging target using the procedure below. A successful local test does not verify provider encryption, access policy, lifecycle, scheduling, or alerts.

## 5. Staging-only restore validation

The restore utility explicitly refuses `NODE_ENV=production`, extracts to a unique temporary directory, validates the manifest/signature and file hashes when signed, runs SQLite integrity checks, and refuses to overwrite an existing destination.

1. Use a separate operator environment, not the running app container, with only Staging read-only object-storage credentials and the retained Staging integrity keyring.
2. Set `NODE_ENV` to a non-production value and `RESTORE_DIR` to a new path outside the checked-out project. Select a Staging object key:

   ```powershell
   $env:NODE_ENV = 'development'
   $env:RESTORE_DIR = 'C:\olxex-staging-restore-<unique-id>'
   npm.cmd run db:restore -- 's3://<staging-bucket>/olxex/daily/<backup>.tar.gz'
   ```

   The command requires the Staging bucket/region, read-only S3 credentials, and integrity keyring shown in the environment template. `RESTORE_DIR` must not already exist. Never pass a Production URI or credentials.
3. Confirm the command reports an authenticated restore and inspect the resulting SQLite database and uploads. Do not treat an explicitly allowed unsigned legacy restore as authenticated.
4. For app-level validation, create a **new** isolated Staging service/volume and place the verified database and uploads there while the service is stopped. Set that new service's `DATABASE_URL` and `UPLOADS_DIR` to the restored files, start it, and verify identity and synthetic records. Do not replace an existing or Production volume.

## Stop conditions

Stop and preserve evidence if the application identity is wrong, a migration or startup step fails, rate-limited production-mode routes return 503 due to missing configuration, ownership tests fail, a backup manifest is absent, restore integrity fails, or the restored app shows an unexpected database. Do not retry against Production or overwrite a volume to force a pass.
