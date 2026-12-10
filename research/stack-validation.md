# Stack validation research (issue #8)

Date checked: 2026-12-10. Parent map: #2. Feeds the stack decision ticket (#9).
This file reports facts and trade-offs. It does not decide anything.

Version data comes from the npm registry (`npm view <pkg> version dist-tags peerDependencies engines`) unless a row cites another source.

## 1. Current versions and status

| Area | Package | Latest stable | Notes |
|---|---|---|---|
| Lang | typescript | 7.0.2 (7.1 in RC) | 7.0 is the Go-native compiler. **It has no programmatic API.** A new API is planned for 7.1. `@typescript/typescript6` provides the 6.0 API side by side. [TS 7.0 announcement](https://devblogs.microsoft.com/typescript/announcing-typescript-7-0/) |
| Runtime | Node.js | v26 "Lithium" LTS (also v24 and v22 LTS) | v27 is pre-release. [nodejs.org previous releases](https://nodejs.org/en/about/previous-releases) |
| FW | react | 19.3.1 | |
| FW | hono | **5.0.1** (5.0.0 released 8 Dec) | v5: ESM only, Node >= 22.12, `moduleResolution` must be bundler/node16/nodenext, runtime adapters split into `@hono/*`. No `hc` (RPC) breaking changes listed. Adds experimental `defineHandler()` that validates with Standard Schema. [Hono releases](https://github.com/honojs/hono/releases) |
| FW | react-router | 8.5.4 | Peer react >= 19.2.7, engines node >= 22.22 |
| FW | react-hook-form | 7.93.0 | |
| FW | @tanstack/react-query | 5.108.7 | |
| DB | drizzle-orm / drizzle-kit | **0.45.4 / 0.31.11 (`latest`)**; 1.0.0-rc.6 on `rc` tag (2026-11-20) | 1.0 has been in beta/RC since 2025-11 (beta.1 published 2025-11-03). RC.6 still contains breaking changes to driver decoding, including `node-postgres`. [drizzle releases](https://github.com/drizzle-team/drizzle-orm/releases) |
| DB | pg | 8.23.1 (2026-09-30) | drizzle-orm peer `pg >= 8` |
| UI | radix-ui (unified) | 1.8.4 | Actively published. Peer react up to ^19 |
| UI | lucide-react | 1.89.0 | |
| UI | sonner | 2.0.8 (2026-08) | |
| UI | recharts | 3.11.3 | |
| UI | tailwindcss / @tailwindcss/vite | 4.3.5 | Node >= 22.13 not stated; `@tailwindcss/vite` peer vite ^5.2 through ^8 |
| UI | @tailwindcss/typography | 0.5.20 | Peer `tailwindcss >=3 \|\| >=4` |
| UI | class-variance-authority | **0.7.1 (2024-11-26)** | No stable release in about 2 years. Its successor, `cva@1.0.0-beta.12` (2026-09-17), is still beta; its `latest` tag is a 0.0.0 placeholder. [joe-bell/cva releases](https://github.com/joe-bell/cva/releases) |
| UI | clsx | 2.1.1 | Stable, tiny |
| UI | tailwind-merge | 3.7.3 | "Supports Tailwind v4.0 up to v4.3". v2.6.0 is the version for Tailwind v3. [README](https://github.com/dcastil/tailwind-merge) |
| Comp dev | storybook / @storybook/addon-vitest | 11.0.4 | react-vite peer: vite ^6.3-^8, typescript ^5.9 \|\| ^6 \|\| ^7 |
| API | @hono/zod-openapi | 1.6.4 | Peer `hono >=4.10.0`, `zod ^4`. Repo devDeps still test against hono ^4.11, so **Hono 5 is not explicitly tested yet** |
| API | @redocly/cli | 2.90.0 | engines node >= 22.13 |
| Validation | zod / @hookform/resolvers | 4.6.7 / 7.0.13 | resolvers peer zod ^3.25 \|\| ^4, RHF ^7.55 |
| Hooks | husky | **9.1.7 (2024-11-18)** | No release in about 2 years. Small and feature-complete, but stagnant |
| Hooks | lint-staged | 17.7.0 | |
| Lint | oxlint | 1.97.0 | Stable since v1 (2025). 889 rules. Type-aware linting via tsgolint/tsrs. JS (ESLint-compatible) plugins are **alpha**. [Oxlint docs](https://oxc.rs/docs/guide/usage/linter.html) |
| Format | oxfmt (alternative) | 0.82.0 | **Beta** since 2026-02. [Oxfmt beta](https://oxc.rs/blog/2026-02-24-oxfmt-beta), [formatter docs](https://oxc.rs/docs/guide/usage/formatter.html) |
| Lint+Format | @biomejs/biome | 2.6.10 | 880 lint rules plus a formatter. "project"/"types" domains do whole-project analysis such as unhandled promises, using Biome's own inference. [Biome linter](https://biomejs.dev/linter/) |
| Format | prettier | 3.10.2 | |
| Arch | dependency-cruiser | 18.9.1 | engines node ^22 \|\| ^24 \|\| >=26 |
| Test | vitest | 5.1.2 | engines node ^22.12 \|\| ^24 \|\| >=26; peer vite ^6.4-^8 |
| Test | @stryker-mutator/core + vitest-runner | 10.1.1 | Runner peer vitest >= 2; node >= 22 |
| Test | @testing-library/react | 16.3.3 | |
| Test | msw | 3.0.10 | node >= 22.12; peer typescript >= 5.9 |
| Test | @playwright/test | 1.66.0 | |
| Test | testcontainers / @testcontainers/postgresql | 12.2.2 | **node >= 22.22** |
| Test | axe-core | 4.14.1 | |
| Log | pino | 10.4.0 | |
| Build | vite / @vitejs/plugin-react | 8.4.2 / 6.3.1 | |
| Build | tsx | 4.23.15 | esbuild-based, so it does not use the TS compiler API |
| Pkg | pnpm | 12.28.0 | |

**Node floor from engines:** testcontainers and react-router need >= 22.22, @redocly/cli needs >= 22.13, and vitest, vite and msw need >= 22.12. Any current LTS (22.22+, 24 or 26) satisfies all of them. 26 is the newest LTS.

## 2. Overlaps and conflicts

### 2.1 Oxlint vs Biome vs Prettier (and oxfmt)

All three overlap, and running all three creates real conflicts:

- **Formatting:** Biome and Prettier are both formatters. Biome is Prettier-compatible in output, but running both means two tools fight over the same files. Oxfmt (beta) is a third Prettier-compatible option. It claims about 99% identical output on real-world code, built-in Tailwind class sorting, and import sorting. [Oxfmt docs](https://oxc.rs/docs/guide/usage/formatter.html)
- **Linting:** Oxlint (889 rules) and Biome (880 rules) cover largely the same JS/TS/React rule space. Running both duplicates rules and suppression comments (`oxlint-disable` vs `biome-ignore`). Neither project documents how to coexist with the other. [Oxlint](https://oxc.rs/docs/guide/usage/linter.html), [Biome](https://biomejs.dev/linter/)
- **Type-aware linting** (for example floating promises):
  - Oxlint uses the TypeScript 7 Go compiler (tsgolint) or a Rust port (tsrs).
  - Biome uses its own inference, which Oxc describes as "still improving".
  - With TS 7 in the stack, Oxlint's approach follows the real type checker more closely.
- **Tailwind:** Prettier needs `prettier-plugin-tailwindcss` for class sorting. Oxfmt has it built in. Biome has a nursery rule for sorting classes (`useSortedClasses`), not a formatter feature. Verify its maturity before relying on it.
- **Non-JS files:**
  - Oxfmt formats CSS, JSON, YAML, Markdown, HTML and more.
  - Biome's HTML formatting is experimental and off by default. [Biome language support](https://biomejs.dev/internals/language-support/)
  - Prettier covers everything through plugins.

Viable consolidations (trade-offs, not a choice):

| Option | Tools | Pros | Cons |
|---|---|---|---|
| A | **Biome only** | One binary, one config, one ignore syntax. Lint and format are stable | Type-aware coverage is weaker. No ESLint plugin ecosystem (GritQL/JS plugins instead) |
| B | **Oxlint + Oxfmt** | Fastest. Type-aware linting via the TS 7 compiler. Tailwind sort built in. Same vendor (VoidZero, also behind Vite/Vitest) | Oxfmt is beta. JS plugins are alpha |
| C | **Oxlint + Prettier** | Most mature formatter and plugin ecosystem | Prettier is the slowest. Needs a Tailwind plugin. Two configs |

Any of these removes one or two tools from the suggested list. Running Oxlint, Biome and Prettier together has no capability that one of these options lacks.

### 2.2 Hono RPC vs @hono/zod-openapi

These are not either/or. `@hono/zod-openapi` explicitly supports RPC mode: you pass the `OpenAPIHono` app type to `hc<>()`, and you get both a generated OpenAPI document and a typed client from one route definition. [zod-openapi README](https://github.com/honojs/middleware/tree/main/packages/zod-openapi)

Trade-offs:

- **Type-check cost:** Long `.openapi()` chains grow the schema type at each link. The README recommends small `OpenAPIHono` sub-apps joined with `.route()`. The Hono RPC docs also recommend precompiling the client type with `tsc` and splitting clients per sub-app for IDE performance. [Hono RPC guide](https://hono.dev/docs/guides/rpc)
- **RPC caveats:**
  - `strict: true` is required.
  - Responses from `c.notFound()` and `onError` are not inferred without extra typing.
  - Frontend and backend must use the same Hono version, or you get "Type instantiation is excessively deep".
  - Path params are not URL-encoded.
- **Hono 5 risk:**
  - Hono 5.0.0 is two days old.
  - `@hono/zod-openapi` accepts `hono >=4.10.0`, but its tests still run on Hono 4.
  - Hono 4.13.x remains an option for now.
- **New option:** Hono 5's experimental `defineHandler()` does Standard Schema validation natively. It does not generate OpenAPI.
- **Agent-readiness (map #2):** An OpenAPI document is the artifact external agents and tools consume. RPC only serves the TypeScript frontend. This favours keeping zod-openapi as the source of truth, with RPC as a by-product rather than a separate API style.
- **Redocly CLI:** Used only for linting and bundling the generated spec and for docs. It overlaps with nothing else.

### 2.3 Stryker: is it worth it?

Facts from the Vitest runner docs ([Stryker vitest-runner](https://stryker-mutator.io/docs/stryker-js/vitest-runner/)):

- Vitest **browser mode is not supported**. Storybook's Vitest addon runs stories in browser mode, so story tests cannot be mutation targets.
- Per-test coverage analysis is always on, and only threads are supported.
- Stryker forces `maxWorkers=1` per runner and runs its own parallel workers.
- `related: true` (the default) runs only tests related to mutated files. It must be disabled when tests reach code indirectly (for example integration tests over HTTP), which makes runs much slower.
- An incremental mode exists, which speeds up repeat runs.

Implication: Stryker can cover pure logic tested by node-mode Vitest unit tests, such as unit conversion or chart data shaping. It cannot cover browser-mode or Storybook tests. Integration tests (Testcontainers) need `related: false`, which is slow. For a single-developer local v1, the cost is a separate config and long runs. A common middle ground is scoping it to a pure-logic package and running it on demand or nightly, not in pre-commit.

### 2.4 Other overlaps

- **Testcontainers vs Docker Compose:** Map #2 already runs Postgres via Docker Compose. Testcontainers adds per-test-run isolated databases on the same Docker engine. The overlap is real but the roles differ (dev DB vs disposable test DB).
- **MSW vs Storybook MSW:** One tool can serve both unit tests and stories. The Storybook Vitest addon supports MSW >= 2. [Storybook Vitest addon](https://storybook.js.org/docs/writing-tests/integrations/vitest-addon)
- **axe-core vs Storybook a11y addon:** The addon runs axe in story tests. Standalone axe-core (or `@axe-core/playwright`) is still useful for full-page E2E checks.
- **clsx + tailwind-merge + CVA:** This is the standard trio (`cn()` = `twMerge(clsx(...))`) and has no conflict. The open question is CVA's staleness (see 3.1).
- **husky + lint-staged:** No conflict. Husky has had no release since 2024-11.

## 3. Compatibility

### 3.1 Tailwind v4 vs CVA, Radix, Storybook, Vite

- **Vite:** `@tailwindcss/vite` 4.3.5 supports Vite ^5.2 through ^8. Vite 8.4 is fine.
- **tailwind-merge:** 3.x supports Tailwind v4.0 through v4.3. The pairing must stay matched, and v3 does not work with Tailwind v3. [tailwind-merge](https://github.com/dcastil/tailwind-merge)
- **CVA 0.7.1:** Framework-agnostic string builder with no Tailwind dependency, so it works with v4. Risk: no stable release since 2024-11, and the 1.0 successor (`cva` package) is a long-running beta. Alternative: `tailwind-variants` 4.1.0, which integrates tailwind-merge.
- **Radix UI:** Unstyled, so it is Tailwind-version-agnostic. Peers allow React 19. shadcn/ui's v4 guide shows Radix with Tailwind v4 working, and notes that `tailwindcss-animate` is deprecated in favour of `tw-animate-css` (relevant for Radix open/close animations). [shadcn Tailwind v4](https://ui.shadcn.com/docs/tailwind-v4)
- **Typography:** Works with v4 via `@plugin "@tailwindcss/typography"`. Peer allows v4.
- **Storybook 11:** Uses the project's Vite config, so `@tailwindcss/vite` applies to stories.
- **Tailwind v4 baseline:** Chrome 111, Safari 16.4, Firefox 128. Fine for a local dev site. Tailwind v4 discourages Sass and CSS modules. [Tailwind compatibility](https://tailwindcss.com/docs/compatibility)

### 3.2 TypeScript 7 ripple effects (new finding)

TS 7.0 ships **no compiler API**. [TS 7.0 announcement](https://devblogs.microsoft.com/typescript/announcing-typescript-7-0/) Tools that call the TS API need TS 6 (`@typescript/typescript6`) or 7.1+:

- **Storybook docgen:**
  - Default `react-docgen` does not use TS. `react-docgen-typescript` does.
  - Storybook 11 uses the compiler API for TS 5.9/6 and the new API for 7.1+.
  - "TypeScript 7.0 supports neither." The `docgenSpecifier` option allows a side-by-side install. [Storybook TS config](https://storybook.js.org/docs/api/main-config/main-config-typescript)
- **dependency-cruiser:** TS-aware resolution and pre-compilation dependency detection rely on the `typescript` package. Verify against TS 7 or alias it to typescript6.
- **`@hono/zod-openapi` itself** develops against `npm:@typescript/typescript6`, which is a sign the ecosystem is still mid-transition.
- **Unaffected:** tsx and Vite (esbuild/oxc/rolldown).
- **Options:**
  - Pin TS 6.x for everything.
  - Use TS 7 for `tsc` type-checking plus a typescript6 alias for API consumers (the official recommended setup).
  - Wait for 7.1 (currently RC).

### 3.3 Drizzle + pg

- drizzle-orm peer `pg >= 8`. The node-postgres driver (`drizzle-orm/node-postgres`) is first-class. pg 8.23.1 is current.
- **Version decision:**
  - The stable `latest` line is 0.45.x / kit 0.31.x.
  - 1.0 is at RC.6, which still changes node-postgres decoding behaviour (removed per-query parser overrides, new codecs). [v1.0.0-rc.6 notes](https://github.com/drizzle-team/drizzle-orm/releases/tag/v1.0.0-rc.6)
  - Starting on 0.45 means a known 1.0 migration later. Starting on the RC means tracking breaking changes before GA.
  - Drizzle Kit migrations are also changing between the lines (the 1.0 betas reworked migrator strategy).
- **Timestamps:** The RC changes how dates and timestamptz are encoded and decoded. This matters for a time-series biometrics module. Pick the line before writing schema and date-handling code.

### 3.4 Other compatibility notes

- **React 19.3:** sonner, radix-ui, lucide-react, recharts and RTL all allow ^19. react-router 8 requires >= 19.2.7.
- **Vitest 5:** Storybook addon-vitest peers allow ^4 \|\| ^5. Stryker allows >= 2. The Storybook docs page states Vitest >= 3.0.
- **Zod 4:** zod-openapi requires ^4. hookform/resolvers allows ^3.25 \|\| ^4. Hono 5 `defineHandler` is Standard Schema, so any of these works.

## 4. Windows dev friendliness

- **Testcontainers** needs a Docker-API-compatible engine running **Linux containers**. Windows containers are not supported.
  - On Windows: Docker Desktop (WSL2 backend) works via named pipes. Rancher Desktop and Podman are also listed runtimes.
  - [Testcontainers Windows](https://java.testcontainers.org/supported_docker_environment/windows/) (Java docs; the engine requirement is the same), [Node runtimes](https://node.testcontainers.org/supported-container-runtimes/)
  - The map already requires Docker for Compose Postgres, so Testcontainers adds no new prerequisite.
- **Docker Desktop licensing:** Free for personal use and for small businesses (< 250 employees AND < $10M revenue). Otherwise a paid subscription is required. [Docker Desktop license](https://docs.docker.com/subscription/desktop-license/)
- **Pure-binary tools** ship win32-x64 builds: Oxlint/Oxfmt (Rust), Biome (Rust), tsgolint, esbuild/tsx, Vite 8 (rolldown/oxc), Tailwind (Lightning CSS/oxide). No WSL is needed.
- **Playwright** supports Windows natively. Browser binaries are installed via `playwright install`, and Storybook's Vitest addon needs Chromium.
- **Husky/lint-staged** run through Git for Windows' bundled sh. Hook scripts must be POSIX sh, not PowerShell.
- **Custom file token/size enforcement:** Write it in Node/TS (run via tsx) so it runs the same in Git Bash, PowerShell and CI. Avoid bash-only scripts.
- **pnpm** uses junctions/symlinks on Windows and works without admin rights. Watch for path-length limits with deep `node_modules` (enable Windows long paths if errors appear).
- **EditorConfig plus line endings:** Set `end_of_line = lf` and add a `.gitattributes` (`* text=auto eol=lf`). This keeps formatters and `core.autocrlf` from fighting.

## 5. Candidate consolidations (for the decision ticket)

1. **Lint/format:** Replace Oxlint + Biome + Prettier with one of: Biome alone; Oxlint + Oxfmt; or Oxlint + Prettier (see 2.1). Keep dependency-cruiser (architecture rules, no overlap) and EditorConfig.
2. **API:** Treat `@hono/zod-openapi` as the single route-definition style. The RPC client falls out of it, so it need not be listed as a separate choice. Decide Hono 4.13 vs 5.0 given that zod-openapi is not yet tested on v5.
3. **Stryker:** Make it optional or scoped (pure-logic packages, run on demand) or drop it for v1. It cannot mutate browser-mode/Storybook tests.
4. **TypeScript:** Decide TS 6 vs TS 7 (+ typescript6 alias) vs wait for 7.1. This affects Storybook docgen and dependency-cruiser.
5. **Drizzle:** Decide 0.45 stable vs 1.0 RC before writing schema and timestamp handling.
6. **Variants:** Keep CVA (stable but stagnant), move to `cva@1` beta, or switch to `tailwind-variants`.
7. **Animations:** Add `tw-animate-css` if Radix animations are needed (`tailwindcss-animate` is deprecated).
8. **Testing:** Use one MSW setup shared by Vitest and Storybook. Use the Storybook a11y addon for components plus `@axe-core/playwright` for E2E. Use Testcontainers for integration tests and Compose for the dev DB.
9. **Node:** Target Node 24 or 26 LTS. The floor is 22.22 because of testcontainers and react-router.

## Sources

- npm registry metadata (`npm view`), queried 2026-12-10
- https://devblogs.microsoft.com/typescript/announcing-typescript-7-0/
- https://nodejs.org/en/about/previous-releases
- https://github.com/honojs/hono/releases
- https://hono.dev/docs/guides/rpc
- https://github.com/honojs/middleware/tree/main/packages/zod-openapi
- https://github.com/drizzle-team/drizzle-orm/releases
- https://github.com/joe-bell/cva/releases
- https://github.com/dcastil/tailwind-merge
- https://tailwindcss.com/docs/compatibility
- https://ui.shadcn.com/docs/tailwind-v4
- https://storybook.js.org/docs/writing-tests/integrations/vitest-addon
- https://storybook.js.org/docs/api/main-config/main-config-typescript
- https://oxc.rs/docs/guide/usage/linter.html
- https://oxc.rs/docs/guide/usage/formatter.html
- https://oxc.rs/blog/2026-02-24-oxfmt-beta
- https://biomejs.dev/linter/
- https://biomejs.dev/internals/language-support/
- https://stryker-mutator.io/docs/stryker-js/vitest-runner/
- https://java.testcontainers.org/supported_docker_environment/windows/
- https://node.testcontainers.org/supported-container-runtimes/
- https://docs.docker.com/subscription/desktop-license/
