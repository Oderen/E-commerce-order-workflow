# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project Status

This repository is the implementation of the assessment described in `docs/task.md` — the full spec
(business requirements, constraints, and deliverables) for building an **Orders module** on top of an
existing e-commerce project with customer and product management. The other files in `docs/` are the
assessment's required deliverables (setup instructions, architecture overview, technical
decisions/assumptions, AI-usage log, testing strategy, technology justification) — see `README.md` for
the full list and what each one maps to.

- `backend/` implements the full order lifecycle on Express 5 + TypeORM + PostgreSQL: browsing products,
  creating an order against a customer email (with coupon + VAT pricing), a priced order review
  (`/orders/quote`), simulated payment, a scheduled payment-expiry sweep, order-confirmation/refund email
  notifications (outbox pattern, simulated send), and refunds.
- `frontend/` is a React Router + Zustand SPA (Vite + React 19) covering the customer-facing flow: browse
  products, sign in by email, build a cart, review/checkout, and view order history/detail.

## File Access

`permissions.deny` in `.claude/settings.json` is the single source of truth for what must never be read: `.env*`, `*.log`, `node_modules/` and `dist/`. The harness blocks those calls, and that enforcement also applies to subagents — there is no separate ignore file to keep in sync.

`permissions.deny` also blocks a few `Bash` spellings directly (`cat .env*`, `rm -rf *`, `git push *`,
`npm publish *`), but those globs only catch the obvious forms. Don't route around the deny list with
`Bash` (`cat`, `sed`, `awk`, `grep`) either: treat secrets and build output as off-limits regardless of
the tool, even when a file is referenced directly or seems relevant. `.claude/hooks/guard-bash.sh` is
what actually covers the remaining spellings — see `## Hooks` below.

## Repository Layout

- `backend/` — Express 5 + TypeScript + TypeORM/PostgreSQL. See `## Backend` below.
- `frontend/` — React + TypeScript SPA, Vite-scaffolded. See `## Frontend` below.
- `docs/` — assessment deliverables: `task.md` (brief), `project-setup.md`, `general-user-flow.md`,
  `high-level-architecture-overview.md`, `technology-justification.md`, `notes-and-comments.md`,
  `testing-strategy.md`, `ai-usage-description.md`, plus an `images/` folder. `README.md` links each one
  to its `task.md` deliverable number.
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
  customer/product data from `docs/task.md` §6).

### Architecture

Layering, per module, under `src/modules/<feature>/`:

```
<feature>.routes.ts       Express Router — path + validator chain + handler wiring only
<feature>.controller.ts   parses req → calls service → maps result → sends response
<feature>.service.ts      business logic, orchestrates repositories; houses simple TypeORM queries directly
<feature>.repository.ts   *Complex*QueryRepository class — only for query-builder/raw-SQL/multi-join queries
<feature>.validators.ts   Zod schemas
helpers/                  pure functions: DTO mappers, state-transition/eligibility logic, pricing
types/                    one file per service-level DTO/type
jobs/                     scheduler-job registration (wraps a service call, called from server.ts)
```

Query placement is governed per-module by `.claude/rules/{orders,products,customers}.md` (all three say
the same thing): simple `find`/`findOne`/`save` queries go straight in the module's `.service.ts`; only
query-builder/raw-SQL/multi-table/aggregation queries get a dedicated `*ComplexQueryRepository` class in
`<feature>.repository.ts` — and if a module has no complex queries, it has no repository file at all
(the `customers` module currently has no service of its own — see that rule file for where shared
customer queries belong instead).

Cross-cutting code lives under `src/common/` (`config`, `errors`, `middlewares`, `types`, `utils`) and
`src/database/` (`entities`, `migrations`, `seeds`, `data-source.ts`) — not per-module. Entities currently
modeled: `customer`, `product`, `price-list`, `discount-coupon`, `order`, `order-item`,
`email-notification`.

Current modules: `products` (read-only catalog), `orders` (quote, create, list, get-by-id, simulate
payment, refund), `notifications` (order-confirmation/refund emails via an outbox table, simulated
send/failure, retry with backoff), `scheduler` (a tiny domain-free interval-job runner — jobs register via
`registerJob()` before `scheduler.start()`; each runs on its own `unref()`'d timer and guards against
overlapping runs). `src/modules/orders/helpers/pricing/` is a **pure** sub-package (no Express, no
TypeORM, no logger — `price-order.ts`, `vat-rates.ts`, `apply-percentage.ts`, `apply-rate-bps.ts`) so
VAT/discount/rounding rules are unit-testable in isolation; `resolve-coupon.helper.ts` and
`payment-transitions.ts`/`payment-expiry.ts` are similarly pure. `POST /orders/quote` and `POST /orders`
share the same `resolveOrder()` → `priceOrder()` path in `orders.service.ts` (quote skips row locking and
persistence) so a reviewed order can never price differently than the order actually created.

Order lifecycle: `pending` orders carry a `paymentExpiresAt` (now + `ORDER_PAYMENT_TTL_MINUTES`); the
`expire-orders.job.ts` sweep (interval `ORDER_EXPIRY_SWEEP_INTERVAL_MS`, enable via
`ORDER_EXPIRY_SWEEP_ENABLED`) claims due orders one at a time via `FOR UPDATE SKIP LOCKED` raw SQL
(`orderComplexQueryRepository.claimNextDueOrderId`) and expires them inside their own transaction.
Simulated payment (`POST /orders/:id/payments`) and refund (`POST /orders/:id/refunds`) both take a
pessimistic row lock, re-check the expiry window / payable-or-refundable state via
`helpers/payment-transitions.ts`, and — on a paid or refunded outcome — enqueue an email via
`emailNotificationService` inside the same transaction. `send-pending-emails.job.ts` (interval
`EMAIL_SEND_INTERVAL_MS`) later drains that outbox with simulated failure (`EMAIL_SIMULATED_FAILURE_RATE`)
and retry/backoff (`EMAIL_OUTBOX_MAX_ATTEMPTS`, `EMAIL_OUTBOX_RETRY_BASE_DELAY_MS`).

Request flow: `src/index.ts` → `src/server.ts` (initializes `AppDataSource`, registers the expire-orders
and send-pending-emails jobs, starts the `scheduler`, starts the HTTP server, wires graceful shutdown on
`SIGTERM`/`SIGINT` — which also stops the scheduler — and crash handlers) → `src/app.ts` (`createApp()`:
CORS, JSON body parsing, request-logger middleware, `/health` and `/metrics` endpoints, mounts
`productsRouter` at `/products` and `ordersRouter` at `/orders` directly — there is no `/api` prefix or
combined router — then 404 and error-handler middleware last).

Errors: all domain errors extend `src/common/errors/custom-error.ts` (`CustomError` — carries a status
code and `serializeErrors(): {message, field?}[]`), one file per error type, no barrel/index — follow that
convention for new error types. `validate.middleware.ts` exports `validateBody`/`validateQuery`/
`validateParams`, each turning a Zod schema's `safeParse` failure into a `RequestValidationError`.
`error-handler.middleware.ts` (mounted last in `app.ts`) is the single place that turns any `CustomError`
into a response.

Config/observability: `src/common/config/env.ts` validates all env vars eagerly via Zod at import time and
`process.exit(1)`s on failure — add new env vars there, not via ad-hoc `process.env` reads. `logger.ts`
(winston, JSON) and `metrics.ts` (`prom-client`, scraped at `/metrics`) are the only logging/metrics entry
points; order-payment-attempt and order-refund counters live in `metrics.ts` and are incremented from
`orders.service.ts`.

Money/pricing conventions: all amounts are integer minor units; VAT rates are stored as basis points and
snapshotted onto the order at creation time; `Order`/`OrderItem` snapshot customer/product fields
(currency, delivery country, unit price, coupon details) that could change after the fact, rather than
joining live for history; PKs are app-generated UUIDs (`node:crypto.randomUUID()`) to avoid depending on
Postgres `uuid-ossp`/`pgcrypto` extensions.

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

### Architecture

Routing (`react-router-dom`, `src/App.tsx`): a single `createBrowserRouter` tree under a shared
`AppLayout`. `/` redirects to `/products`; `/checkout` and `/orders` are gated behind `RequireCustomer`
(redirects to `/sign-in` when no customer is in session); `/orders/:id` is reachable without sign-in.
`AppBootstrap` wraps the router and runs app-start setup (e.g. restoring session) before rendering routes.

State (`zustand`, `src/stores/`): `customer.store.ts` holds the signed-in customer (looked up by email, no
auth/passwords — per `docs/task.md`); `cart.store.ts` holds cart line items, with `cart-selectors.ts` for
derived totals; `session.actions.ts` composes cross-store actions (e.g. sign-in + cart reconciliation).
Prefer adding to an existing store/selector over introducing a new state layer.

API layer (`src/api/`): one file per backend resource (`products.ts`, `customers.ts`, `orders.ts`) plus a
shared `client.ts` (fetch wrapper, base URL from `src/lib/env.ts`) and `api-error.ts` (typed error
mapping). Data fetching goes through the `use-async-resource`/`use-action` hooks in `src/hooks/`
(`use-products.ts`, `use-orders.ts`, `use-order.ts` build on these) rather than ad-hoc `useEffect` fetches.

`src/features/<domain>/` holds pure, UI-free domain logic (`build-order-request.ts`,
`product-pricing.ts`, and the `order-not-payable`/`order-not-refundable`/`unsupported-delivery-country`
error-shape guards) — mirrors the backend's "pure helpers, no framework" convention. `src/lib/` holds
cross-cutting utilities (`money.ts`, `dates.ts`, `labels.ts`, `status-badge.ts`, `constants.ts`, `env.ts`).
`src/types/` holds `api.ts` (response DTO shapes, kept in sync with the backend's `*-dto.type.ts` files by
hand) and `enums.ts`.

Notes:

- React 19 with the React Compiler enabled via Babel (`babel-plugin-react-compiler` in `vite.config.ts`) — avoid
  manual `useMemo`/`useCallback` micro-optimizations the compiler already handles, and be aware compiler
  violations (e.g. breaking rules of hooks) can affect optimization, not just correctness.
  `react/rules-of-hooks` is enforced as an oxlint error.
- No Tailwind or component/UI library — this build is a deliberately minimal, unstyled-first UI (plain
  CSS in `src/index.css`); don't introduce a CSS/UI framework without checking with the user first.
- Linting is via **oxlint**, not ESLint — config is `.oxlintrc.json`, not `.eslintrc`.
- Formatting is Prettier, configured repo-wide in `.prettierrc.json`: double quotes, semicolons,
  trailing commas, `printWidth` 100, 2-space indent, LF. Don't hand-format against it — the
  `format-and-lint.sh` hook reformats every file you write anyway (see `## Hooks`).
- TypeScript config uses bundler module resolution, `verbatimModuleSyntax`, and `noUnusedLocals`/
  `noUnusedParameters`/`noFallthroughCasesInSwitch` as lint-level strictness — unused code or non-explicit
  type-only imports will fail `tsc -b`. Relative imports use explicit `.js` extensions (bundler resolution
  + verbatim module syntax), matching the backend's ESM import style.
- No test runner is installed on the frontend yet.

## Code Writing Rules

`.claude/rules/` holds the repo's code-writing standards, each scoped by a `paths:` frontmatter glob —
read the ones matching the files you're about to touch before editing, since they take precedence over
general conventions and over your defaults:

- `orchestration.md` — the subagent pipeline (see `## Subagent Pipeline` below); unscoped, always applies.
- `orders.md`, `products.md`, `customers.md` — per-module query-placement conventions (simple queries in
  the service, complex queries in a `*ComplexQueryRepository`; no placeholder repository files) — see
  `### Architecture` under `## Backend` for the summary.

If a rule conflicts with an explicit user instruction, the user wins — say which rule you're departing
from. Subagents don't inherit `CLAUDE.md`, so when delegating backend or frontend work, restate the
relevant conventions (including the applicable rule file's contents) in the subagent's prompt.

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
