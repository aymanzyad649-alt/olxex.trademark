# OLXEX Security Audit — Phase 2 Staging Report

## Scope and isolation

- Tests ran against a temporary OLXEX copy at `C:\Users\elzoz\AppData\Local\Temp\olxex-stage-20261206-1502\app-clean`, listening only on `127.0.0.1:4319`.
- The copy used its own SQLite database (`stage.sqlite`) and uploads directory. It was created without the source `.env` or `.next`; local-only auth and backup secrets were generated for staging.
- Before testing, `/` and `/ads` returned HTTP 200, OLXEX content and the seeded iPhone listing were present, and the unrelated “CHRONICLES OF YOU” marker was absent.
- No production database, production service, or external user was targeted. No deployment was performed.

## Results

| Test | Actual result and evidence |
|---|---|
| Application identity gate | Passed before tests: verified OLXEX markers/listing on port 4319 and absence of the unrelated app marker. |
| Runtime validation | 17/17 planned checks passed; lint and TypeScript checks passed against the verified staging server. |
| Registration and authentication | Registration validation and duplicate handling passed. Two separate test accounts authenticated in independent sessions. |
| Ads authorization / IDOR | Anonymous creation was rejected. Account A created an ad with ownership derived from its session. Account B's delete returned 403 and the ad remained; account A's delete succeeded. |
| Favorites isolation | Account B's favorite changes did not remove account A's favorite. |
| Upload serving | A staged image returned 200 with `X-Content-Type-Options: nosniff`; a traversal request returned 404. |
| Admin API access | `/api/admin` and `/api/admin/users` returned 404; no admin API route was present to exercise. |
| Backup authorization and missing configuration | Missing/incorrect bearer tokens returned 401. With S3 configuration absent, the authorized trigger returned 503; staging counts remained users=4, categories=12, ads=12, favorites=3. |
| Backup and restore against local mock | The backup trigger returned 200; a loopback-only S3-protocol mock recorded an object PUT and GET. Restore to a separate staging directory recovered matching database counts and the uploaded image's SHA-256. This does not verify a real cloud provider. |
| Storage-outage integrity | With the loopback mock stopped, the trigger exited 1 and returned HTTP 503. The app log recorded `ECONNREFUSED 127.0.0.1:4320` (3 attempts). Before/after database counts and SHA-256 data hash matched; the image count and SHA-256 also matched; SQLite `PRAGMA integrity_check` returned `ok`. |

## Findings

| # | Severity | File | Lines | Vulnerability | Confidence |
|---|----------|------|-------|---------------|------------|

No vulnerability was confirmed by the staging checks completed in this phase. This is not a claim that the system is secure; several requested integrations could not be exercised.

## Not tested / limitations

- **Live Upstash rate limiting:** staging had no Upstash credentials. Local development logged its documented rate-limit bypass; existing unit tests cover fail-closed behavior when production configuration is missing, but no live Redis/Upstash request-limit test was run.
- **Real S3-compatible storage:** credentials/provider configuration were unavailable. The successful upload, download, restore, and outage tests used a local loopback mock only. Provider-side permissions, encryption, lifecycle/30-day retention, and durability remain unverified.
- **Railway Cron:** no Railway Cron schedule or hosted run was available. Only the backup trigger was run manually in local staging.
- **Production restore or data:** not tested or changed. Restore verification used a separate staging directory.
- **Admin authorization:** the checked admin API paths returned 404 because no admin API route exists; there was no admin endpoint to test with privileged and ordinary accounts.

## Conclusion

The isolated staging checks passed for the exercised authentication, ownership, favorites, image-serving, and local backup/restore behaviors. The induced backup-storage failure surfaced as an error and did not alter staged database or image contents. Live Upstash, real S3, and Railway Cron validation remain outstanding; do not treat this report as launch approval or as proof that all security controls are effective.
