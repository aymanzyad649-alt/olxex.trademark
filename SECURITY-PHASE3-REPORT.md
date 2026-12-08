# OLXEX Phase 3 — Cloud Security & Launch Readiness

**Review date:** 2026-12-06  
**Decision:** **NOT READY FOR PRODUCTION REVIEW**  
**Scope:** Source review, creation of an isolated empty Railway Staging project/environment, and a local fail-closed rate-limit change after explicit user approval. No production service, database, secrets, or data were accessed or changed. No application deployment was made.

## Executive summary

Phase 2 evidence was reused; its 17/17 runtime checks, 27 API checks, and local S3-mock backup/restore and outage results were not repeated.

Phase 3 could not perform live cloud validation. Initial read-only Railway discovery found one project named `olxex` with only a `production` environment; no environment variables, secrets, deployments, or production data were inspected. After the user explicitly approved creating a separate project and accepted possible costs, an empty Railway project `olxex-staging-audit` (`13c9b738-c3fa-41df-a949-c245a570fd9b`) and empty `staging` environment (`b9d13e56-be7e-4fad-93aa-260965b0bc61`) were created in the same workspace. Railway reports zero services in the new project. No production variables were copied, no service was added, and no code was deployed. The new project also has Railway's default empty `production` environment; it was not configured or used.

The user selected AWS S3 and `eu-central-1`; Upstash was also assigned `eu-central-1`. No bucket or Upstash database was identified or created. The local process and `.env` lack the required cloud values, and the AWS CLI is unavailable. AWS and Upstash sign-in pages opened in the paired browser, but no credentials were entered. The browser was reconnected after detaching, but the sign-in handoff timed out; follow-up snapshots, including after the user reported signing in, still showed both login forms. No credentials or MFA codes were entered by the agent, and no Staging provider secrets were entered into Railway.

The application currently has no administrative role or administrative operation. Therefore, a normal-user-versus-admin authorization test cannot be performed against this codebase. This is not evidence that an admin system is secure.

The conditional `X-Forwarded-For` risk was mitigated locally after the user chose to fix the highest-severity issue. IP-based limits now require `TRUSTED_PROXY_HOPS`; missing/invalid configuration or a malformed chain yields no IP identity, which returns 503 in production. Focused security tests passed (13/13), lint passed, and `tsc --noEmit` passed. This change is not deployed; the correct proxy-hop count remains unverified for Railway.

## Phase 3 checks and evidence

| Area | Result | Evidence |
|---|---|---|
| Admin pages and Server Actions | No admin page or Server Action found. The App Router page inventory contains account, ads, favorites, login, and registration pages; no admin page. Source search found no `use server` action files. | `src/app` page inventory; source search for server actions/admin handlers. |
| API route inventory | Seven route handlers found: auth, register, ads, ad delete, favorites, uploads, and internal backup. No admin API route found. | `src/app/api/**/route.ts`; Phase 2 also confirmed `/api/admin` and `/api/admin/users` return 404. |
| Effective authorization | The `User` model has no role/admin field (`prisma/schema.prisma:14` onward). `src/proxy.ts` gates dashboard/new-ad/favorites pages on sign-in only. The dashboard reads ads and favorites filtered by `session.user.id` (`src/app/dashboard/page.tsx:34,38`). The backup route uses a bearer job token (`src/app/api/internal/backup/route.ts:8,12`). | Static source review. No admin operation exists to test. |
| Ordinary-user admin denial | **Not executed / not applicable to existing code:** there is no admin operation, role, or admin UI/API to invoke. | No admin route/page/action and no role in the schema. |
| Admin account authorization | **Not executed:** an admin account cannot be represented by the current schema. Creating two test accounts would not test admin authorization. | `prisma/schema.prisma`; no role field. |
| Live Upstash rate limiting | **Not executed:** no `UPSTASH_REDIS_REST_URL` or `UPSTASH_REDIS_REST_TOKEN` was present in the process environment or `.env`; no Upstash database was created. | Safe presence-only environment check; no values were read or printed. Phase 2's local bypass/unit evidence was not repeated. |
| S3-compatible staging setup | **Not executed:** AWS S3 in `eu-central-1` was selected, but no bucket or `BACKUP_S3_*` credentials were created/configured. | Presence-only checks found no `BACKUP_S3_*` variables in process environment or `.env`; AWS CLI unavailable; browser remained on sign-in after reconnection. |
| Real-provider backup/restore | **Not executed:** no real provider credentials or bucket target. | Phase 2 local mock is the only completed backup/restore evidence; it is not cloud-provider evidence. |
| Encryption, access policy, retention | **Unverified:** no bucket policy or provider console/API evidence was available. `src/lib/backup.ts:129-136` sets upload metadata but does not request server-side encryption explicitly. README instructs operators to enable encryption/private access and configure 30-day lifecycle (`README.md:113`); this documents intent, not actual bucket configuration. | Static source/docs only; no provider-side proof. |
| Least privilege | **Unverified:** code accepts separate writer and restore-reader credentials (`src/lib/backup.ts:112-116`; `scripts/restore-backup.mjs:19-23`), but actual IAM/bucket policy and prefix restrictions were unavailable. | No cloud policy inspection. |
| Railway Cron | **Not executed:** the new Staging environment has no services. `railway.toml` contains build/deploy settings, not a Cron schedule. README documents a separate Cron service at `0 2 * * *` (`README.md:108-110`), but no hosted schedule or successful scheduled run was verified. | New project/environment IDs are recorded above; zero services were present and no service was deployed. |
| Scheduled/storage failure, logs and alerts | **Not executed in Railway:** no Cron run or hosted logs/alert settings were available. Phase 2's local mock outage test remains valid evidence only for that local path; it is not repeated here. | Phase 2 report records HTTP 503, `ECONNREFUSED`, unchanged staging hashes, and SQLite integrity `ok`. |
| SHA-256 after real restore | **Not executed:** no real-provider archive to restore. Phase 2 manually compared hashes after a local-mock restore; that evidence is not a real-provider check. | `scripts/restore-backup.mjs` verifies archive contents and SQLite readability but does not compare a stored application-level SHA-256 manifest. |
| Secrets in Git | **No high-signal matches found in the scanned worktree.** `.env` is ignored by `.gitignore:34` and is not tracked. Targeted cloud-variable names were absent from `.env` and the process environment. A high-signal pattern scan found no AWS access-key, private-key, GitHub-token, or Stripe-live-key formats in scanned workspace files. | Heuristic scan only; not a guarantee against every secret format or Git history. |
| Secrets in cloud logs | **Unverified:** no Railway job/application logs were accessed. Source does not intentionally print configured secret variables, but failure paths log SDK/error objects; actual provider log contents were unavailable for inspection. | No live service or logs inspected. |

## Confirmed vulnerabilities

| # | Severity | File | Lines | Vulnerability | Confidence |
|---|----------|------|-------|---------------|------------|

No exploitable vulnerability was confirmed by the Phase 3 checks completed. The cloud controls listed as unverified must not be considered passed.

## Conditional risk and local mitigation

- **Potential rate-limit identity spoofing — Medium, not confirmed in Railway:** the original code trusted the first `X-Forwarded-For` value. A local mitigation now uses the address immediately before an explicitly configured number of trusted proxy hops and returns no identity for missing/invalid hop configuration or an unusable chain (`src/lib/rate-limit.ts:18-33`). In production, the existing rate-limit guard then fails closed with HTTP 503. Tests cover a spoofed leftmost value, invalid/short chains, and missing trusted-hop configuration. `TRUSTED_PROXY_HOPS` is not configured in Railway Staging because no app service exists; verify the real proxy chain and set the correct count before any deployment. The change remains local and does not prove a production exploit occurred.

## Required work before a production review

1. Add an OLXEX app service to the new Staging project only after an explicit authorization for a **Staging-only deployment**. The current request prohibits deploying any changes, so no live app or Cron run can be performed under that constraint.
2. Complete AWS/Upstash sign-in in the paired browser (the pages remained at login), or configure the resources yourself and store staging-only credentials in the new project's secret store. Never reuse production secrets.
3. Configure Upstash in `eu-central-1` and run a real threshold test recording allowed requests, 429 responses, reset headers, and backend-failure behavior.
4. Create an AWS S3 Staging bucket in `eu-central-1`; apply a private policy, separate writer and restore-reader credentials scoped to `olxex/daily/`, server-side encryption, and a 30-day lifecycle rule; capture provider-side evidence.
5. Configure a Railway Cron service targeting only the Staging backup endpoint with HTTPS and a Staging-only job token. Verify a scheduled run, a failed run, storage outage handling, logs, and alerts.
6. Restore a real-provider backup into an empty isolated staging directory. Record SHA-256 for the downloaded archive, database, and each image before/after restore, plus SQLite integrity results and restored record counts.
7. Inspect staging application and Cron logs for secret leakage after success and induced failure.
8. Decide whether OLXEX requires administrative functions. If yes, add an explicit role/authorization design before claiming admin access is tested; if no, record that admin capabilities are out of scope.

Until these controls have real Staging evidence, the release decision remains **NOT READY FOR PRODUCTION REVIEW**.
