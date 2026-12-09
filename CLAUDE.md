# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project Status

This repository is the implementation of the assessment described in `task.md` — the full spec (business
requirements, constraints, and deliverables) for building an **Orders module** on top of an existing
e-commerce project with customer and product management.

- `backend/` implements order **creation and pricing** (`task.md` §7.1): browsing products, creating an
  order against a customer email, applying a discount coupon, VAT, and a priced order review — on
  Express 5 + TypeORM + PostgreSQL. Payments, the 10-minute expiry job, confirmation emails, and refunds
  (`task.md` §7.2–§7.4) are **not implemented yet**.
- `frontend/` is still an unmodified Vite + React + TypeScript scaffold — no app-specific code exists yet.
- Design/architecture decisions for the implemented slice are written up in
  `docs/order-creation-design.md` (produced by the `architector` subagent); the original delivery plan is
  in `.claude/plan/order-creation-plan.md`. Read these before extending the Orders module so new work
  matches existing decisions (e.g. money-as-integer-minor-units, server-side price resolution, snapshot
  columns on `Order`/`OrderItem`) instead of re-deciding them.

## File Access

`permissions.deny` in `.claude/settings.json` is the single source of truth for what must never be read: `.env*`, `*.log`, `node_modules/` and `dist/`. The harness blocks those calls, and that enforcement also applies to subagents — there is no separate ignore file to keep in sync.

`permissions.deny` also blocks a few `Bash` spellings directly (`cat .env*`, `rm -rf *`, `git push *`,
`npm publish *`), but those globs only catch the obvious forms. Don't route around the deny list with
`Bash` (`cat`, `sed`, `awk`, `grep`) either: treat secrets and build output as off-limits regardless of
the tool, even when a file is referenced directly or seems relevant. `.claude/hooks/guard-bash.sh` is
what actually covers the remaining spellings — see `## Hooks` below.

## Repository Layout

- `backend/` — Express 5 + TypeScript + TypeORM/PostgreSQL. See `## Backend` below.
- `frontend/` — React + TypeScript app, scaffolded with Vite; no Orders UI yet.
- `task.md` — the assessment brief; authoritative source for business requirements and deliverables.
- `docs/order-creation-design.md` — architecture/design doc for the order-creation slice.
- `.claude/plan/order-creation-plan.md` — the delivery plan this slice was implemented against.
- `docker-compose.yml` — local PostgreSQL 17 (`e_commerce` DB) plus a `server` service building
  `backend/Dockerfile` (dev target runs `npm run debug`, i.e. `tsx watch --inspect`); mounts `./backend`
  into the container and exposes `3000` (app) and `9229` (debugger).
- `claude.Dockerfile`, `init-firewall.sh` — devcontainer image and network-egress allowlist for this sandbox
  (GitHub + npm registries by default); not part of the application.

## Backend

Commands (run from `backend/`):

- `npm run dev` — `tsx watch src/index.ts`.
- `npm run debug` — same, with `--inspect=0.0.0.0:9229` (used by `docker-compose.yml`).
- `npm run build` / `npm start` — `tsc -b` then `node dist/index.js`.
- `npm run typecheck` — `tsc --noEmit`.
- `npm run lint` — oxlint.
- `npm run format` / `npm run format:check` — Prettier write / check.
- `npm test` / `npm run test:watch` — Vitest (unit tests only; no DB needed — see `vitest.config.ts`, which
  injects `PORT`/`LOG_LEVEL`/`NODE_ENV` so importing `src/common/config/env.ts` doesn't need a real `.env`).
  Run a single file with `npx vitest run path/to/file.test.ts`.
- `npm run migration:generate` / `migration:create` / `migration:run` / `migration:revert` — TypeORM CLI
  (`typeorm-ts-node-esm`) against `src/database/data-source.ts`. `synchronize` is disabled; all schema
  changes go through migrations in `src/database/migrations/`.
- `npm run seed` — runs `src/database/seeds/run-seed.ts` against `seed-data.ts` fixtures (existing
  customer/product data from `task.md` §6).

### Architecture

Layering, per module, under `src/modules/<feature>/`:

```
<feature>.routes.ts       Express Router — path + validator chain + handler wiring only
<feature>.controller.ts   parses req → calls service → maps result → sends response
<feature>.service.ts      business logic, orchestrates repositories
<feature>.repository.ts   TypeORM queries, nothing else
<feature>.mapper.ts        entity/domain → response DTO
<feature>.validators.ts    Zod schemas
<feature>.types.ts         service-level DTOs (where present)
```

Cross-cutting code lives under `src/common/` (`config`, `errors`, `middlewares`, `types`) and
`src/database/` (`entities`, `migrations`, `seeds`, `data-source.ts`) — not per-module.

Current modules: `src/modules/products/` (read-only catalog) and `src/modules/orders/` (quote + create +
list + get-by-id). `src/modules/orders/pricing/` is a **pure** sub-package (no Express, no TypeORM, no
logger — `money.ts`, `vat-rates.ts`, `order-pricing.ts`) so VAT/discount/rounding rules are unit-testable
in isolation; `coupon-eligibility.ts` is similarly pure. `/quote` and `POST /orders` share this same
pricing code path so a reviewed order can never price differently than the order actually created.

Request flow: `src/index.ts` → `src/server.ts` (initializes `AppDataSource`, starts the HTTP server, wires
graceful shutdown on `SIGTERM`/`SIGINT` and crash handlers) → `src/app.ts` (`createApp()`: JSON body
parsing, request-logger middleware, `/health` and `/metrics` endpoints, mounts `src/routes/index.ts` at
`/api`, then 404 and error-handler middleware last).

Errors: all domain errors extend `src/common/errors/custom-error.ts` (`CustomError` — carries a status
code and `serializeErrors(): {message, field?}[]`), one file per error type, no barrel/index — follow that
convention for new error types. `validate.middleware.ts` exports `validateBody`/`validateQuery`/
`validateParams`, each turning a Zod schema's `safeParse` failure into a `RequestValidationError`.
`error-handler.middleware.ts` (mounted last in `app.ts`) is the single place that turns any `CustomError`
into a response.

Config/observability: `src/common/config/env.ts` validates all env vars eagerly via Zod at import time and
`process.exit(1)`s on failure — add new env vars there, not via ad-hoc `process.env` reads. `logger.ts`
(winston, JSON) and `metrics.ts` (`prom-client`, scraped at `/metrics`) are the only logging/metrics
entry points.

Money/pricing conventions (see `docs/order-creation-design.md` §0 for the full rationale): all amounts are
integer minor units; VAT rates are stored as basis points and snapshotted onto the order at creation time;
`Order`/`OrderItem` snapshot customer/product fields (currency, delivery country, unit price, coupon
details) that could change after the fact, rather than joining live for history; PKs are app-generated
UUIDs (`node:crypto.randomUUID()`) to avoid depending on Postgres `uuid-ossp`/`pgcrypto` extensions.

`tsconfig.json` has `emitDecoratorMetadata: false` deliberately (see inline comment) — TypeORM entities
must keep every `@Column()`/relation decorator's type fully explicit; don't rely on implicit
`design:type` metadata.

## Frontend

Commands (run from `frontend/`):

- `npm run dev` — start Vite dev server.
- `npm run build` — type-check (`tsc -b`) then production build.
- `npm run lint` — run oxlint.
- `npm run format` / `npm run format:check` — Prettier write / check.
- `npm run preview` — preview a production build.

Notes:

- React 19 with the React Compiler enabled via Babel (`babel-plugin-react-compiler` in `vite.config.ts`) — avoid
  manual `useMemo`/`useCallback` micro-optimizations the compiler already handles, and be aware compiler
  violations (e.g. breaking rules of hooks) can affect optimization, not just correctness.
  `react/rules-of-hooks` is enforced as an oxlint error.
- Linting is via **oxlint**, not ESLint — config is `.oxlintrc.json`, not `.eslintrc`.
- Formatting is Prettier, configured repo-wide in `.prettierrc.json`: double quotes, semicolons,
  trailing commas, `printWidth` 100, 2-space indent, LF. Don't hand-format against it — the
  `format-and-lint.sh` hook reformats every file you write anyway (see `## Hooks`).
- TypeScript config uses bundler module resolution, `verbatimModuleSyntax`, and `noUnusedLocals`/
  `noUnusedParameters`/`noFallthroughCasesInSwitch` as lint-level strictness — unused code or non-explicit
  type-only imports will fail `tsc -b`.
- No test runner, router, or state-management library is installed yet; these will need to be chosen as the
  Orders UI is built.

## Code Writing Rules

`.claude/rules/` holds the repo's code-writing standards, each scoped by a `paths:` frontmatter glob.
Currently only `.claude/rules/orchestration.md` (the subagent pipeline, see below) exists — no
backend- or frontend-specific rule files have been added yet. If one is added later, read it before
touching files its `paths:` glob matches; it takes precedence over general conventions and over your
defaults. If a rule conflicts with an explicit user instruction, the user wins — say which rule you're
departing from. Subagents don't inherit `CLAUDE.md`, so when delegating backend or frontend work, restate
the relevant conventions (from this file and/or `docs/order-creation-design.md`) in the subagent's prompt.

## Subagent Pipeline

See `.claude/rules/orchestration.md` for the architector → coder → reviewer pipeline and its rules.

## Hooks

Configured in `.claude/settings.json`, scripts in `.claude/hooks/`. Review or disable them with `/hooks`.

- `guard-bash.sh` (`PreToolUse`/`Bash`) — denies shell access to `.env*`, credentials and keys outright,
  and denies _reads_ of `*.log`, `node_modules/`, `dist/`. Also catches `git push` / `npm publish`
  spellings the permission globs miss (e.g. `git -C . push`). `.env.example` stays readable.
- `guard-subagent-prompt.sh` (`PreToolUse`/`Agent`) — subagents don't inherit this file, so a spawn whose
  prompt doesn't restate the secrets ban is denied.
- `format-and-lint.sh` (`PostToolUse`/`Write`|`Edit`) — runs `prettier --write` on the file you just
  touched, then lints it with oxlint and returns any findings to you. Formatting is applied silently, so
  the file on disk may differ from what you wrote; oxlint findings come back as context to act on. Both
  run via `npx --no-install`, so a workspace without local `prettier`/`oxlint` is skipped rather than
  triggering a network fetch.
- `guard-changelog.sh` (`Stop`) — blocks ending a turn that changed source files without touching
  `CHANGELOG.md`.
- `UserPromptSubmit` — appends each prompt to `tmp/ai-usage-log.md` (gitignored) for the `task.md` §8.7
  deliverable.
