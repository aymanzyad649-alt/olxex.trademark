# OLXEX — Staging Rollback Guide

This guide is for the isolated **OLXEX Staging** service only. It is not authorization to roll back, restore, provision resources, or modify Production.

## Before a Staging deployment

- Record the approved source revision, current Staging deployment ID, service URL, volume mount, database path, and current migration status.
- Confirm the service is in the dedicated Staging project/environment and uses only Staging secrets, Upstash, storage, and test data.
- For any release involving database or upload changes, confirm a Staging-only recovery path has been tested. Do not assume Railway deployment rollback reverses a SQLite schema migration or restores files.
- Keep the previous known-good Staging deployment available. Do not delete the previous volume or backup during validation.

## Application-only rollback

1. Stop Staging test traffic and pause the Staging Cron job so it cannot make concurrent backup changes during recovery.
2. In the Railway dashboard, verify the project and environment are the dedicated OLXEX Staging target. Open the OLXEX Staging service's deployment history and select the previously verified deployment matching the known-good revision.
3. Use Railway's redeploy/rollback action for that deployment. Do not change environment variables to Production values and do not redeploy from the current dirty worktree.
4. Watch the startup logs. Confirm migration/startup completes and `/` identifies OLXEX Staging.
5. Run a small synthetic smoke test for sign-in, listing read/write, and uploads. Resume Staging Cron only after verifying its endpoint and token are still Staging-only.

An application rollback is safe only if the older code can read the current database schema. Never run `prisma migrate reset`, delete the SQLite file, or assume a Railway code rollback reverses a migration.

## Database or upload recovery

1. Keep the affected Staging service stopped and preserve its current volume for diagnosis. Do not overwrite or delete it.
2. Select a verified **Staging** backup and its matching manifest. Confirm that the historical integrity key is available. If the manifest or key is missing, stop; do not silently bypass signature verification.
3. Run the restore utility from an isolated operator environment with Staging-only read credentials and a new `RESTORE_DIR` outside the project workspace. The utility refuses production mode, verifies archive/database/upload integrity, checks SQLite, and refuses an existing destination.
4. If the restore fails, preserve the original volume and restore evidence. Do not copy partial restore artifacts into the app volume.
5. After a successful authenticated restore, use a new isolated Staging service/volume for recovery. Copy the verified `database.sqlite` and `uploads` into that new volume while the app is stopped; point the new service's `DATABASE_URL` and `UPLOADS_DIR` at those files.
6. Start the recovered Staging service, verify the OLXEX Staging identity, migration status, synthetic records, image reads, and ownership checks. Keep the original service/volume until the recovered target is accepted.
7. Resume the Staging Cron only after confirming it targets the recovered Staging app and bucket.

The restore utility produces a validated directory; it does not atomically switch a Railway volume or replace an application's live database. No real-provider recovery or Railway volume swap was executed as part of this work.

## Escalation / no-go conditions

Keep the Staging app stopped and request operator review if the target identity is uncertain, the backup is unsigned or unverifiable, a required historical key is unavailable, the manifest is missing, SHA-256/HMAC or `PRAGMA integrity_check` fails, the restored images are incomplete, or the schema is incompatible with the selected application revision. Do not use Production data or credentials as a recovery shortcut.
