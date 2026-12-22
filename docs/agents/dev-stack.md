# Local dev stack

## Postgres is shared between checkouts

Every checkout (`wellkin`, `wellkin-integration`, `wellkin-ui-integration`) uses `docker-compose.yml`, which publishes Postgres on 5432. Only one container can hold that port, so the checkout that started first owns it. `docker compose up` in any other checkout then fails with "port is already allocated". That is expected: use the container that is running.

```sh
docker ps --filter publish=5432 --format '{{.Names}}'   # who owns 5432
```

Sharing the server is fine; sharing a database is not. `pnpm db:migrate` and `pnpm db:seed` write to the database named in `.env`'s `DATABASE_URL`, so two checkouts on the same name receive each other's migrations and seed data. Give each checkout its own database once, then reset it:

```sh
docker exec "$(docker ps -qf publish=5432)" createdb -U wellkin wellkin_<checkout>
# .env: DATABASE_URL=postgres://wellkin:wellkin@localhost:5432/wellkin_<checkout>
pnpm db:reset
```

`pnpm e2e` and `pnpm shoot` start their own Postgres in a container (Testcontainers picks its port), so they never touch the dev database or port 5432.

## E2E stacks

`pnpm e2e` seeds one template database and builds the SPA once, then gives each Playwright worker its own stack: a database copied from the template, an API server and a web server. Workers never see each other's writes. Journeys that change content or a persona's account put it back after each test (`e2e/restore.ts`), because the next journey on that worker shares the database. What can't be deleted, such as exercises and equipment, is retired instead.

A run can't finish before its longest serial stretch does: a spec file's tests run one after another on one worker unless the file opts in with `test.describe.configure({ mode: "parallel" })`. Opt a file in when none of its tests relies on another's leftovers; a journey that needs a starting state arranges it through the API (`e2e/invoke.ts`) rather than an earlier test. Keep each journey to one behaviour, so no single test sets the floor.

Setup logs each step's time as `e2e setup: <step> <seconds>s` (container start, migrate, seed, web build, and each worker's database copy and API server start), in `pnpm e2e`, `pnpm shoot` and on CI. Postgres keeps its data in memory (tmpfs), as nothing outlives the run.

The SPA build is cached in `.cache/e2e/web-build/<key>/` (gitignored). The key hashes every file the build can read (`apps/web` with its gitignored `.env*` files, `packages`, `modules`, `patches`, the lockfile, `.nvmrc` and root config; not tests, stories or docs) and the Vite arguments, so any change to them gives a fresh build; `e2e/setup-cache-key.ts` is the only place that decides what counts. A run reuses the entry for its key and makes it if it's missing; entries unused for an hour go when a new one is made. The template is migrated and seeded on every run: that takes about 1.5s, too little to be worth caching.

```sh
pnpm --silent e2e:cache-keys   # web-build-dir=.cache/e2e/web-build and web-build-key=<hash>, for CI's cache step
```

Delete `.cache/e2e` to force a fresh build.

`E2E_WORKERS` sets how many workers run at once: 4 by default locally, 2 on CI, at most 8. Each worker is a Chromium, an API server and a web server, so turn it down when the machine is busy:

```sh
E2E_WORKERS=2 pnpm e2e
```

Locally, `pnpm check` runs `test` and `e2e` side by side after the other gates, so both load the machine at once; `E2E_WORKERS` is the lever there too.

`pnpm check --only <gates>` runs just the named gates and `--skip <gates>` all but them (comma-separated, as `--skip e2e,test`). The selection applies after the prose-only rule, so it never adds a gate that rule left out, and a selection that leaves nothing passes at once. A pass records only the gates that ran, so a partial run never marks the rest as passed. With neither flag, `pnpm check` runs as it always has.

CI runs two jobs side by side, both through `pnpm check`: `check` runs `--skip e2e`, each gate alone, one after another; `e2e` runs `--only e2e`, split into 2 shards of `E2E_WORKERS` 2 each. Each shard starts its own stack and takes half the spec files (`E2E_SHARD=<n>/<total>`, Playwright's `--shard`; locally unset runs all). The shards share the SPA build through the Actions cache under `e2e:cache-keys`' key. A prose-only change selects no gate in the e2e job, so its shards pass without starting a stack. Any shard or gate failing fails the run. Each shard pays the stack's setup, so measure before adding shards (the `shard` matrix in `.github/workflows/ci.yml`; `E2E_SHARD` takes its total from the matrix).

Each checkout keeps a block of 8 ports for its workers, at an offset derived from its path (`e2e/stack.ts`), so checkouts can run `pnpm e2e` side by side: API servers on 3200 + offset to 3207 + offset, web servers on 5200 + offset to 5207 + offset, where the offset is a multiple of 8 from 0 to 792. `E2E_API_PORT` and `E2E_WEB_PORT` override the first port of each block. Two checkouts can land on the same offset; if `pnpm e2e` fails with a port in use, set those to a free range. A run asked for more than 8 workers (`--workers 10`) stops with an error rather than take the next checkout's ports.

`pnpm shoot` starts one stack on its own ports at the same offset: API 4000 + offset, web 6100 + offset, Storybook 7100 + offset. It can run while `pnpm e2e` does.

## Agent worktrees

`pnpm worktrees:prune` removes worktrees under `.claude/worktrees/` whose branch is merged into the current branch, and deletes those branches with `git branch -d`. It keeps unmerged ones and lists them. Use it to clean up after parallel agents, rather than a pattern of `git branch -D`, which also deletes other sessions' unmerged work.
