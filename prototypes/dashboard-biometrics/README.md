# PROTOTYPE: Goals + Settings pages (throwaway)

Answers the wayfinder ticket **Goals and Settings pages prototype** (drewcgross/Wellkin#18):
"How should the Goals pages and Settings look and behave inside the E shell, plus shell-wide error/loading/toast patterns?"
Branched from `prototype/dashboard-biometrics` (Wellkin#12); its A–E shell variants are still in `src/variants/` but no longer mounted.

```sh
npm install
npm run dev
```

Three variants, `?variant=1|2|3` (floating black bar or ←/→). The bar's **sim** menu fakes capability outcomes:
`slow` (2.5s), `read-unavailable` (page loads fail), `write-conflict` / `write-rule` / `write-internal` (next writes fail).
Personas via the DEV pill: **Lena** (`long`) has active, closed, edited, deadline-passed and unavailable goals; **Nadia** has none; **Ike** is imperial.

- **1, Master-detail, in place**: Goals mirrors Biometrics (list Active/Past left, detail right, inline edit/close, history). Chart default "Since start". Skeleton loading, errors in place, toast bottom-left only when the item moves away. Settings autosave per field with inline Saved.
- **2, Separate pages**: `/goals` Active|Past tabs (past = table), `/goals/new`, `/goals/:id` (stat tiles, 3M chart, timeline), `/goals/:id/edit`, close via modal. Delayed spinner, whole-page error, every outcome a toast top-right (errors sticky + Retry). Settings form with Save/Discard.
- **3, Board by measure**: one card per measure with its active goal or "Set a goal" inline, Details expands chart (since start, x-axis to deadline) + edit/close, Past goals per card. Progress bar + kept content, status banner at the top of content instead of toasts, Undo on settings changes. Settings two-pane.

All data in memory; reload resets. Not production code.
