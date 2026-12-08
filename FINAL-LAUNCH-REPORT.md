# OLXEX — Major Staging Launch Report

## Outcome

**Local launch preparation is complete, but Staging deployment is not ready to start.** No Production environment or data was accessed, no cloud resources or credentials were used, and no commit, push, or deployment was made.

The current branch is `olxex/staging-launch`; the worktree remains dirty and includes prior security work plus the current launch changes. Do not deploy the mutable worktree. Freeze and review an exact revision, then obtain explicit deployment approval.

## Final pre-staging verification update — 2026-12-06

### Node.js 22 compatibility

- Installed runtime: **Node `v24.22.1`**, npm **`11.19.1`** (`npm.cmd`).
- Only `C:\Program Files\nodejs\node.exe` was found. No `nvm`, `nvs`, `fnm`, `Volta`, or `asdf` command/version manager was available; no Node 22 installation was found.
- No system tooling was installed or changed. Following the requested stop condition, this run did **not** run `npm ci`/install, TypeScript, ESLint, production build, full tests, or migrations on Node 24 as a substitute for Node 22.
- A static manifest/lockfile comparison found lockfile version 3 and **zero direct dependency declaration mismatches**. This does not replace `npm ci`; lockfile installation validation remains outstanding.
- Earlier local checks recorded above ran on Node 24 and are historical evidence only. They do not establish compatibility with the declared `>=22.13.0 <23` runtime.

Safest setup for the next verification: download the official Node.js **Windows x64 ZIP archive** for a Node 22 release satisfying `>=22.13.0 <23` from `nodejs.org`, verify its SHA-256 against that release's official `SHASUMS256.txt`, and extract it under a user-local folder such as `%LOCALAPPDATA%\Tools\node-v22-win-x64`. Do not run an MSI or modify the system PATH. In a new PowerShell window, prepend that folder to the current process only:

```powershell
$nodeDir = Join-Path $env:LOCALAPPDATA 'Tools\node-v22-win-x64'
$env:PATH = "$nodeDir;$env:PATH"
node --version
npm.cmd --version
```

Once the version is confirmed, validate in a fresh temporary copy of the project (excluding `.env*`, local databases, `.git`, `.next`, and `.tsupgrader`) so `npm ci` cannot replace the existing `node_modules` or touch user data. Run `npm.cmd ci`, `npx.cmd --no-install tsc --noEmit`, `npm.cmd run lint`, `npm.cmd run build`, `npm.cmd test` with a verified isolated `APP_BASE_URL`, and `prisma migrate deploy/status` against a newly created temporary SQLite file. Do not run the suite against an implicit localhost or a shared service.

### Git preservation review

- Branch: `olxex/staging-launch`.
- `git status --porcelain=v2 --untracked-files=all`: **16 modified tracked files, 26 untracked files, 0 deleted files, 0 staged files**.
- `git diff --check`: passed. No changes were reset, cleaned, stashed, discarded, overwritten, committed, merged, or pushed.
- The expected security implementation and tests are present, including rate limiting, callback URL validation, demo-account policy, backup integrity/restore, internal backup authorization, and regression tests. All four launch deliverables are present.
- `.env` is ignored by `.gitignore` and no environment files are tracked. A high-confidence scan of 39 changed/untracked source and documentation files (excluding `.env`, the lockfile, and generated runtime-validation output) found no private-key, AWS access-key, GitHub token, Stripe live-key, or Slack-token patterns. This pattern scan is not a substitute for a dedicated secret scanner.
- `.tsupgrader/runtime-validation/eval-plan.json` and `standalone-result.json` are untracked generated artifacts; exclude them from a source commit unless intentionally requested. The `package-lock.json` has a large diff; its top-level declarations match `package.json`, but the Node 22 `npm ci` verification has not been run.

**Commit preparation assessment:** safe to preserve and prepare using selective staging; not ready for an indiscriminate bulk commit. Review the lockfile change and exclude generated `.tsupgrader` artifacts. No source changes were made during this verification update.

### Unauthorized ad edit behavior

- `src/app/ads/[id]/edit/page.tsx` calls `auth()` on the server, redirects unauthenticated visitors to login, and calls `notFound()` when the ad is missing or its `userId` differs from the session user. The edit form is rendered only after that ownership check.
- `src/app/api/ads/[id]/route.ts` independently authenticates `PATCH` and `DELETE`, returns `403` for a different owner, and scopes the PATCH write to both the ad ID and session user ID. Hiding the page is not the API authorization boundary.
- The previous isolated synthetic two-account HTTP run observed a non-owner edit-page response of **HTTP 200 with no edit form**, a non-owner `PATCH` **403**, and a non-owner `DELETE` **403**. These were observed on Node 24, not the supported Node 22 runtime.
- The page uses Next.js `notFound()` after asynchronous server-side checks. The installed Next.js 16.5.0 documentation at `node_modules/next/dist/docs/app/api-reference/functions/not-found.md` explicitly states that a not-found result after streaming starts retains HTTP 200 and adds `noindex`; its streaming guide documents that a 404 requires `notFound()` before the streaming boundary. The observed status is therefore consistent with intentional App Router behavior, not evidence that the edit form or mutation was authorized. The response contained no edit form, while the API independently denied mutation. A `403` redirect is not required for this user-facing page; the intended behavior is an inaccessible/not-found page, with server-side API ownership checks enforced.
- No focused edit-page test exists in the current Vitest files. No test or source change was added: the observed 200/no-form behavior is consistent with streaming not-found behavior, and there is no confirmed authorization defect to fix. Recheck the page response on Node 22/Staging; assert that the form is absent and retain the API `403` ownership assertion rather than requiring a transport-level 404 from a streamed page.

## Completed locally

- Preserved the existing local security fixes and prepared the `olxex/staging-launch` branch without committing or pushing.
- Made the marketplace HTTP tests require an explicit `APP_BASE_URL`, verify the OLXEX identity, reject the known Production origin, and refuse cross-origin redirects.
- Added owner-checked ad editing: the owner can edit title, description, price, city, and category; existing images remain unchanged. The edit API checks ownership server-side.
- Prepared this report, a Staging environment template, a deployment guide, and a rollback guide.

## Local verification

All work was tested using an isolated temporary project copy, a new synthetic SQLite database, synthetic authentication material, synthetic accounts and ads, and temporary uploads. The copy excluded `.env*`, local database files, `.git`, `.next`, and the repository's existing database. Temporary test data and files were removed after each run.

| Check | Result | Evidence / boundary |
|---|---|---|
| Production build | **PASS** | `npm run build` compiled and generated the application routes in the isolated copy. The build's TypeScript step passed. |
| TypeScript | **PASS** | `tsc --noEmit` passed after the launch changes, as recorded during the implementation work. |
| ESLint | **PASS** | ESLint passed after the launch changes, as recorded during the implementation work. |
| Prisma migration | **PASS — local only** | `prisma migrate deploy` applied `20261205200356_init` to a new temporary SQLite database; `prisma migrate status` reported the schema up to date. |
| Regression suite | **PASS — local only** | `npm test`: 3 files, 37 tests passed while `APP_BASE_URL` targeted the isolated OLXEX server. |
| Registration and sessions | **PASS — synthetic accounts** | Two accounts registered; credential login and session identity were checked. |
| Ads, images, edit, favorites, dashboard, delete | **PASS — synthetic data** | 19 HTTP assertions passed, including owner edit, non-owner PATCH/DELETE denial, image persistence through edit, favorites, dashboard scoping, and image cleanup after owner deletion. |
| Backup/restore | **PASS — local regression only** | The Phase 4.2 report records 18 isolated backup recovery tests passing. No S3-compatible service was contacted here. |
| Application identity | **PASS — local only** | Tests reached the temporary server and verified OLXEX branding. The previous failure against the default `localhost:3000` target is prevented by requiring an explicit test URL. |

**Runtime caveat:** the available local runtime was Node `v24.22.1`, while `package.json` declares Node `>=22.13.0 <23`. The build and tests therefore passed on an unsupported runtime. No Node 22 runtime was available to verify the declared target; a Node 22.13+ and `<23` build/test run is a blocker before accepting the revision for Staging.

The non-owner edit-page request did not render the edit form, while the API returned `403` for an unauthorized edit. In the local streaming response, the hidden/not-found page returned HTTP `200`; this did not expose the form or permit a mutation, but the response status should be checked again against the pinned Staging runtime.

## Critical remaining blockers

1. **Runtime validation:** rerun build, TypeScript, lint, migration, and regression checks on the supported Node 22 runtime.
2. **Revision control:** review and freeze the intended security and launch changes as an exact, clean revision. The current worktree is dirty; it was not committed or pushed.
3. **Isolated Staging target:** provision and verify a dedicated Staging service, persistent volume, database path, and Staging-only credentials. This requires the operator's approval and access; none was done.
4. **Rate-limit configuration:** use Staging-only Upstash credentials and determine `TRUSTED_PROXY_HOPS` from the actual Staging proxy behavior. No live Upstash or proxy test was run.
5. **Cloud backup acceptance (if required for launch):** configure a separate Staging bucket, least-privilege keys, retained integrity keys, and a Staging Cron job; then verify an actual backup and restore. Provider-side encryption, lifecycle, IAM, and scheduled execution remain unverified.

## Requires Staging credentials or operator access

- Railway Staging service, dedicated persistent volume, service URL, and deployment logs.
- Fresh Staging-only `AUTH_SECRET`, Upstash REST credentials, and measured proxy hop configuration.
- If backup validation is in scope: a separate S3-compatible Staging bucket/prefix, write and read-only credentials, integrity-key retention, Cron configuration, and a controlled restore target.
- Synthetic Staging users, listings, and images; production-mode startup seeds categories only and must not be used to seed demo users or ads.

See [STAGING-ENV-TEMPLATE.md](STAGING-ENV-TEMPLATE.md), [STAGING-DEPLOYMENT-GUIDE.md](STAGING-DEPLOYMENT-GUIDE.md), and [STAGING-ROLLBACK-GUIDE.md](STAGING-ROLLBACK-GUIDE.md).

## Final pre-staging decision

**BLOCKED — Node 22 is not installed, so the required install/lockfile, TypeScript, ESLint, build, full-test, and migration checks have not been verified on the declared runtime.** The current worktree is also dirty and must be reviewed/frozen before deployment. Provisioning a dedicated Staging service, persistent storage, Staging-only credentials, and (if required) Upstash/S3/Cron validation remains an operator-approved next phase.

## Railway Staging setup review — 2026-12-06

A read-only `railway status --project olxex-staging-audit --environment staging --json` using Railway CLI 5.77.2 confirmed the project and `staging` environment exist and are accessible. The environment currently has **no services/service instances, volumes, or Railway buckets**. The project is not linked in this local checkout. No environment-variable values were queried. Therefore no remote app-service settings or integrations are currently configured or verified.

The local `railway.toml` is prepared with:

- Build: `npx prisma generate && npm run build`
- Start: production `prisma migrate deploy`, production `prisma/seed-if-empty.mjs`, then `npm run start`
- Health check: `/`
- Database: SQLite; when a Staging volume is approved and mounted at `/data`, set `DATABASE_URL=file:/data/olxex-staging.sqlite` and `UPLOADS_DIR=/data/uploads`.
- `NEXT_PUBLIC_SITE_URL`: the Staging HTTPS host. `APP_BASE_URL` is **test-runner only**, not an application-service variable; set it to the verified Staging host for marketplace tests.
- Migration: Railway's start command applies checked-in migrations via `prisma migrate deploy`; do not use `migrate dev` or reset a database.

The application settings above are local preparation only. A dedicated service, volume, URL, database file, and environment variables still need to be created/configured with approval.

### Latest setup attempt — read-only boundary

- The project usage query reported `$0.00` for `olxex-staging-audit` in the current period. The workspace usage limit had no hard limit configured; the account's plan/billing details were not changed or relied upon.
- Railway's official volume documentation lists storage at **$0.15/GB-month**, billed for used storage, and notes that a new volume uses some storage for filesystem metadata. A persistent volume therefore cannot be guaranteed to have zero charge. Because the request forbids creating charge-incurring resources and explicitly says to stop before resource creation or remote configuration, **no Railway service or volume was created**.
- The Git origin is `aymanzyad649-alt/olxex.trademark`; a read-only `git ls-remote` found no `olxex/staging-launch` branch on origin. GitHub CLI repository inspection was unavailable because `gh` is not authenticated. Connecting this local uncommitted branch requires an approved commit/push first; no source was pushed.
- No billing plan was activated, no service variables were set, no AWS or Upstash account was queried, and no deployment was started.

### Integrations not provisioned or verified

- **Upstash:** create/use a separate Staging Redis database, then configure `UPSTASH_REDIS_REST_URL`, `UPSTASH_REDIS_REST_TOKEN`, `AUTH_SECRET`, and `TRUSTED_PROXY_HOPS`. No Upstash credentials or live rate-limit request were available; the Upstash account/resource state was not queried.
- **AWS S3:** the Staging template and deployment guide now specify `eu-central-1`. Required app variables are `BACKUP_S3_BUCKET`, `BACKUP_S3_REGION=eu-central-1`, `BACKUP_S3_ACCESS_KEY_ID`, `BACKUP_S3_SECRET_ACCESS_KEY`, `BACKUP_INTEGRITY_KEYS`, `BACKUP_INTEGRITY_ACTIVE_KEY_ID`, and `BACKUP_JOB_TOKEN`; `BACKUP_S3_ENDPOINT` is optional for AWS S3. No S3 bucket or credentials were configured or tested in this work; the AWS account state was not queried.
- **Backup Cron:** a separate Staging Cron service should run `npm run backup:trigger` on `0 2 * * *` UTC with `BACKUP_URL=https://<staging-host>/api/internal/backup` and the same Staging-only `BACKUP_JOB_TOKEN` as the app. No Cron service or scheduled run exists yet.

### Environment variables still required

No application service exists yet, so none of its variables can be considered set or verified. At minimum the app needs `DATABASE_URL`, `UPLOADS_DIR`, `AUTH_SECRET`, and `NEXT_PUBLIC_SITE_URL`; production-mode rate limiting additionally needs `UPSTASH_REDIS_REST_URL`, `UPSTASH_REDIS_REST_TOKEN`, and a measured `TRUSTED_PROXY_HOPS`. If backup is approved, it additionally needs the S3 and integrity variables above. `APP_BASE_URL` belongs only to the test runner.

### Exact proposed commit contents — not staged

The current inventory is 16 modified tracked files, 26 untracked files, 0 deletions, and 0 staged changes. The intended source/config/test set is:

1. **Modified tracked files (16):** `README.md`, `package-lock.json`, `package.json`, `prisma/seed.mjs`, `prisma/update-demo-listings.mjs`, `railway.toml`, `src/app/api/ads/[id]/route.ts`, `src/app/api/ads/route.ts`, `src/app/api/auth/[...nextauth]/route.ts`, `src/app/api/favorites/route.ts`, `src/app/api/register/route.ts`, `src/app/dashboard/page.tsx`, `src/app/login/LoginForm.tsx`, `src/app/login/page.tsx`, `src/app/register/RegisterForm.tsx`, `src/lib/auth.ts`.
2. **New application/security/test files (14):** `scripts/backup-integrity.mjs`, `scripts/restore-backup.mjs`, `scripts/trigger-backup.mjs`, `src/app/ads/[id]/edit/page.tsx`, `src/app/api/internal/backup/route.ts`, `src/components/EditAdForm.tsx`, `src/lib/backup-auth.ts`, `src/lib/backup.ts`, `src/lib/demo-account-policy.ts`, `src/lib/rate-limit.ts`, `src/lib/safe-callback-url.ts`, `tests/backup.test.ts`, `tests/marketplace.test.ts`, `tests/security-fixes.test.ts`.
3. **Documentation files (10):** `FINAL-LAUNCH-REPORT.md`, `FINAL-STAGING-READINESS.md`, `SECURITY-PHASE3-REPORT.md`, `SECURITY-PHASE4-REPORT.md`, `SECURITY-PHASE4.1-REPORT.md`, `SECURITY-PHASE4.2-REPORT.md`, `SECURITY-STAGING-REPORT.md`, `STAGING-DEPLOYMENT-GUIDE.md`, `STAGING-ENV-TEMPLATE.md`, `STAGING-ROLLBACK-GUIDE.md`.

Exclude the generated `.tsupgrader/runtime-validation/eval-plan.json` and `.tsupgrader/runtime-validation/standalone-result.json`; do not stage `.env` or any local database, cache, or build output. The `.env` ignore rule is active and no environment file is tracked. A pattern scan of all 40 intended paths found no high-confidence credential patterns; this is not a substitute for the required Node 22 install/test run. Keep `package-lock.json` in the proposed commit because it records the added dependencies, but run `npm ci` on Node 22 before approval.

## Explicit approval boundary

No cloud resource was created, no credentials were requested or exposed, and no deployment was attempted. Commit, push, provisioning, deployment, scheduled backup, and restore into a Staging service remain separate operator-approved actions.
