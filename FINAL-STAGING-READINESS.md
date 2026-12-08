# OLXEX — Final Pre-Launch Staging Handoff

## Status

**Local validation passed; controlled Staging validation is not yet ready to start.** No source code was changed for this handoff. No Production environment, data, or secrets were accessed. No Railway resources were created or modified, and nothing was deployed.

## Verification completed

| Check | Result | Evidence |
|---|---|---|
| Production build | **PASS** | `npm.cmd run build` in an isolated project copy without `.env` files or repository databases, using a temporary SQLite database and synthetic auth secret. Next.js 16.5.0 compiled and generated all routes. |
| TypeScript | **PASS** | `npx.cmd tsc --noEmit` — exit code 0. |
| ESLint | **PASS** | `npm.cmd run lint` — exit code 0. |
| Database migration | **PASS, local only** | `prisma migrate deploy` applied `20261205200356_init` to a new temporary SQLite database; `prisma migrate status` reported the schema up to date. |
| Regression suite | **PASS with explicit target** | `npm.cmd test` — 3 files, 37 tests passed when `APP_BASE_URL` pointed to a temporary OLXEX server backed by synthetic seeded data. |

The first default regression run had 4 marketplace failures because its default target, `http://localhost:3000`, returned a **CHRONICLES OF YOU** page instead of OLXEX. No test or source changes were made to hide this. Always set `APP_BASE_URL` explicitly; the controlled rerun against isolated OLXEX passed.

The repository `.env` file was present but not read. The build and migration checks used a separate copy that excluded `.env*` and local `*.db` files. The working tree already contains tracked modifications and untracked security artifacts; it remains **dirty** and must not be deployed as an unreviewed mutable workspace.

## Critical blockers before Staging validation

1. **No isolated Staging target is established or verified.** A separate OLXEX Staging service, persistent database/uploads volume, and Staging-only service credentials still need to be provisioned. Do not reuse Production or CHRONICLES OF YOU resources.
2. **Rate-limit operation depends on Staging configuration.** Configure Staging-only Upstash credentials and determine `TRUSTED_PROXY_HOPS` from the actual Staging proxy chain. Do not guess the hop count; affected production-mode requests fail closed with HTTP 503 until the required configuration is valid.
3. **The deployment revision is not frozen.** The current worktree has pre-existing local changes. Before any deployment, review and freeze the exact intended commit containing the approved security fixes; deployment still requires explicit approval.
4. **The marketplace test target and fixtures must be isolated.** Set `APP_BASE_URL` to the Staging OLXEX URL. Railway's production-mode `seed-if-empty` seeds categories only, so create the required synthetic Staging listings/accounts before running `tests/marketplace.test.ts`; never use real user data.
5. **Backup validation requires separate Staging storage.** If backup/restore is part of the acceptance gate, provision a Staging-only S3-compatible bucket/prefix, least-privilege credentials, retained integrity keys, and a Staging Cron configuration. None was configured or tested against a cloud provider here.

## Staging environment variables

Configure these only on the dedicated Staging service; values must be newly generated or Staging-specific, never copied from Production:

| Purpose | Variables | Requirement |
|---|---|---|
| Database | `DATABASE_URL` | Required. Point to a SQLite file on the dedicated Staging persistent volume, e.g. `file:/data/olxex-staging.sqlite`. |
| Authentication | `AUTH_SECRET` | Required for Staging; generate a unique random secret. `NEXTAUTH_SECRET` is a compatibility fallback, not the preferred setting. |
| Persistent images | `RAILWAY_VOLUME_MOUNT_PATH` or `UPLOADS_DIR` | Set a persistent Staging-only location (e.g. `/data` and `/data/uploads`); do not rely on the temporary-directory fallback. |
| Rate limiting | `UPSTASH_REDIS_REST_URL`, `UPSTASH_REDIS_REST_TOKEN`, `TRUSTED_PROXY_HOPS` | Required to exercise rate-limited paths in production mode. Use a separate Staging Upstash database and verify the proxy chain before setting the hop count. |
| Site metadata | `NEXT_PUBLIC_SITE_URL` | Set to the Staging URL. `NEXT_PUBLIC_GTM_ID` and `NEXT_PUBLIC_GOOGLE_SITE_VERIFICATION` are optional; leave unset unless specifically needed for Staging. |
| Backup, if in scope | `BACKUP_S3_BUCKET`, `BACKUP_S3_REGION`, `BACKUP_S3_ACCESS_KEY_ID`, `BACKUP_S3_SECRET_ACCESS_KEY`, optional `BACKUP_S3_ENDPOINT`, `BACKUP_INTEGRITY_KEYS`, `BACKUP_INTEGRITY_ACTIVE_KEY_ID`, `BACKUP_JOB_TOKEN` | Use only a separate Staging bucket/prefix and Staging-only keys. Retain historical signing keys for the lifetime of backups. Configure `BACKUP_URL` on the Cron service. Restore additionally needs `BACKUP_S3_READ_ACCESS_KEY_ID` and `BACKUP_S3_READ_SECRET_ACCESS_KEY`. |

Do not print secrets in deployment logs, shell output, or this report.

## Controlled Staging deployment checklist

- [ ] Create a separate Railway Staging project/environment and OLXEX service, isolated from Production and CHRONICLES OF YOU. Restrict access to the validation team.
- [ ] Review and freeze the exact approved source revision. Do not deploy the current dirty working tree directly.
- [ ] Attach a new persistent Staging volume (for example `/data`). Set `DATABASE_URL` to a new SQLite file on that volume and set the uploads path to a directory on the same Staging volume.
- [ ] Add fresh Staging-only authentication and Upstash credentials. Verify the actual trusted proxy header chain using a Staging request, then set `TRUSTED_PROXY_HOPS` to the demonstrated value.
- [ ] If backup validation is required, configure a separate encrypted Staging bucket/prefix with least-privilege access, key retention, and a Staging-only Cron. Do not point any job to Production.
- [ ] After explicit deployment approval, deploy only the frozen revision. `railway.toml` runs `npx prisma generate && npm run build`; its start command runs `prisma migrate deploy`, `seed-if-empty.mjs`, then `npm run start`. The local migration check confirmed the current initial migration applies to a fresh SQLite database; inspect Staging logs to confirm the actual migration succeeds.
- [ ] Confirm the Staging health check and application identity at `/` and `/ads`. Verify the displayed host is the Staging OLXEX host before further testing.
- [ ] Create disposable synthetic Staging accounts and ads. The production-mode seed path creates categories only; do not switch Staging to development mode to create demo accounts.
- [ ] Run the regression suite only with `APP_BASE_URL=https://<olxex-staging-host>` and the required synthetic listing fixtures. Do not use the default `localhost:3000` target.
- [ ] Validate login/register, listing ownership, filters/direct listing URLs, image upload persistence, and rate-limit behavior with synthetic accounts only. For backup acceptance, create and restore a Staging backup into a separate empty Staging restore target and verify the recorded integrity checks.
- [ ] Stop and record any failed migration, 503 rate-limit response, wrong application identity, or storage mismatch. Do not retry against Production or alter Production data.

## Handoff boundary

This report prepares the procedure only. Staging resources have not been provisioned, the proxy chain and cloud controls remain unverified, and no deployment is authorized or initiated.
