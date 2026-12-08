# D1 Compatibility Research & Planning — OLXEX

> Planning only. No source files, dependencies, Cloudflare resources, or deployments were changed.

## Recommended solution
Use **Prisma ORM 6 with the D1 driver adapter** (`@prisma/adapter-d1`) for Cloudflare Workers, keeping the local SQLite datasource for development. Do NOT switch the schema provider to `d1`.

Rationale: Prisma 6's official D1 guide keeps `provider = "sqlite"` and instantiates `PrismaClient` with `PrismaD1(env.DB)` inside the Worker. This preserves the existing SQLite schema and local workflow while enabling D1 at runtime.

Docs:
- https://www.prisma.io/docs/orm/overview/databases/cloudflare-d1
- https://www.prisma.io/docs/orm/prisma-client/deployment/edge/cloudflare

## Status of D1 support in Prisma 6
**Preview, not GA.** Prisma's official D1 documentation labels Cloudflare D1 support as Preview. Treat all D1 adapter behavior as subject to change; do not assume production stability.

Doc: https://www.prisma.io/docs/orm/overview/databases/cloudflare-d1

## Version compatibility (Prisma 6.19.3)
- `prisma@6.19.3` and `@prisma/client@6.19.3`.
- `@prisma/adapter-d1` must be pinned to the **same** `6.19.3` (adapter versions are released in lockstep with Prisma Client in 6.x).
- The adapter requires `@prisma/client`'s edge-compatible (WebAssembly) query engine; `engineType` should be left default (library) for adapter mode.
- Prisma 6 D1 requires `experimental.adapter` in `prisma.config.ts` (see below).

Doc: https://www.prisma.io/docs/orm/prisma-client/deployment/edge/cloudflare

## Configuration (planning only — NOT applied)

### schema.prisma — unchanged
Keep:
```
generator client { provider = "prisma-client-js" }
datasource db { provider = "sqlite"; url = env("DATABASE_URL") }
```
No provider change to `d1`. D1 is SQLite-compatible.

### prisma.config.ts — CLI only (separate from Worker runtime)
Prisma 6.19's `defineConfig` supports `experimental.adapter` for driver-adapter workflows and an `adapter` function. For D1, the CLI still targets local SQLite for migration generation, while the adapter function is used for type generation / edge previews:

```
import { defineConfig, env } from "prisma/config";
import { PrismaD1 } from "@prisma/adapter-d1";

export default defineConfig({
  schema: "prisma/schema.prisma",
  migrations: { path: "prisma/migrations" },
  engine: "classic",
  experimental: { adapter: true },
  datasource: { url: env("DATABASE_URL") },
  // adapter is only used by tooling that supports it; D1 binding is unavailable in CLI context
});
```

Notes:
- `engine = "classic"` keeps the CLI on the classic query engine for local SQLite.
- `experimental.adapter = true` opts into adapter-aware tooling (Prisma 6.x).
- The `adapter` *function* (returning `PrismaD1`) is only meaningful where a D1 binding exists (Worker runtime), not in the CLI. Do not pass `env.DB` in CLI config.

Doc: https://www.prisma.io/docs/orm/reference/prisma-config-reference

### src/lib/prisma.ts — Worker runtime only (separate from CLI)
Inside the Worker, instantiate per-request or via a factory bound to `env`:
```
import { PrismaClient } from "@prisma/client";
import { PrismaD1 } from "@prisma/adapter-d1";

export function createPrisma(env: { DB: D1Database }) {
  const adapter = new PrismaD1(env.DB);
  return new PrismaClient({ adapter });
}
```
Do not import a global singleton in Worker code; D1 binding is request-scoped.

## Migrations (Prisma 6 + D1) — unproven without D1 env
Prisma 6 generates SQL migrations against the local SQLite datasource. Whether those SQL files apply cleanly to D1 is **not verified** in this environment. Documented path:
1. `npx prisma migrate dev` (local SQLite) → SQL in `prisma/migrations`.
2. Apply to D1 via `npx wrangler d1 migrations apply <DB_NAME>`.

Do not assume `prisma migrate dev` output is D1-ready without testing; D1 has SQLite dialect differences and limits. Proof required in a D1 environment.

Docs:
- https://developers.cloudflare.com/d1/get-started/
- https://www.prisma.io/docs/orm/prisma-migrate

## Transactions: Prisma adapter vs Cloudflare DB.batch()
- **Prisma D1 adapter**: does not support interactive/multi-statement transactions (`$transaction` interactive form). Sequential writes are not atomic.
- **Cloudflare `DB.batch()`**: D1's native batch API provides atomicity for a list of prepared statements, but it is a Cloudflare API, not exposed through Prisma. Mixing requires bypassing Prisma for those operations.

Impact on OLXEX:
- `src/app/api/ads/route.ts` ad creation — single write; OK.
- `src/app/api/ads/[id]/route.ts` delete (ad + favorites) — needs cascade at DB level (`onDelete: Cascade` on Favorite→Ad) or sequential deletes; not atomic via Prisma adapter.
- `src/app/api/favorites/route.ts` toggle — findUnique + delete/create; race-prone; redesign as idempotent upsert/delete or use `DB.batch()`.
- `src/app/api/register/route.ts` — single create; OK.

Operations requiring redesign: favorite toggle (idempotency or batch), ad delete (cascade or batch).

## Risks & constraints
- Preview status: adapter behavior may change.
- No interactive transactions; redesign needed for multi-write consistency.
- D1 query/batch size limits; listings already paginate (take 40).
- Local dev uses SQLite file; D1 parity only testable via `wrangler dev` + D1 (local or remote).
- Prisma client bundle size for Workers.
- Node.js compat (`nodejs_compat`) still required for bcrypt/bcryptjs (potential future replacement with Web Crypto — out of scope).

## Safe migration plan (phased) — not started
Phase A: Add `@prisma/adapter-d1@6.19.3` (version-matched), update `src/lib/prisma.ts` to support adapter factory (guarded by env). Keep SQLite default.
Phase B: Generate migrations; test locally with `wrangler dev` + D1.
Phase C: Integration tests against D1 for ads/favorites/auth.
Phase D: Only after all tests pass, consider staging D1.

## Proof-of-compat tests (to run when D1 env available)
- `npx prisma generate` succeeds with adapter.
- `wrangler dev` boots Worker with D1 binding.
- CRUD smoke tests: register, login, create ad, favorite toggle, delete ad, cross-user authorization.
- Verify no Prisma engine binary in Worker bundle (adapter mode).
- Verify transaction-dependent paths (favorite toggle, ad delete) either pass or are explicitly redesigned.

## Points that CANNOT be proven without a D1 environment
1. Whether `@prisma/adapter-d1@6.19.3` installs and type-checks cleanly with this project's `@prisma/client@6.19.3`.
2. Whether Prisma-generated SQL migrations apply to D1 without errors (dialect/limit differences).
3. Whether `experimental.adapter = true` is accepted by `prisma.config.ts` in 6.19.3 without breaking `prisma migrate dev`.
4. Whether the Worker bundle builds and runs with `PrismaD1(env.DB)` under OpenNext.
5. Whether interactive `$transaction` failures manifest at runtime (docs state unsupported, but OLXEX-specific paths untested).
6. Whether bcrypt/bcryptjs runs under `nodejs_compat` in the D1 Worker runtime.
7. Performance/size characteristics of Prisma client in the Worker.

## Decision
Do NOT start implementation until this report is reviewed and approved. No files were modified; no Cloudflare resources created; no deploy.
