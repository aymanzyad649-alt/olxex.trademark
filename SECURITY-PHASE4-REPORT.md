# OLXEX Phase 4 — Deep Security Code Review

**Decision:** **NOT READY FOR NEXT STAGING VALIDATION**  
**Original audit:** Read-only.  
**Post-review changes:** P4-02/P4-03 remediations and P4-01 documentation/tests were implemented only after the user explicitly selected them.  
**Deployment/cloud access:** None. No production service, cloud resource, credential value, or production data was accessed.

## 1. Executive Summary

At the initial audit snapshot, the source had useful controls for session-derived ownership, registration validation, uploaded-image signature checks, backup bearer-token comparison, and safe archive entry filtering. No vulnerability was confirmed as exploited or as exploitable in a deployed target.

The review identified potential/configuration risks that should be resolved before the next staging validation:

- The meaning of `TRUSTED_PROXY_HOPS` and the selected `X-Forwarded-For` entry are not demonstrated against the actual Railway proxy chain. Existing unit evidence proves which array entry the code selects, not that it is the real client.
- Backup restore has no application-level SHA-256 manifest/verification and only checks that the restored SQLite file can answer `SELECT 1`.
- A custom S3 endpoint is accepted without enforcing HTTPS. This is risky only if an insecure endpoint is configured.
- The favorite toggle is a non-atomic read-then-write operation; concurrent requests may cause a uniqueness error and HTTP 500, without evidence of an authorization bypass.

After the user's approval, integrity verification and S3 endpoint validation were added locally, and proxy-chain assumptions were clarified in tests/docs. The Phase 3 Railway project is still empty, with no deployed application or Cron service. Live Upstash, S3 policy/encryption, hosted logs, actual proxy behavior, and real-provider restore remain unverified. A historical local `npm audit` artifact reported zero advisories, but no current network advisory scan was run. Do not interpret these results as production approval.

## 2. Audit Scope

Reviewed the current workspace at `C:\Users\elzoz\Desktop\olxex\olx-clone`, including the Phase 3 rate-limit change and related tests/docs:

- Rate limiting and proxy-IP selection.
- Auth/session/proxy, API authorization, ownership and IDOR.
- Backup trigger, archive creation and restore.
- Input validation, upload handling, error responses and logs.
- `.gitignore`, environment-variable handling, manifests and lockfile.

At the audit snapshot, no source files were edited. No cloud or production systems were accessed. No real secret values were read or printed; subsequent local tests use only a non-secret fixture key.

## 3. Methodology

- Independent read-only security review of current source and the Phase 3 report.
- Traced authorization at server-side route/page handlers; did not treat UI visibility as authorization.
- Checked the local rate-limit test evidence and ran only the isolated security unit test file.
- Read the previously saved local npm audit JSON; did not contact package/advisory services or upgrade dependencies.
- Classified findings as confirmed, potential, configuration risk, unverified cloud control, or informational. No external exploit testing was performed.

## 4. Confirmed Vulnerabilities

**None confirmed.** The review found no reproducible unauthorized account access, IDOR, SQL injection, XSS, or backup-token bypass in the inspected code. This is limited to static review and the local test noted below; it does not establish that the deployed system is secure.

## 5. Potential Vulnerabilities

### P4-01 — Forwarded-IP selection depends on an unverified proxy-chain contract

- **Type:** Potential vulnerability / configuration risk
- **Severity:** Medium
- **Confidence:** 8/10 that the source selects the calculated chain entry; exploitability against Railway is unverified.
- **Location:** `src/lib/rate-limit.ts:18-33`; current behavior is exercised by `tests/security-fixes.test.ts:38-58`.
- **Technical detail:** The code calculates `clientIndex = chain.length - trustedProxyHops`. With `TRUSTED_PROXY_HOPS=1` and a two-entry header, it selects the second entry. The test confirms that selection but does not establish whether that entry is the true client or a proxy for Railway's actual header semantics. `X-Forwarded-For` is not inherently trustworthy: a direct client can supply it unless a trusted ingress overwrites/appends the chain and the application interprets the chain according to that contract.
- **Preconditions:** IP-based limits are enabled; the configured hop count does not match the deployed ingress behavior, or a request can reach the app without the trusted ingress sanitizing/appending the header.
- **Reproducible local evidence:** The existing unit test supplies `203.0.113.7, 198.51.100.8` with one configured hop and asserts `198.51.100.8`. This reproduces the chosen array index, not a bypass through Railway.
- **Realistic impact:** Wrong identity selection can aggregate many clients under a proxy IP, causing denial of service to login/registration limits, or weaken per-client limits if an untrusted chain value is selected. No live bypass was demonstrated.
- **Recommended remediation:** Establish Railway's exact header/hop semantics from an isolated staging request before setting `TRUSTED_PROXY_HOPS`. Prefer a platform-provided client-IP value that the ingress overwrites, or validate the trusted proxy chain from the right and select the first untrusted address. Keep production fail-closed when the chain is absent or invalid.
- **Regression test:** Model the documented ingress behavior explicitly: client-supplied prefix plus one/two proxy-added entries; verify that the resolved value is the actual client, not a proxy or spoofed prefix. Also cover absent, malformed, too-short, IPv4, and IPv6 chains and production 503 behavior.

### P4-02 — Restore does not verify a backup digest or full SQLite integrity

- **Type:** Potential data-integrity vulnerability
- **Severity:** Medium
- **Confidence:** 9/10 that application-level digest verification is absent from the reviewed code; no corrupted/tampered archive was tested in Phase 4.
- **Location:** `src/lib/backup.ts:79-99,128-136`; `scripts/restore-backup.mjs:35-75,120-125`.
- **Technical detail:** Backup code creates and uploads an archive without an application-level SHA-256 manifest. Restore checks allowed archive paths/types and runs `SELECT 1`, but does not compare an expected archive/database/image digest or run `PRAGMA integrity_check`.
- **Preconditions:** An archive is corrupted, truncated, replaced, or modified by a party/process able to alter the stored object; provider transport checksums alone do not authenticate the expected contents.
- **Reproducible evidence:** Static source review found no application digest generation/comparison in the backup/restore flow. Phase 2's manually compared local-mock hashes do not add verification to the current restore code and do not cover a real provider.
- **Realistic impact:** A modified or damaged backup may be accepted for restore and contain altered data, missing images, or latent database corruption. No such restore was executed in this review.
- **Recommended remediation:** Store an authenticated manifest containing archive, database, and per-image SHA-256 values; verify it before extraction and verify restored files afterward. Run `PRAGMA integrity_check` and require `ok`. A digest stored beside a writable archive is insufficient against an attacker who can change both; protect/sign the manifest separately.
- **Regression test:** Flip bytes in the archive, database, and image; remove an image; modify the manifest; and test missing manifest. Each mismatch should fail before accepting the restore.

### P4-03 — Custom S3 endpoint protocol is not restricted

- **Type:** Configuration risk with potential confidentiality impact
- **Severity:** Medium
- **Confidence:** 8/10 that the scheme is not checked in source; actual endpoint configuration is unknown.
- **Location:** `src/lib/backup.ts:112-125`; `scripts/restore-backup.mjs:12-24`.
- **Technical detail:** `BACKUP_S3_ENDPOINT` is passed to the AWS SDK without an HTTPS requirement. The trigger script's HTTPS validation protects `BACKUP_URL`, not the separate S3 endpoint.
- **Preconditions:** A live Staging/production configuration points `BACKUP_S3_ENDPOINT` at an `http://` endpoint and sends real credentials or backup data over an untrusted network.
- **Reproducible evidence:** Static inspection shows no scheme check; no endpoint was configured or contacted in Phase 4.
- **Realistic impact:** Backup contents and signed requests could be exposed or intercepted. No real endpoint or secret was accessed.
- **Recommended remediation:** Require HTTPS for non-loopback endpoints in both backup and restore configuration; permit plain HTTP only for an explicitly local development endpoint. Validate the endpoint before constructing the client.
- **Regression test:** Reject HTTP non-loopback endpoints; accept HTTPS endpoints; allow loopback HTTP only in a local test configuration; assert the same policy in backup and restore.

### P4-04 — Favorite toggle is vulnerable to concurrent request errors

- **Type:** Potential availability/race condition; not an authorization finding
- **Severity:** Low
- **Confidence:** 8/10 in the check-then-write race from source; no concurrent runtime test was run.
- **Location:** `src/app/api/favorites/route.ts:39-61`.
- **Technical detail:** The handler reads whether the `(userId, adId)` favorite exists, then separately deletes or creates it. Concurrent same-user requests can race; competing creates may hit the unique constraint and return HTTP 500.
- **Preconditions:** Concurrent toggle requests for the same user and ad.
- **Reproducible evidence:** Static sequence and unique database constraint; no race was reproduced.
- **Realistic impact:** Intermittent failed toggles and server errors. No cross-user modification or privilege escalation was identified.
- **Recommended remediation:** Use a transaction or atomic upsert/delete strategy and handle the unique constraint as a normal concurrent outcome.
- **Regression test:** Issue concurrent add/remove requests for one user/ad pair; assert a consistent final state and no unhandled 500 response.

## 6. Authentication & Authorization Review

- `src/lib/auth.ts` uses credential authentication, bcrypt comparison, JWT sessions, and session user IDs. The Phase 3 report's demo-account restrictions remain part of the current code.
- `src/proxy.ts` protects dashboard/new-ad/favorites pages by requiring a session; the API routes independently perform server-side authorization.
- `src/app/api/ads/route.ts` derives the created ad owner from `session.user.id`, rather than the request body.
- `src/app/api/ads/[id]/route.ts` checks the stored ad owner against the session user before deletion.
- `src/app/api/favorites/route.ts` scopes favorite operations to `session.user.id`.
- `src/app/dashboard/page.tsx` and `src/app/favorites/page.tsx` scope database reads to the session user.
- The backup endpoint is not a user-facing admin API; `src/app/api/internal/backup/route.ts` requires the configured bearer job token.
- No admin role, page, Server Action, or admin API route exists. Ordinary-user-versus-admin testing is not applicable; do not claim admin authorization has been proven.
- No cross-account IDOR was confirmed in the inspected routes. This conclusion is static and is not a substitute for the Phase 2 two-account runtime evidence.

## 7. Rate Limiting Review

- `TRUSTED_PROXY_HOPS` accepts only positive decimal integers representable as a safe JavaScript integer. Missing/invalid configuration, absent headers, invalid selected IPs, and too-short chains return `null`.
- The existing limiter fails closed with HTTP 503 in production if its Upstash credentials, auth secret, or client identity is missing; development intentionally logs a bypass.
- The code uses `X-Forwarded-For` only, but cannot independently prove the header was written by a trusted proxy. The correctness of the chain selection depends on a proxy contract and correct hop count that were not available in Phase 4.
- A wrong but syntactically valid hop count can select a proxy or other chain entry rather than the real client. Missing/malformed configuration causes availability loss (503), an intentional fail-closed tradeoff.
- No live Upstash request-limit test or Railway ingress test was run.

## 8. Backup & Restore Review

- Backup authorization checks a configured bearer token of at least 32 characters and uses a length check plus `timingSafeEqual` (`src/lib/backup-auth.ts:3-16`).
- The internal route returns generic client errors and logs server-side errors; no secret values were read. Actual Railway logs were not available for review.
- SQLite snapshot creation uses `VACUUM INTO`; production backup code requires persistent uploads storage and cleans up temporary archives in a `finally` path.
- Upload copies reject unsupported filesystem entry types. The upload/database snapshot process is local code; no production volume or provider was accessed.
- Restore is disabled when `NODE_ENV=production`, requires an empty destination outside the workspace, limits accepted archive paths/types, verifies required files, and opens the restored SQLite database.
- Restore's `SELECT 1` is not an integrity check. No application-level SHA-256 coverage exists for the archive, database, or restored images.
- S3 credentials are separated into write and restore-read variables in code, but actual IAM scope, bucket policy, encryption, and lifecycle are cloud controls and were not inspected.
- No S3-compatible endpoint HTTPS validation exists in code.
- Real-provider backup, restore, encryption, retention, and permission testing were not performed.

## 9. API Security Review

- Inspected routes: auth, register, ads create, ad delete, favorites, upload retrieval, and internal backup. No admin route was found.
- Registration and ad creation use Zod schemas; favorites validates `adId`; ad creation checks the category and image count.
- Ad creation limits `Content-Length` when present and applies per-image count/size/signature checks in the upload helper. No unsafe upload filename selection was identified; generated upload names are UUID-shaped with allowed image extensions.
- Upload retrieval is public by design for listing images and checks the generated filename/path; it sets `nosniff`. No private-upload policy was established.
- No SQL injection sink, unsafe HTML rendering, shell execution, or server-side fetch of user-supplied image URLs was identified in the reviewed API paths.
- NextAuth handles its own auth flows; no additional cross-origin mutation route was confirmed. This is static inspection, not a dedicated CSRF runtime test.
- The favorite toggle concurrency issue is documented as P4-04. No race test was run.
- No live route probing was performed in Phase 4.

## 10. Dependency Security

- Reviewed current manifests/lockfile; relevant declared versions include Next.js 16.5.0, NextAuth 5.0.0-beta.32, Prisma 6.19.3, AWS SDK 3.1185.0, Upstash packages, `tar` 8.1.3, and Vitest 4.1.12.
- The saved local `npm-audit-after.json` from prior work reports zero vulnerabilities across 541 dependencies. This is historical local evidence, not a fresh Phase 4 advisory scan.
- No external advisory query, install, upgrade, or lockfile modification was performed. Current newly disclosed advisories therefore remain unverified.

## 11. Secrets & Configuration Review

- `.gitignore` ignores `.env*` and local SQLite files (`.gitignore:32-38`). Earlier Phase 3 presence-only checks found `.env` ignored/not tracked and no high-signal hard-coded key patterns in scanned workspace files; that scan is heuristic and does not cover every secret format or Git history.
- The Phase 4 review did not read environment-variable values or cloud credentials; post-review tests used only a non-secret fixture key.
- Rate-limit errors and backup failures log error objects. No secret value was observed; hosted log contents were unavailable, so log non-disclosure is not confirmed.
- `TRUSTED_PROXY_HOPS` must match the real trusted ingress chain; no Railway app service exists in the isolated project to verify it.
- Upstash, S3, Cron, bucket encryption, least-privilege policies, and retention are unconfigured/unverified for a live Staging service.
- `trustHost: true` in `src/lib/auth.ts:11-15` requires a correctly constrained deployment host/proxy setup. No host-header exploit was demonstrated.

## 12. Test Results

| Test | Result | Limits |
|---|---|---|
| `npm test -- tests/security-fixes.test.ts tests/backup.test.ts` | **Passed: 25 tests** | Local tests; XFF cases exercise the documented append model, not Railway's actual proxy chain. Backup tests use local SQLite/files only, not S3. |
| `npx.cmd tsc --noEmit` | **Passed** | Static type-check only. |
| `npm.cmd run lint -- src/lib/backup.ts scripts/restore-backup.mjs scripts/backup-integrity.mjs tests/backup.test.ts tests/security-fixes.test.ts` | **Passed** | Targeted lint only. |
| Full test suite | Not run | Kept Phase 4 validation isolated; no E2E or hosted endpoints were exercised. |
| Local backup/restore integrity tests | **Passed** | Verified HMAC, archive SHA-256 rejection, restored database/image hashes, and SQLite integrity check using test data. |
| Upstash/Railway/S3/Cron integration tests | Not run | No live Staging app/service was available; no external cloud access was permitted. |
| Dependency advisory scan | Not run | No network scan; historical Phase 2 local audit artifact reported zero advisories. |

No test result is claimed beyond the 13 passing local tests above.

## 13. Remediation Plan

1. Before enabling IP limits in staging, document and verify the actual Railway `X-Forwarded-For` chain and set `TRUSTED_PROXY_HOPS` to its exact semantics; add regression tests from captured, non-sensitive staging header samples.
2. Add authenticated SHA-256 manifest generation and verification for the archive, database, and each image; run SQLite `PRAGMA integrity_check` before accepting a restore.
3. Enforce HTTPS for non-loopback S3 endpoints in both backup and restore code.
4. Configure S3 default/server-side encryption, private bucket access, writer/reader least-privilege policies, and retention at the provider; collect evidence only in Staging.
5. Make the favorite toggle concurrency-safe and add a local concurrent regression test.
6. After explicit approval and an isolated Staging deployment, validate Upstash, proxy headers, real backup/restore hashes, Cron failure handling, logs, and alerts. Do not use production for these tests.
7. Run a fresh dependency advisory scan only when authorized network access is available; do not upgrade dependencies as part of this review.

## 14. Production Readiness Decision

**NOT READY FOR NEXT STAGING VALIDATION**

The code review and one local test file do not verify Railway's proxy chain, live Upstash behavior, S3 encryption/access/retention, Cron execution, hosted logs, or real-provider restore integrity. The isolated Railway project has no application service, and the user prohibited deployment. No production readiness conclusion is made.

## Post-review remediation addendum

These local changes were made only after the user selected P4-02, P4-01, and P4-03 for remediation:

| Finding | Local status | Remaining limitation |
|---|---|---|
| P4-02 — Backup integrity | **Mitigated in source:** HMAC-authenticated sidecar manifest contains SHA-256 for archive, SQLite database, and each upload. Restore verifies signature and archive before extraction, rechecks database/images after extraction, and requires `PRAGMA integrity_check` to return `ok`. | Real S3 upload/restore and key configuration were not tested. Old archives without a sidecar manifest are rejected by the new restore script. |
| P4-01 — Proxy-chain identity | **Clarified and regression-tested:** tests cover attacker-supplied prefixes with one and two trusted proxies that append observed addresses; README defines that contract. The selection algorithm was not changed because the actual Railway chain is unknown. | Still requires an isolated Railway staging request to prove the deployed proxy follows this contract and to set the correct hop count. |
| P4-03 — S3 endpoint transport | **Mitigated in source:** custom endpoints require HTTPS; HTTP is allowed only for localhost/127.0.0.1/::1 development endpoints. Embedded endpoint credentials are rejected. | Live provider configuration and TLS behavior remain unverified. |
| P4-04 — Favorite toggle race | **Not changed** | It was not among the issues selected for remediation. |

These changes do not alter the production-readiness decision: **NOT READY FOR NEXT STAGING VALIDATION** until the remaining staging/cloud controls are verified.
