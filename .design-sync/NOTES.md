# design-sync notes (Wellkin)

The design system is `@wellkin/core/web` (packages/core/web.ts). Storybook at repo root `.storybook/`
covers the whole app; only `Core/*` titles are components. Module, App, Guide and Dev stories are
screens/patterns and drop out as `[TITLE_UNMAPPED]` (expected).

## Build
- [GENERAL] No dist: core ships TS source. `buildCmd` = `node .design-sync/build-dist.mjs` writes
  `packages/core/dist/` (gitignored): esbuild ESM `web.js` (deps external) + tsc6 declarations, and a
  `package.json` named `@wellkin/core-web` so the converter's PKG_DIR walk stops at dist/. Run it
  before the converter/driver. Converter flags: `--entry packages/core/dist/web.js`
  `--node-modules <repo>/packages/core/node_modules`. `srcDir` is `../src/web` (relative to dist/).
- [GENERAL] tsc6 (TypeScript 6, `@typescript/typescript6`) is used for declarations; TS 7 is the repo's
  compiler but docgen needs 6. Spawned via `process.execPath` (the repo path has spaces).
- [GENERAL] Canvas compat: the canvas runs an older React (<19) as `window.React`, which needs
  `Context.Provider` where core renders `<Context value>`. `build-dist.mjs` prepends
  `canvas-compat.js` to `web.js` as an esbuild banner, so every synced bundle carries the shim.
  Never patch a canvas's `bundle.js` by hand (#321). Remove once the canvas runs React 19 (#323).
- [GENERAL] Component CSS is Tailwind v4 compiled by Storybook's vite; the converter scrapes it from
  sb-reference (`[CSS_FROM_STORYBOOK]`). Rebuild sb-reference whenever core styles change.
- [GENERAL] titleMap keys are single whitespace-stripped title segments (`Addaction`, not
  `Core/Add action`).
- Dashboard: the segment `Dashboard` also matches `Guide/5 Page composition patterns/Dashboard`; its
  two stories are skipped via `overrides.Dashboard.skip`.
- [GENERAL] Stories import `.storybook/preview.tsx` (CSF Next), which imports `toast` from
  `@wellkin/core/web`; that bundled a second source copy of all of core into every preview (1 MB,
  ~40 s each, split React contexts). `storyImports.shim` routes `@wellkin/core/web` /
  `packages/core/web.ts` to `window.Wellkin`.
- [GENERAL] Core source files are kebab-case (`action-menu.tsx`), so the converter's rule 2 (an import
  landing on an exported component's module rides the global) never matches, and previews rendered
  source copies. `storyImports.shim` also covers `packages/core/src/web/`: every name core stories
  import from there is on `window.Wellkin` (checked: useText, LEAVE_ON_PURPOSE, saveFailure,
  NarrowPlace, useGroupDisclosure, ...). A new story importing an internal NOT exported from web.ts
  will get `undefined` - export it, or add its path to `storyImports.bundle`.
- [GENERAL] Fork `.design-sync/overrides/story-imports.mjs`: `.storybook/preview.tsx` imports
  `msw-storybook-addon`, which calls `definePreviewAddon` from `storybook/internal/csf` at module
  scope. The stock inert stub only copies a fixed name list into esbuild's CJS interop, so it was
  `undefined` and every preview threw. The fork adds that one name. On a skill update, re-copy
  `.ds-sync/lib/story-imports.mjs` and re-apply the one-word change (diff against the fork).
- [GENERAL] Link-based components (ButtonLink, TextLink, Breadcrumb, ItemTable, ModuleTabs,
  DashboardCardRows, FocusedTask, LeaveGuards...) need a react-router Router. Stories wrap in
  MemoryRouter from their own `react-router` import, which bundled a second copy (null
  context -> "Cannot destructure property 'basename'"). `extraEntries: ["react-router"]` puts the
  bundle's copy on `window.Wellkin` (Wellkin.MemoryRouter etc.) and rule 1 routes story imports
  of `react-router` to it. The design agent also needs this: wrap in `Wellkin.MemoryRouter`.
- `[FONT_MISSING] "Inter", "Nunito Sans", "Cambria"` is expected: the shipped faces are
  "Inter Variable" / "Nunito Sans Variable" (fontsource, copied to fonts/), listed first in
  `--wk-font-body` / `--wk-font-heading`; the plain names are fallbacks. Cambria is Tailwind's
  default serif stack, unused.
- [GENERAL] The sync gives every `type-text-*` style the first font stack in the CSS, which was
  Tailwind's `--font-serif`. `build-dist.mjs` writes `dist/tokens/theme.css` (every `--wk-*` token
  from theme.css, fonts first) and `tokensPkg` loads it first. It holds them all because the README's
  token index lists only the tokens package. After a build, check `type.groups[0].family` in the
  layout's `tokens.json` is `body`. `tokensPkg` is relative to packages/core/node_modules.

## Grading (solo phase: Button, Dialog, TimeSeriesChart, FocusedTask)
- [GENERAL] Many stories drive state in `play()` (click, type, tab, hover). Previews never run play,
  so the preview shows the story's INITIAL render while the storybook shot shows the post-play
  state (Button Focused ring, chart Ranges 1Y, FocusedTask after Cancel/Save navigates away). That
  is not a mismatch: grade `match` with a note naming the play step. Don't fake the end state.
- [GENERAL] Storybook's canvas is `--wk-bg` (off-white, `body` rule in theme.css); the preview card
  frames on white (`background:#fff` from the converter's emit.mjs, not forkable). Surfaces with
  `bg-bg` (FocusedTask's action bar) show as a strip in previews. Framing, not a defect: designs get
  `--wk-bg` from bundle.css's body rule.
- [GENERAL] Overlays that open from a trigger in play() (Dialog: native `<dialog>` in the top
  layer) capture as just the trigger/backdrop in storybook. Own the preview and render the overlay
  open (`.design-sync/previews/Dialog.tsx`: renders `<Dialog>` directly with `withDemoText`, one
  export per story) and grade the overlay on its own. Set `cardMode: "single"`.
- [GENERAL] Owned previews import `{ demo, withDemoText } from "@ds-stories/.storybook/demo-text"`;
  wrap with `withDemoText(render, ctx)` for the TextProvider.
- TimeSeriesChart: 21 stories (captured with `--max-stories 21`). `CaptionAllWithoutReadings` and
  `FactsNone` render nothing by design (sb-error) -> skipped. `[PORTAL?]` from recharts' tooltip
  wrapper -> `cardMode: "single"`.

## Fan-out wave 1 (all 32 remaining components)
- [GENERAL] Almost every storybook/preview delta in this repo is play()-driven (navigate on click ->
  "Opened /x", focus rings, typed values, opened filters, collapsed groups). Graded match with notes.
  `[RENDER_THIN] variants render identically` on PillToggle, ListDetailLayout, Select,
  UnsavedChangesGuard, SettingsLayout, ModuleTabs etc. has the same cause - triaged, expected.
- [GENERAL] Radix dropdown menus (ActionMenu, UserMenu, AdministrationMenu) open only in play() and
  have no `open`/`defaultOpen` prop: previews show the closed trigger; open-menu styling is NOT
  verified by compare. UnsavedChangesGuard's warning dialog likewise opens only via a react-router
  blocker - unverified.
- [GENERAL] Overlays that mount open in play: owned previews render them open - Dialog, ConfirmDialog
  (controlled `open`), Sheet (open while rendered). All `cardMode: "single"`.
- ContextualPanel: its position:fixed bottom panel (below lg) anchored to the content-high preview
  cell and covered the page -> owned `previews/ContextualPanel.tsx` wraps each story in
  `minHeight: calc(100vh - 48px)` so it sits at the viewport bottom like storybook. `cardMode: "single"`.
- Toaster: all 5 stories sb-error (play raises toasts, play's clock dismisses them; capture sees
  nothing) -> all skipped; ships without a verified preview. Add each new toast story to the skip list.
- Tall stories clip at the 700px capture height -> `overrides.<Name>.viewport` taller: SaveBar
  900x1500 (Each State), FormField 900x3000 (All Looks, 27 fields). compare.mjs caps capture at
  2000px, so All Looks' Inline rows (19-27) stay unseen; the separate Inline story covers that look.
- [GENERAL] Capture ignores story `globals.viewport` on BOTH sides (both render 900px wide), so
  phone/tablet stories (Breadcrumb, ListDetailLayout, SettingsLayout, ContextualPanel, Sheet, Dialog,
  SaveBar/Phone) grade match without their narrow layout being verified. `overrides.viewport` is
  per component, not per story, so it can't cover both. Root of ListDetailLayout/SettingsLayout
  `[RENDER_THIN]` (stories identical at 900px) - triaged, expected.
- Sheet: owned preview gained the #319 stories (FullScreenOnTablet, BottomOnPhone, BottomShort,
  FooterOnPhone, CloseRingClear). Run the driver with `--max-stories 11` so they (and other tails)
  stay captured; all graded match at 11.
- Story caps (default 6) left tails uncaptured: ModuleTabs
  6/8, FormField/SearchField 6/9, SaveBar 6/8, UnsavedChangesGuard 6/9. ConfirmDialog 7/7, DashboardCardFrame 8/8, Sparkline 7/7,
  TimeSeriesChart 21/21.
- [GENERAL] `.storybook/demo-text.tsx` imports `coreCatalogue`/`createTextRenderer` from the
  `@wellkin/core` ROOT barrel, which pulls zod + intl-messageformat: ~800KB per preview (19MB over
  22 previews). build-dist.mjs now adds those two to the dist entry (they are @wellkin/core public
  API), and `storyImports.shim` has `packages/core/index.ts` -> previews ride the global (~40KB).
  Shim patterns match RESOLVED paths (`@wellkin/core` as a pattern did nothing; the
  `@wellkin/core/web` entry is inert, `packages/core/web.ts` does the work). If a story ever imports
  another root export, add it to build-dist's TEXT_EXPORTS or it is `undefined`.

## Re-sync risks
- New/renamed story files: titles not in `titleMap` derive names from the story title; check the
  component list in the driver output for odd names (Searchandfilter-style).
- Any change to `storyImports`, `extraEntries`, provider or a lib fork clears ALL grades -> full
  regrade (fan-out of 4 x ~9 comps took ~3 min each).
- `.storybook/demo-text.tsx` importing a new `@wellkin/core` root export -> add it to
  build-dist.mjs TEXT_EXPORTS (and the d.ts append), else it is `undefined` in previews.
- Owned previews (Dialog, ConfirmDialog, Sheet) don't track story changes - re-check them if
  those components' props change.
- Toaster stories skipped (sb-error in capture); ActionMenu/UserMenu/AdministrationMenu open
  states and UnsavedChangesGuard's warning dialog never verified (play-only).
- Story caps: ModuleTabs 6/8, UnsavedChangesGuard 6/9 captured; raise `--max-stories` to verify tails.
- Publish requires reading every sent file: bundle.js (~3.2MB) + react.js (~1.2MB) dominate;
  keep previews off the zod/ICU path (see Build) or the cost triples.
