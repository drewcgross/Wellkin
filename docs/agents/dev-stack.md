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

`pnpm e2e` and `pnpm shoot` start their own Postgres on ports derived from the checkout path (`e2e/stack.ts`), so they never touch the dev database.

## Agent worktrees

`pnpm worktrees:prune` removes worktrees under `.claude/worktrees/` whose branch is merged into the current branch, and deletes those branches with `git branch -d`. It keeps unmerged ones and lists them. Use it to clean up after parallel agents, rather than a pattern of `git branch -D`, which also deletes other sessions' unmerged work.
