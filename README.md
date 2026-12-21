# Wellkin

Wellkin is an extensible personal wellness platform: a core framework that wellness modules plug into (Biometrics and Goals first), designed so AI agents can later act through the same authorized capabilities as the website. v1 runs locally on seeded mock data.

## Prerequisites

- Node.js 26 (see `.nvmrc`)
- pnpm 12 (`npm i -g pnpm@12.29.0`; Node 26 ships without corepack)
- Docker Desktop with Linux containers, for the dev Postgres and integration tests

## Install

```sh
pnpm install
pnpm exec playwright install chromium
```

This also installs the git pre-commit hook. Chromium runs the Storybook stories as tests.

## Check

```sh
pnpm check
```

Runs every gate over the whole repo: format (Biome), lint (Oxlint, type-aware), type check (TypeScript), tests (Vitest: `unit`, and `storybook`, which runs every story in Chromium with axe checks), the API contract lock (Redocly lint of the generated `apps/server/openapi.json`, plus snapshot tests that fail when the generated document or the typed client in `packages/client/src/capabilities.gen.ts` drifts from the registry), import boundaries (dependency-cruiser), the prod-bundle check (`pnpm bundle:check`: no dev-tools in a production build) and the Playwright E2E journeys (`pnpm e2e`: each worker runs its journeys on its own stack, a development build of the SPA, the Hono server and a database copied from one seeded template, all started by the run itself). Locally `test` and `e2e` run side by side once the other gates pass; on CI, e2e runs in its own job split into shards and every other gate runs alone in another (`--only`/`--skip` select gates; see `docs/agents/dev-stack.md`). It must pass before a change is complete. `pnpm format` applies formatting fixes; `pnpm api:update` regenerates the OpenAPI document and the typed client after a capability change.

A run on files that already passed, tracked or untracked, stops at once and says so. Ignored files such as `node_modules` and `.env` don't count as a change: after `pnpm install` or an `.env` edit, run `pnpm check --fresh`.

## Database

```sh
cp .env.example .env
docker compose up -d --wait   # local Postgres
pnpm db:migrate               # applies core migrations; safe to re-run
pnpm db:seed                  # seeds the dev personas; skips existing users
```

`pnpm db:seed --persona edge --anchor 2026-03-01T09:30:00Z` seeds chosen personas relative to a fixed instant (default: now). `pnpm db:reset` drops every Wellkin schema, migrates and seeds. Both refuse unless `WELLKIN_AUTH=dev`. The seed makes Alex Admin an administrator; `pnpm admin:grant <user id> --by <operator>` makes any other user one, recording when and by whom.

Integration tests (`*.int.test.ts`) and E2E start their own Postgres with Testcontainers, so `pnpm check` needs Docker running but not the Compose database.

## Run

With the database up, `pnpm server` starts the capability API (Hono, port 3000) and `pnpm web` starts the SPA (Vite), which proxies `/api` to it. The DEV pill bottom-right switches between the seeded personas (a fresh browser gets the first) and files Findings as GitHub issues through your `gh` login; see `packages/dev-tools/README.md`. `pnpm storybook` serves the component stories at http://localhost:6006. The v1 app is specified in [Spec: Wellkin v1 core framework + Biometrics and Goals modules](https://github.com/drewcgross/Wellkin/issues/21).

## Docs

- `GLOSSARY.md`: domain vocabulary
- `CODING_STANDARDS.md`: rules every change follows
- `docs/adr/`: architecture decisions
- `AGENTS.md`: instructions for coding agents
