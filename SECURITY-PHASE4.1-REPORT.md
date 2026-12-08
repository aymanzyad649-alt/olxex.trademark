# OLXEX Phase 4.1 — Backup Compatibility & Recovery Audit

**Date:** 2026-12-06  
**Decision:** **BACKUP RECOVERY NEEDS FIXES**  
**Changes made:** None. This was a read-only audit.  
**Environment:** Synthetic SQLite database, synthetic image files, temporary directories, and a loopback-only fake S3 endpoint. No Production or real S3 access.

## Executive summary

The integrity format uses HMAC-SHA-256 over a canonical manifest containing the archive digest, database digest, and per-upload digests. Restore authenticates the manifest and archive before extraction, then verifies database/upload hashes and runs SQLite `PRAGMA integrity_check`. The local tests passed for valid restores and expected rejection cases.

Two recovery limitations prevent a safe recovery sign-off:

1. A failure after extraction can leave unverified files in the initially empty restore destination. A synthetic archive with a valid HMAC but invalid SQLite content failed restore and left `database.sqlite` and `uploads` behind. The script does not overwrite a non-empty destination, but it does not clean up files it created during a failed restore.
2. Pre-integrity backups have no sidecar manifest and are rejected by the new restore script. This is documented, but no compatibility reader or migration procedure is provided. If these backups are still within the retention window, this is a real recovery gap.

The integrity key is a single environment variable, not versioned or key-ring managed. Losing or rotating it makes backups signed with the previous value unverifiable. A fake S3 upload interruption confirmed that the archive can be uploaded while the manifest fails; the backup operation rejects rather than reporting success, and restore rejects the incomplete pair. The archive object can remain orphaned.

## Scope and method

- Read-only inspection: `scripts/backup-integrity.mjs`, `scripts/restore-backup.mjs`, `src/lib/backup.ts`, internal backup route, trigger script, backup tests, and backup documentation.
- Ran `npm test -- tests/backup.test.ts`.
- Ran isolated temporary-data restore scenarios, including a loopback fake S3 server that accepted the archive PUT and failed the manifest PUT.
- No production environment variables or real secret values were read. Test credentials and integrity keys were synthetic and are not included in this report.
- Temporary directories created by these tests were removed. No pre-existing backup objects or files were deleted or overwritten.

## Findings

### F4.1-01 — Failed post-extraction validation leaves partial restore files

- **Severity:** Medium — confirmed recovery-safety gap.
- **Location:** `scripts/restore-backup.mjs:95-135,141-185`.
- **Evidence:** A synthetic archive was signed with the test key and contained an invalid SQLite file. Restore exited nonzero when SQLite validation failed, but the destination retained `database.sqlite` and `uploads`.
- **Impact:** An operator may mistake leftover files for a completed restore or reuse a non-empty destination and be unable to retry. Existing destination data is protected because the script refuses non-empty destinations, but the failed restore is not rolled back.
- **Recommendation:** Extract into a fresh private staging directory on the same filesystem; verify all files and SQLite integrity there; publish only after success using an atomic rename into an empty destination. On any failure, clean only that invocation's private staging directory.

### F4.1-02 — Legacy backups are intentionally incompatible with the new restore path

- **Severity:** Medium — recoverability/compatibility risk.
- **Location:** `scripts/restore-backup.mjs:43-70,77-93`; documented in `README.md:109-112,139`.
- **Evidence:** A synthetic old-format tar archive with no adjacent `.manifest.json` was rejected with `ENOENT` when restore attempted to stat the manifest. No fallback restore path exists.
- **Impact:** Backups created before manifest deployment cannot be restored with the current script, even if their archive and database are otherwise valid.
- **Recommendation:** Decide and document the retention/migration policy before enabling the new format. If legacy archives must remain recoverable, provide a separately gated legacy restore mode with explicit warnings and equivalent post-restore integrity checks. Do not silently skip manifest verification.

### F4.1-03 — Integrity key loss or rotation blocks recovery of older backups

- **Severity:** Medium — operational configuration risk.
- **Location:** `scripts/backup-integrity.mjs:8-13,91-159`; `scripts/restore-backup.mjs:173-180`; `README.md:109-112`.
- **Evidence:** Restore requires one `BACKUP_INTEGRITY_SECRET`; a missing key fails validation and a different 32-byte key fails HMAC authentication. There is no key identifier or fallback key ring.
- **Impact:** Loss of the key makes all signed backups unavailable. Replacing it makes older backups fail authentication unless the old key is retained and restore supports selecting it.
- **Recommendation:** Store a protected recovery copy outside the application environment, document access/escrow and rotation procedures, and retain prior keys for the backup retention period. If rotation without downtime is required, add a versioned key identifier and explicitly managed verification keys.

### F4.1-04 — Archive and manifest are separate S3 objects

- **Severity:** Low — partial-object/configuration risk.
- **Location:** `src/lib/backup.ts:144-187`; `scripts/restore-backup.mjs:43-72`; `src/app/api/internal/backup/route.ts:17-21`.
- **Evidence:** The archive is uploaded first; the sidecar manifest is uploaded second. Restore retrieves them sequentially. There is no atomic transaction spanning the two objects.
- **Impact:** If the second upload fails, an orphan archive can remain. It is not accepted as a valid backup because restore requires the manifest. Source code awaits both upload completions before returning a key; the API catches an exception and returns HTTP 503.
- **Recommendation:** Keep the fail-closed behavior. Consider a completion marker or inventory/reconciliation process for orphan cleanup, but do not report success until both objects are confirmed. Any cleanup must be scoped to known generated keys.

### F4.1-05 — S3 manifest size is limited only after download

- **Severity:** Low — conditional resource-exhaustion risk.
- **Location:** `scripts/restore-backup.mjs:63-70,77-83`.
- **Evidence:** The manifest is streamed to disk before `stat()` enforces the 5 MiB limit.
- **Precondition and impact:** A very large object at the configured manifest key can consume temporary disk before restore rejects it. This requires an oversized or malicious object in the configured bucket; no such object was created or downloaded.
- **Recommendation:** Enforce a byte limit while streaming the S3 manifest, aborting once it exceeds 5 MiB, as well as retaining the existing post-download check.

## Required tests

| Test | Expected result | Actual result | Evidence |
|---|---|---|---|
| Restore a valid newly generated backup | Exit 0; database and image restored and validated | **PASS** | `npm test -- tests/backup.test.ts`: 10/10 passed; also generated a synthetic archive and successfully restored it with the CLI. |
| Reject a modified archive | Reject before extraction; destination remains empty | **PASS** | Appended bytes to a temporary archive; exit 1 with `Backup archive SHA-256 verification failed.`; target directory remained empty. |
| Reject an invalid HMAC signature | Reject before extraction | **PASS** | Modified the signed manifest signature; CLI exited 1 with `Backup integrity manifest authentication failed.` |
| Detect a missing manifest | Reject archive without a sidecar | **PASS** | CLI exited 1 with `ENOENT`; no successful restore. Error is not a tailored compatibility message. |
| Detect missing/incorrect integrity secret | Reject before accepting restore | **PASS** | Missing secret exited 1 with the 32-byte requirement; incorrect secret exited 1 with HMAC authentication failure. |
| Handle an old-format backup explicitly | Reject or safely support according to documented policy | **PASS, rejection only** | Legacy archive without sidecar exited 1 with `ENOENT`; README states it is unsupported. No recovery compatibility mode exists. |
| Failed restore does not corrupt existing data | Existing destination contents remain unchanged | **PASS, with limitation** | Restore to a non-empty directory rejected with “must be empty”; sentinel file contents remained unchanged. Separately, a signed invalid-SQLite archive left new partial files after failure (F4.1-01). |
| Interrupted backup creation cannot report success | Manifest upload failure must reject the backup operation | **PASS, local simulation** | Loopback fake S3 accepted the archive PUT; manifest PUT returned HTTP 500 on three attempts; `createAndUploadBackup()` rejected. The API route maps thrown errors to HTTP 503. No real S3 used. |
| Validate SHA-256 for database and images after extraction | Any altered restored file is rejected | **PASS** | Direct helper checks on temporary extracted files detected modified image and database contents. |
| Validate restore after invalid SQLite content | Fail and leave no partial restore output | **FAIL** | Restore exited 1 but left `database.sqlite` and `uploads` in the destination. This confirms F4.1-01. |

## HMAC, digest, manifest, and storage review

- `createBackupManifest` streams SHA-256 over the archive, database, and each regular file under `uploads/`.
- The signed payload includes version, archive digest, database digest, and the sorted upload-path/digest map.
- HMAC uses SHA-256. Verification validates hex lengths and uses `timingSafeEqual`.
- Restore validates the manifest and archive digest before extraction, then verifies the database and exact upload file set/digests after extraction.
- SQLite validation runs `PRAGMA integrity_check` and requires exactly one `ok` result, followed by `SELECT 1`.
- The manifest is stored as `<archive-key>.manifest.json`; restore derives and fetches that key. Missing sidecars fail closed.
- The integrity key is not included in the manifest or S3 object. It must remain available outside the backup bucket.
- The archive/manifest pair is not atomic; interrupted uploads may leave an unusable archive object, but the backup call does not return success on a manifest upload error.

## Not verified

- Real S3 object versioning, consistency, server-side encryption, IAM scope, lifecycle retention, and provider-specific error behavior.
- Recovery after actual key rotation or loss; only missing and incorrect synthetic keys were tested.
- Full legacy data recovery or a migration path for backups already in the retention window.
- A real Cron invocation and the external scheduler's handling of the API's 503 response.
- Production, staging, or user data; none was accessed.

## Decision

**BACKUP RECOVERY NEEDS FIXES**

Integrity checks and fail-closed handling work for the tested local scenarios. Do not treat backup recovery as fully safe until failed restores cannot leave partial files and the legacy-backup/key-retention policy is explicit and operationally recoverable. Real-provider behavior remains unverified. No source changes were made; implementation requires explicit approval.
