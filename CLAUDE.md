# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project Status

This repository is in its initial state for the assessment described in `task.md`. Read `task.md` first — it is the full spec (business requirements, constraints, and deliverables) for building an **Orders module** on top of an existing (not-yet-implemented) e-commerce project with customer and product management.

- `backend/` is currently empty — no framework, structure, or conventions have been chosen yet.
- `frontend/` is an unmodified Vite + React + TypeScript scaffold (see below) — no app-specific code exists yet.

When starting implementation, make the technology/architecture decisions required by `task.md` §2 and §5
(backend framework, database, queue/background-job simulation, etc.), and briefly document them per
`task.md` §8.4 rather than treating them as pre-decided.

## File Access

`permissions.deny` in `.claude/settings.json` is the single source of truth for what must never be read: `.env*`, `*.log`, `node_modules/` and `dist/`. The harness blocks those calls, and that enforcement also applies to subagents — there is no separate ignore file to keep in sync.

`permissions.deny` also blocks a few `Bash` spellings directly (`cat .env*`, `rm -rf *`, `git push *`,
`npm publish *`), but those globs only catch the obvious forms. Don't route around the deny list with
`Bash` (`cat`, `sed`, `awk`, `grep`) either: treat secrets and build output as off-limits regardless of
the tool, even when a file is referenced directly or seems relevant. `.claude/hooks/guard-bash.sh` is
what actually covers the remaining spellings — see `## Hooks` below.

## Repository Layout

- `backend/` — Node.js + TypeScript backend (to be implemented). No build/test tooling exists yet.
- `frontend/` — React + TypeScript app, scaffolded with Vite.
- `task.md` — the assessment brief; authoritative source for business requirements and deliverables.
- `claude.Dockerfile`, `init-firewall.sh` — devcontainer image and network-egress allowlist for this sandbox
  (GitHub + npm registries by default); not part of the application.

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

`.claude/rules/` holds the repo's code-writing standards, each scoped by a `paths:` frontmatter glob:

- `.claude/rules/backend.md` — Express.js + TypeScript standards (layering, validation, error handling, operational hygiene). Applies to `backend/**/*.ts`.
- `.claude/rules/react.md` — React standards (component/props style, state & data fetching, hooks, component size, styling). Applies to `frontend/**/*.{ts,tsx}`.
- `.claude/rules/orchestration.md` — the subagent pipeline (see below).

**Follow these rules.** When writing or editing a file that a rule's `paths:` glob matches, read that rule
file and conform to it; it takes precedence over general conventions and over your defaults. If a rule
conflicts with an explicit user instruction, the user wins — say which rule you're departing from.
Subagents don't inherit `CLAUDE.md`, so when delegating backend or frontend work, point the subagent at the
relevant rule file in its prompt.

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
  `CHANGELOG.md`. Dormant until the repo has its first commit (no commit = no baseline to diff against).
- `UserPromptSubmit` — appends each prompt to `tmp/ai-usage-log.md` (gitignored) for the `task.md` §8.7
  deliverable.

## Backend

Not yet scaffolded. `task.md` §2 leaves framework and database choice open; §5 expects the design to account for
multi-instance deployment, background/async work (e.g. the 10-minute order-expiry rule in §7.2, confirmation
emails in §7.3), and concurrent customers, even though it only needs to run locally for this assessment.
