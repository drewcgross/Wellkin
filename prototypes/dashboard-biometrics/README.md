# PROTOTYPE: Dashboard + Biometrics UI (throwaway)

Answers the wayfinder ticket **Dashboard and Biometrics UI prototype** (drewcgross/Wellkin#12):
"What should the v1 website look like and behave like: dashboard shell, Biometrics entry/list/chart, dev user-switcher?"

Three structurally different variants of the whole site, switchable via `?variant=A|B|C`
(floating black bar at the bottom, or the left/right arrow keys). All data is in-memory mock data,
generated per persona; reloading resets it. Not production code: no tests, no real capabilities.

```sh
npm install
npm run dev
```

- **A: Sidebar workspace**: persistent evergreen sidebar, dashboard card grid, measure page with always-visible entry panel.
- **B: Master-detail**: top nav, dashboard as a summary list, Biometrics as one page with measure list + detail, inline quick-log bar, readings grouped by day.
- **C: Log-first**: icon rail, dashboard led by a quick-log composer + stacked small-multiple charts, measure page with a non-modal side sheet for entry and inline-edit table.

- **D**: C's icon rail + full-width top bar (wordmark left, Settings right), C's pages.
- **E (winner)**: same chrome as D, B's pages, content start-aligned next to the rail (32px padding, max 1440px; dashboard list capped at 768px).

## Verdict

**E** won: C's minimalist icon rail, a top bar with wordmark + Settings, B's master-detail pages,
start-aligned content. Recorded on the ticket. This branch is the primary source and is never merged.

The amber **DEV** toolbar (bottom right) is the dev user-switcher: same in every variant (it sits outside the shell).
