# Phase 1 — Prisma schema & migrations

## Prompt

> Read the guide (`IMPLEMENTATION_PLAN.md`) and implement Phase 1 of the project:
> **Phase 1 — Prisma schema & migrations.** Define all models with the
> `LifecycleStatus` and status enums. Run the first migration. Add a Prisma
> service module in Nest.

## What was done

- Installed `prisma` + `@prisma/client` (pinned to **6.19.3** via a pnpm
  `overrides` block — Prisma 7 dropped `url` from the schema datasource and
  requires a `prisma.config.ts` + driver adapter, which is non-idiomatic for
  this take-home) and `@nestjs/config` in `apps/api`.
- Wrote `prisma/schema.prisma` with 8 models (`Customer`, `Admin`,
  `Verification`, `Document`, `Consent`, `Wallet`, `Beneficiary`,
  `Transaction`) and the enums (`LifecycleStatus`, `KycStatus`,
  `ConsentSummary`, `ConsentType`, `VerificationStatus`, `DocumentType`,
  `WalletStatus`, `TxnType`, `TxnDirection`, `TxnStatus`).
  - Money stored as `Int` minor units (`balanceMinor`, `amountMinor`,
    `feesMinor`) + `currency` + `scale` — never floats.
  - `Consent` is unique on `(customerId, type)`; consent state is tracked
    separately from `lifecycleStatus`.
  - `Wallet` carries `walletId`, `accountId`, and `customerId`; `Beneficiary`
    and `Transaction` relate via the unique `accountId`.
- Added `PrismaModule` (`@Global`) + `PrismaService` (`extends PrismaClient`,
  `$connect` on init) and wired `ConfigModule.forRoot({ isGlobal: true,
  envFilePath: ['../../.env', '.env'] })` + `PrismaModule` into `AppModule`.
- Added root scripts: `prisma:generate`, `prisma:migrate`, `prisma:studio`.
- Ran the first migration: `prisma/migrations/20260608221250_init`.

## Verification

- `pnpm db:up` → Postgres healthy.
- `pnpm prisma:migrate --name init` → migration applied, all 8 tables created,
  `Consent_customerId_type_key` unique constraint present.
- `pnpm dev:api` → Nest boots, `PrismaService.$connect()` succeeds, and
  `GET http://localhost:3333/health` returns `{ status: 'ok' }`.
