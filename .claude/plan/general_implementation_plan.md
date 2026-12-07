# Orders Module — Implementation Plan

## Context

`task.md` is the Fena full-stack assessment. We join a fictional e-commerce project where customer and
product management already exist, and must design + build the **Orders module**: browsing products,
creating orders tied to an existing customer email, coupon/VAT/total calculation, simulated payments with
automatic 10-minute expiry, an order confirmation email that cannot block or break payment, full refunds,
and order management screens. Deliverables (§8) include not just code but an architecture diagram, written
technical decisions and assumptions, automated tests, and a production-readiness note.

The grading emphasis (§1, §5) is explicitly on **judgement**: spotting the gaps the PM left, making and
documenting defensible assumptions, and designing for a multi-instance production environment even though
it runs locally. So the deliverable is as much the reasoning as the running app.

Starting state, as actually found in the repo (CLAUDE.md is stale and says `backend/` is empty):

- `backend/` — Express 5 + TypeScript skeleton: `src/app.ts` (`createApp()` with only `/health`) and
  `src/index.ts` (listen). Deps are just `express`. **No** database client, validation library, logger,
  or test runner.
- `frontend/` — bare Vite + React 19 scaffold (`App.tsx`, `main.tsx`, CSS, a hero image). **No** router,
  styling system, data-fetching layer, or state library.
- **No seed data exists** anywhere in the repo, despite §6 saying customers and products "are provided".
  We author it (confirmed with the user).
- Formatting/linting are repo-wide and hook-enforced (Prettier via `.prettierrc.json`, oxlint). A `Stop`
  hook blocks ending a turn that changed source without touching `CHANGELOG.md`.
- Code standards live in `.claude/rules/backend.md` (layering, Zod validation at the boundary, `AppError`
  + central error middleware, app/server split, no `console.log`, graceful shutdown) and
  `.claude/rules/react.md` (named exports, `interface <Name>Props`, no `React.FC`, server state in
  TanStack Query and never in `useEffect`, ~150-line component ceiling).

**Sandbox constraint, stated up front:** the dev container has no Docker, no `psql`, and no Redis, and Node
is 20.20 (so `node:sqlite` is unavailable). The user has chosen PostgreSQL. Therefore **anything requiring
a live Postgres cannot be executed or verified in the sandbox** — typecheck, lint, and pure-unit tests run
there; migrations, seeding, integration tests, and the end-to-end flow must be run by the user on a machine
with Docker. The plan is sequenced so that as much logic as possible is covered by database-free unit
tests, and every slice ends with an explicit "user verifies" command list.

---

## Step 0 — Technology decisions (explicit, do this first)

The user asked for this to be its own plan point rather than assumed. Run the **architector** subagent to
produce a short written decision record for each choice below, then bring it back for approval before any
code is written. PostgreSQL is already decided and not up for debate; everything else is a genuine
question the architector should answer with a recommendation and a one-paragraph justification.

Open choices to resolve:

1. **DB access layer** — Drizzle vs Prisma vs `pg` + hand-written SQL. Weigh: Prisma downloads engine
   binaries from a non-npm host, which the sandbox firewall may block; Drizzle is plain npm and emits
   SQL we control (matters for `FOR UPDATE SKIP LOCKED`, below). Must support explicit transactions and
   row-level locking — a layer that hides those is disqualifying for this task.
2. **Background jobs / queue** — Redis + BullMQ vs a Postgres-table queue drained with
   `FOR UPDATE SKIP LOCKED`. The Postgres option adds no new infrastructure component and still
   demonstrates real multi-instance safe job claiming; BullMQ is more conventional but pulls in Redis.
   Decide, and document the production swap either way.
3. **Migrations** — tool-generated vs checked-in SQL files, and how seeding is wired (`npm run db:seed`).
4. **Validation** — Zod is effectively mandated by `.claude/rules/backend.md` §2; confirm version and
   style (shared schemas vs per-boundary).
5. **Logging** — structured logger with request/correlation IDs (`.claude/rules/backend.md` §4 forbids
   `console.log`; note `src/index.ts` currently violates this and must be fixed).
6. **Test runner** — Vitest (+ Supertest for HTTP) vs `node:test`. Needs to support unit tests with no DB
   and integration tests against a real Postgres, selectable separately.
7. **Local orchestration** — `docker-compose.yml` for Postgres (+ Redis only if chosen in #2), and whether
   the app itself is containerised or run on the host against containerised dependencies.
8. **Frontend libraries** — already settled by the user's stack preference: Tailwind, Zustand (cart),
   TanStack Query (server state), React Router. Architector only confirms versions and the Tailwind v4
   Vite plugin wiring, and must respect the React Compiler note in CLAUDE.md (no manual
   `useMemo`/`useCallback` micro-optimisation).

Output: `docs/decisions.md` seeded with these, which later grows into the §8.4 deliverable.

---

## The domain reasoning that actually earns the marks

This is the substance of the assessment — the rules below are derived from the data structures in §6.1/§6.2
and the gaps in §7. These must be settled during Step 0/Slice 1 and written into `docs/decisions.md` as
numbered assumptions, because §7 genuinely does not specify them.

**Currency and country are properties of the customer, not user input.** `customer.orderCurrency` and
`customer.deliveryCountry` drive the order. A product whose `priceList` lacks the customer's currency
(`gbpMinor`/`eurMinor` are both optional) is **not purchasable by that customer** — surface this in the
catalogue rather than failing at checkout.

**Money is integer minor units end to end.** No floats anywhere. Prices in §6.2 exclude VAT, so the order
is built net → discount → VAT → gross. Rounding is applied once per line at a documented point (half-up),
and the order total is the sum of rounded lines, so the displayed lines always sum to the displayed total.

**VAT** is the standard rate of the delivery country: GB 20%, IE 23%. Hardcoded in a rates table with a
comment that production needs effective-dated rates and a tax service; §7.1 explicitly scopes us to the
standard rate for all products.

**Coupon eligibility** has conditions that §7.1 does not spell out: the coupon must belong to that customer
(`customer.discountCoupons`), `expired` must be false, and if `category` is non-null it applies **only to
the net subtotal of lines in that category** (a `null` category applies to the whole net subtotal).
Assumption: **one coupon per order**. The discount is applied to the net amount **before** VAT, and VAT is
then charged on the discounted net — the correct treatment and worth stating explicitly.

**Prices and the coupon are snapshotted onto the order at creation.** Order lines store the unit price
charged, and the order stores the discount percentage applied. Later catalogue price edits must never
retroactively change an existing order.

**Stock.** `inStock` combined with `allowSellingWhenOutOfStock` means an order is accepted if stock
suffices **or** the product permits overselling. Stock is decremented at order creation (a reservation,
inside the same transaction as the insert, with the product rows locked) and **restored on expiry,
cancellation, and refund**. This is the main concurrency scenario: two customers racing for the last unit
must not both succeed, which is what the row locking and the integration test exist to prove.

**Two status fields, not one** — §7.5 asks to display "order and payment statuses" separately. Proposed:
`orderStatus` ∈ `pending | confirmed | cancelled | expired | refunded`, `paymentStatus` ∈
`pending | paid | failed | expired | refunded`. A **failed payment attempt does not kill the order** — the
customer may retry until the 10-minute window closes (an assumption §7.2 leaves open). Payment attempts
are recorded in their own table so the history is visible.

**Expiry (§7.2) must be server-driven and restart-safe.** A job is enqueued at creation with a 10-minute
delay, executed by a **separate worker process**, never by an in-process `setTimeout` (lost on restart) and
never on request. The transition is **idempotent and conditional** — it only fires if the order is still
unpaid, so it can never clobber a payment that landed at 9:59. A periodic **sweeper** catches orders whose
job was lost to a crash, which is what makes the "application restarts may occur" requirement in §5 real
rather than claimed.

**Confirmation email (§7.3) uses the transactional outbox pattern.** The payment transaction writes the
order state change _and_ an outbox row atomically; the worker drains it afterwards. This satisfies all
three requirements in one mechanism: email never delays payment (different process), email failure cannot
affect payment (committed separately), and notifications survive temporary failures (retry with
exponential backoff, capped attempts, then a dead-letter state). Delivery is simulated by a transport that
writes rendered emails to disk/DB, exposed at a dev endpoint so the behaviour is demonstrable — §5 asks
that simulated components still demonstrate their intended behaviour.

**Refunds (§7.4)** are full-only, allowed only from `paid`, idempotent, simulated, and restock the items.

**Idempotency keys** on order creation and payment so a retried request cannot double-charge or
double-create — the HTTP-level counterpart to the job idempotency above.

---

## Slices

Each slice runs the repo's pipeline per `.claude/rules/orchestration.md`: **architector → user approves →
coder → user approves → reviewer → user approves**. Subagents do not inherit `CLAUDE.md`, so every spawn
prompt must point at the relevant rule file (`.claude/rules/backend.md` or `react.md`) **and restate the
secrets ban** (`.env*`, `*.log`, `node_modules/`, `dist/` are off-limits via any tool) — the
`guard-subagent-prompt.sh` hook denies the spawn otherwise.

### Slice 1 — Foundation: schema, domain, pricing engine

- `docker-compose.yml` (Postgres), `backend/.env.example`, Zod-validated config module.
- Migrations + schema: `customers`, `products`, `discount_coupons`, `orders`, `order_items`,
  `payment_attempts`, `refunds`, `jobs`/`outbox`, `idempotency_keys`.
- Seed script with deliberately edge-case-rich dummy data: a GB/GBP and an IE/EUR customer; an expired
  coupon; a `furniture`-scoped coupon and a `null`-category one; a product with `inStock: 0` and
  `allowSellingWhenOutOfStock: true`; another out of stock without it; a product priced in only one
  currency; a `null`-category product.
- **Pure pricing engine** (`backend/src/modules/orders/pricing.ts`) — net subtotal, coupon application,
  per-country VAT, rounding, totals. No I/O, so it is fully unit-testable in the sandbox.
- Cross-cutting lib: `AppError` hierarchy, central error middleware registered last in `app.ts`, request-id
  middleware, structured logger. Rename `src/index.ts` → `src/server.ts` per `.claude/rules/backend.md` §4
  and drop its `console.log`.
- Tests: pricing engine unit tests as a table of cases, including every coupon-eligibility branch and the
  rounding boundaries.

### Slice 2 — Catalogue + order creation

- `GET /api/products` (flags per-customer purchasability when an email is supplied),
  `POST /api/orders/quote` (totals without persisting — backs the §7.1 "review your order" requirement),
  `POST /api/orders`, `GET /api/orders?email=`, `GET /api/orders/:id`.
- Routes → controller → service → repository layering exactly as the backend rule describes; Zod schemas
  at the boundary; unknown email → 404 with a clear code (§7.1).
- Transactional creation: lock product rows, validate stock, decrement, insert order + items, enqueue the
  expiry job, write the idempotency record — one transaction.
- Tests: Supertest integration over creation validation, unknown email, coupon ineligibility, currency
  mismatch, and the concurrent last-unit race.

### Slice 3 — Payments + expiry worker

- `POST /api/orders/:id/payments` with `{ outcome: "success" | "failure" }` to simulate both (§7.2).
- `backend/src/worker.ts` as a second entrypoint (`npm run worker`): claims jobs with `SKIP LOCKED`,
  handles `order.expire`, runs the sweeper on an interval, graceful `SIGTERM`/`SIGINT` shutdown.
- Tests: pay-success transitions, pay-failure leaves the order payable, retry after failure succeeds,
  expiry job is idempotent and refuses to expire a paid order, sweeper picks up an orphaned order, stock is
  restored on expiry.

### Slice 4 — Confirmation email outbox

- Outbox write inside the payment transaction; worker handler renders the order confirmation and hands it
  to a simulated transport (file/DB), with exponential backoff, attempt cap, and dead-letter state.
- A dev-only endpoint to list "sent" emails so reviewers can see it work.
- Tests: outbox row created on successful payment only; a transport that throws is retried and never
  touches order state; attempts cap into dead-letter.

### Slice 5 — Refunds

- `POST /api/orders/:id/refund` — paid-only, idempotent, simulated, restocks, records a `refunds` row and
  moves both status fields.
- Tests: refund from non-paid states rejected; double refund is a no-op; stock restored.

### Slice 6 — Frontend

Tailwind + Zustand + TanStack Query + React Router, per `.claude/rules/react.md` (note its Styling bullet is
an unfilled placeholder — fill it in with "Tailwind utilities only, `cn()` for conditionals" as part of this
slice). Mobile-first and responsive, since §3 grades consistency across screen sizes while explicitly
deprioritising visual polish.

- Catalogue with quantity selection and out-of-stock/unavailable-in-your-currency affordances.
- Cart (Zustand, persisted to `localStorage`).
- Checkout: email entry (the identity mechanism, since auth is out of scope per §6), coupon field, live
  totals from `/quote` showing products, quantities, discount, VAT and total payable (§7.1).
- Payment screen with explicit "simulate success" / "simulate failure" buttons and a visible countdown to
  the 10-minute expiry.
- Orders list and order detail: both statuses, line breakdown, payment-attempt history, and the actions
  available in the current state (pay / retry / refund).

### Slice 7 — Deliverables (§8)

- `README.md` — setup from clone to running: prerequisites, `docker compose up`, migrate, seed, start API,
  **start worker**, start frontend, test commands, and the seeded emails/coupons to try.
- `docs/architecture.md` — Mermaid diagram of the proposed production architecture (client → LB → stateless
  API instances → Postgres (primary/replica) → queue → worker pool → scheduler → email provider, plus
  observability), each component's responsibility, data flows, and a table marking every component
  **implemented / simulated / to-be-introduced** as §8.3 requires.
- `docs/decisions.md` — finalised decisions, the numbered business assumptions from the domain section
  above, and known limitations.
- `docs/production-readiness.md` — §8.6: real payment provider and webhooks, real email provider with
  suppression handling, secrets management, migrations in CI/CD, autoscaling, connection pooling,
  observability and alerting, backups, rate limiting, auth/authorisation, idempotency hardening.
- `docs/ai-usage.md` — §8.7, drawing on the prompt log the `UserPromptSubmit` hook accumulates in
  `tmp/ai-usage-log.md`.
- Update stale `CLAUDE.md` (backend is no longer empty; document the chosen stack, scripts, worker, and
  test commands) and keep `CHANGELOG.md` current — the `Stop` hook enforces the latter on every turn.

---

## Verification

Runnable **in the dev container**:

```bash
cd backend && npx tsc --noEmit && npm run lint && npm test -- pricing   # DB-free unit tests
cd frontend && npm run build && npm run lint
```

Requires Docker, so **the user runs these**:

```bash
docker compose up -d                 # Postgres
cd backend && npm run db:migrate && npm run db:seed
npm test                             # full suite incl. integration + concurrency
npm run dev                          # API  (terminal 1)
npm run worker                       # jobs (terminal 2)
cd frontend && npm run dev           # UI   (terminal 3)
```

End-to-end flow to confirm by hand:

1. Browse the catalogue as the seeded GB customer; confirm the EUR-only product is flagged unavailable.
2. Build a cart, enter the seeded email, apply the `furniture` coupon; confirm the discount hits only
   furniture lines and that VAT is 20% of the **discounted** net.
3. Try the expired coupon and a coupon belonging to the other customer — both rejected with clear messages.
4. Simulate a failed payment, then a successful one; confirm the order reaches confirmed/paid and that the
   confirmation email appears via the dev emails endpoint **without** having delayed the payment response.
5. Create another order, leave it unpaid, and confirm the worker flips it to `expired` at 10 minutes with
   the browser closed and stock restored. Kill and restart the worker mid-wait to prove the sweeper
   recovers it.
6. Refund the paid order; confirm statuses, restock, and that a second refund is a no-op.
