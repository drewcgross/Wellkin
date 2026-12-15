# A package's root files are its public entrypoints; `src/` is internal

The workspace has three top-level folders. `apps/` holds the composition roots (the Hono server and the Vite SPA), the only places that import modules. `packages/` holds the core framework and shared or dev-only tooling (e.g. dev-tools, dev-seed). `modules/` holds one package per wellness module or system module (ADR 0009). Inside every package, each file at the package root is a public entrypoint and maps to a subpath export (`index.ts` → `.`, `server.ts` → `/server`, `web.ts` → `/web`, `seed.ts` → `/seed`, `messages.ts` → `/messages`, `testing.ts` → `/testing`). Everything under `src/` is internal. We chose this over the usual "everything in `src/`, re-exported from `src/index.ts`" because it makes "is this public?" a path question that dependency-cruiser can check with one rule (no import into another package's `src/`), and because the wellness module contract already needs several subpath entrypoints per package. Moving to another convention later means moving files in every package and rewriting the boundary rules.

## Considered Options

- **Entrypoints in `src/` with `exports` as the only guard**: rejected. Node `exports` blocks deep imports for package consumers, but relative paths and the TypeScript path setup in a monorepo bypass it, and a boundary rule can't tell an entrypoint from an internal file by path.
- **An `internal/` folder beside public files in `src/`**: rejected. It puts both kinds of file under one folder and makes the rule depend on naming discipline.
