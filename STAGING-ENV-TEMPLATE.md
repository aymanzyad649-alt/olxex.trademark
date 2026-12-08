# OLXEX Staging Environment Template

Set values in the dedicated Railway **Staging** service or its dedicated Cron service using the provider's secret manager. Do not put real values in Git, this file, shell history, screenshots, or build logs. Every secret and resource must be created specifically for Staging.

## Application service

```dotenv
NODE_ENV=production
DATABASE_URL=file:/data/olxex-staging.sqlite
UPLOADS_DIR=/data/uploads
AUTH_SECRET=<generate-a-new-random-secret-at-least-32-characters>
NEXT_PUBLIC_SITE_URL=https://<olxex-staging-host>

# Required for rate limiting in production mode:
UPSTASH_REDIS_REST_URL=<staging-only-upstash-rest-url>
UPSTASH_REDIS_REST_TOKEN=<staging-only-upstash-rest-token>
TRUSTED_PROXY_HOPS=<positive-integer-verified-from-the-staging-proxy-chain>

# Optional analytics/verification; omit unless intentionally enabled for Staging:
# NEXT_PUBLIC_GTM_ID=<staging-appropriate-gtm-container>
# NEXT_PUBLIC_GOOGLE_SITE_VERIFICATION=<verification-content-only>
```

Attach a new persistent Railway volume mounted at `/data`. Both the SQLite file and uploaded images must live on that Staging volume. `UPLOADS_DIR` takes precedence over the code's fallback path; do not rely on temporary storage. Do not use a Production volume or database.

`AUTH_SECRET` is preferred. `NEXTAUTH_SECRET` is supported only as a compatibility fallback; do not set it to a Production value. Railway supplies the listening port; do not copy a Production port. The project's declared runtime is Node `>=22.13.0 <23`.

## Backup service (only if backup acceptance is in scope)

Set these on the **Staging application service**:

```dotenv
BACKUP_JOB_TOKEN=<new-random-staging-token-at-least-32-characters>
BACKUP_S3_BUCKET=<staging-only-bucket>
BACKUP_S3_REGION=eu-central-1
BACKUP_S3_ACCESS_KEY_ID=<staging-write-only-access-key>
BACKUP_S3_SECRET_ACCESS_KEY=<staging-write-only-secret>
BACKUP_INTEGRITY_KEYS={"staging-2026-01":"<new-random-key-at-least-32-bytes>"}
BACKUP_INTEGRITY_ACTIVE_KEY_ID=staging-2026-01
# Set only if the chosen S3-compatible provider requires a custom HTTPS endpoint:
# BACKUP_S3_ENDPOINT=https://<staging-object-storage-endpoint>
```

Set the same Staging-only `BACKUP_JOB_TOKEN` and these variables on the **separate Staging Cron service**:

```dotenv
BACKUP_URL=https://<olxex-staging-host>/api/internal/backup
BACKUP_JOB_TOKEN=<same-staging-token-as-the-application-service>
```

Use a distinct read-only identity for an operator restore environment:

```dotenv
BACKUP_S3_BUCKET=<same-staging-only-bucket>
BACKUP_S3_REGION=eu-central-1
BACKUP_S3_READ_ACCESS_KEY_ID=<staging-read-only-access-key>
BACKUP_S3_READ_SECRET_ACCESS_KEY=<staging-read-only-secret>
BACKUP_INTEGRITY_KEYS={"staging-2026-01":"<same-staging-key-retained-securely>"}
RESTORE_DIR=<new-path-outside-the-project-workspace>
```

The restore command rejects `NODE_ENV=production`, requires `RESTORE_DIR` to be a new path outside the project workspace, and never overwrites an existing destination. Run it in an isolated operator environment using only Staging read credentials. It creates a verified directory; it does not switch a running service or replace its volume.

For key rotation, add the new key ID and value while retaining every historical key needed by retained backups, then set the active ID for new backups. Version 1 signed manifests require the historical key under `legacy`. `BACKUP_INTEGRITY_SECRET` is a legacy compatibility input, not a substitute for retaining the keyring. Unsigned pre-manifest backups are not authenticated and require an explicit legacy restore option.

The app's write identity should be limited to the Staging bucket/prefix; the restore identity should be read-only. Configure bucket encryption, private access, and retention through the provider and verify them independently; this code repository cannot establish those cloud controls.

## Test-runner-only setting

`APP_BASE_URL` is used by the marketplace tests, not by the application service:

```dotenv
APP_BASE_URL=https://<olxex-staging-host>
```

Always point it at the verified Staging OLXEX host. The tests reject the known Production origin and verify application identity. Use synthetic Staging fixtures only.
