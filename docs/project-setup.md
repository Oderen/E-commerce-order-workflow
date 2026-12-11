# Project Setup

Two ways to run the project: **Docker Compose** (Postgres + backend + frontend, one command) or
**manual/local** (Node + a Postgres instance you manage yourself). Pick one.

## Prerequisites

- Node.js 22.x and npm (see `backend/Dockerfile` / `frontend/package.json` engines for the Docker image
  version used in CI-equivalent builds)
- Docker and Docker Compose (Docker path only)
- A local PostgreSQL 17 instance (manual path only, if not using the `postgres` service from
  `docker-compose.yml` on its own)

## Environment variables

Both `backend/` and `frontend/` read configuration from a `.env` file in their respective directory. Each package ships a `.env.example`. The latter deliverately contains values in order to make the reviewing and testing process smooth. It is a known security limitation. In real proejct envs must not be delivered in this way.

scratch:

```bash
cp backend/.env.example backend/.env
cp frontend/.env.example frontend/.env
```

## Option A — Docker Compose

From the repo root:

```bash
docker compose up --build
```

This starts three services (`docker-compose.yml`):

- `postgres` — Postgres 17, exposed on `5432`, database `e_commerce`
- `server` — backend, dev target (`npm run debug`, i.e. `tsx watch` with the inspector), exposed on
  `3000` (app) and `9229` (debugger); mounts `./backend` into the container
- `client` — frontend, `npm run dev -- --host 0.0.0.0 --port 5173`, exposed on `5173`; mounts
  `./frontend` into the container

Both `server` and `client` load their env file via `env_file:` (`./backend/.env`, `./frontend/.env`), so those files must exist before `docker compose up` — Compose fails fast otherwise.

Run migrations and seed data inside the running `server` container (first run, and after any new
migration):

```bash
docker compose exec server npm run migration:run
docker compose exec server npm run seed
docker-compose logs -f server
```

Frontend: http://localhost:5173
Backend: http://localhost:3000 (health check at `/health`, metrics at `/metrics`)

## Option B — Manual / local

Requires a Postgres 17 instance reachable with the credentials in `backend/.env` — either run just the `postgres` service from Compose (`docker compose up postgres`) or point at your own install.

**Note:** `DB_HOST` must be set to `localhost` instead of `postgres`. The latter option will work only if you run the project via Docker container

Backend:

```bash
cd backend
npm install
npm run migration:run
npm run seed
npm run dev        # tsx watch src/index.ts, http://localhost:3000
```

Frontend (separate terminal):

```bash
cd frontend
npm install
npm run dev         # Vite dev server, http://localhost:5173 by default
```

## Useful backend commands

Run from `backend/`:

- `npm run build` / `npm start` — compile (`tsc -b`) then run the compiled server
- `npm run typecheck` — `tsc --noEmit`
- `npm run lint` — oxlint
- `npm test` / `npm run test:watch` — Vitest unit tests (no DB required)
- `npm run migration:generate` / `migration:create` / `migration:revert` — TypeORM CLI, in addition to
  `migration:run` above

## Useful frontend commands

Run from `frontend/`:

- `npm run build` — type-check (`tsc -b`) then production build
- `npm run lint` — oxlint
- `npm run preview` — preview a production build

## Seed data

`npm run seed` (backend) loads the fixtures in `backend/src/database/seeds/seed-data.ts` — see the
testing-customer table in [`notes-and-comments.md`](notes-and-comments.md#existing-table-of-testing-users)
for the emails/coupons/countries available after seeding.
