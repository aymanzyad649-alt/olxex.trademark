# OLXEX Phase 4.2 — Safe Backup Restore Remediation

## Outcome

The approved local restore-safety changes are implemented. The isolated backup recovery suite, TypeScript check, and targeted ESLint check passed. No production or real S3 access, Railway changes, or deployment was performed.

## Changes made

- `scripts/restore-backup.mjs`
  - Validates archive paths and entry types before extraction, including required database and uploads entries and manifest-to-archive upload consistency.
  - Extracts into a unique staging directory beside the requested destination. The final destination is published by rename only after manifest, archive, file, and SQLite checks pass.
  - Removes the staging directory and temporary S3 downloads on normal failures. Rejects an existing destination and production mode.
  - Requires explicit `--allow-legacy-unsigned` for unsigned archives and prints a warning that their authenticity and SHA-256 integrity are not verified.
- `scripts/backup-integrity.mjs` and `src/lib/backup.ts`
  - New manifests use version 2 and identify the signing key with `keyId`.
  - `BACKUP_INTEGRITY_KEYS` configures the key ID-to-secret map; `BACKUP_INTEGRITY_ACTIVE_KEY_ID` selects the signing key. The prior `BACKUP_INTEGRITY_SECRET` remains a compatibility source for the `legacy` key.
  - Version 1 signed manifests remain verifiable with the `legacy` key. A missing historical key fails with an explicit error; secrets are not logged.
- `tests/backup.test.ts`
  - Adds isolated synthetic SQLite/archive and image coverage for successful restore, v1 compatibility, key rotation and missing keys, unsigned legacy policy, invalid SQLite, missing uploads, invalid HMAC, modified archive, missing manifest, cleanup after failure, and existing destination preservation.
- `README.md`
  - Documents key versioning and retention, legacy restore behavior, and the requirement that `RESTORE_DIR` not already exist.
- `SECURITY-PHASE4.2-REPORT.md`
  - Records implementation and verification results.

## Test results

| Check | Result | Evidence |
|---|---|---|
| Backup/recovery regression tests | **PASS** | `npm.cmd test -- tests/backup.test.ts` — 1 file passed, 18 tests passed. Tests used temporary directories and synthetic database/image content. |
| TypeScript | **PASS** | `npx.cmd tsc --noEmit` — exit code 0. |
| Targeted ESLint | **PASS** | `npx.cmd eslint tests/backup.test.ts scripts/backup-integrity.mjs scripts/restore-backup.mjs src/lib/backup.ts src/lib/backup-auth.ts` — exit code 0. |
| Invalid database, missing upload, and failed-restore cleanup | **PASS** | CLI restore failed as expected; final destination was absent and the invocation's staging directory was removed. |
| Existing destination preservation | **PASS** | Restore rejected an existing destination; a sentinel file retained its original contents. |
| Signed restore and integrity rejection | **PASS** | Valid v2 and signed v1 backups restored; invalid HMAC, modified archive, missing manifest, missing/incorrect key were rejected before publishing the destination. |
| Unsigned legacy policy | **PASS** | Rejected by default; explicit opt-in restored synthetic data with a clear unauthenticated warning. |

No test used production data, real S3, or cloud credentials. These results validate local code paths only, not provider-side controls or deployment configuration.

## Compatibility and operations

- Keep all keys in `BACKUP_INTEGRITY_KEYS` for as long as backups signed by them may need restoration. Use `BACKUP_INTEGRITY_ACTIVE_KEY_ID` to switch the key for new backups without removing historical keys.
- For version 1 signed manifests, retain the original value as the `legacy` entry (or temporarily through `BACKUP_INTEGRITY_SECRET`). Rotation or recovery-key escrow must be handled through the operator's secret-management process; it was not exercised against a real secret store.
- Unsigned pre-manifest archives are not authenticated. The explicit legacy flag allows restore only after an operator verifies provenance; it does not restore cryptographic integrity checks.
- Normal failures clean up invocation-owned staging files. An abrupt process termination or machine failure can leave an orphaned hidden staging directory next to the destination; because final publication has not occurred, it is not presented as the restored destination. Inspect and remove only a positively identified orphan after confirming no restore process is using it.
- Archive and manifest uploads remain separate S3 objects. A failed manifest upload may leave an unusable orphan archive; real-provider cleanup and consistency behavior remain unverified.

## Remaining risks and unverified controls

- No real S3-compatible provider was contacted. Bucket encryption, IAM scope, lifecycle retention, versioning, and provider-specific atomicity/error behavior remain unverified.
- No production or Railway configuration was inspected or modified. Key persistence, access controls, backup scheduling, alerts, and restore operations require separate staging validation.
- `--allow-legacy-unsigned` intentionally bypasses cryptographic authentication only for explicitly selected unsigned backups; those restores must not be treated as authenticated.
- The final directory is not made visible until validation completes. The implementation uses a same-filesystem rename after checking that the destination does not exist; concurrent external filesystem changes and abrupt host failures were not stress-tested.

## Deployment status

No deployment was made. Do not deploy or use these changes against production until the operator approves and the remaining staging/cloud validation is completed.
