# @wellkin/dev-tools

The DEV toolbar: the dashed-amber DEV pill bottom-right of the SPA in development. It never ships: the SPA imports it behind `import.meta.env.DEV`, and `pnpm bundle:check` fails if its marker reaches a production build. It calls only `/api/dev/*`, served only under `WELLKIN_AUTH=dev` (ADR 0003, "dev tooling exemption").

The pill opens a panel with two tabs:

- **Users** switches between the seeded personas.
- **Report** files a Finding.

## Finding

A **Finding** is an observation a developer files from the DEV toolbar while testing locally; it becomes a GitHub issue. It is dev tooling, not wellness domain, so it is not in `GLOSSARY.md`.

- **Kind**: a Defect is labelled `bug`, an Enhancement `enhancement`. Every Finding is also labelled `needs-triage`. An old defect is still a Defect.
- **Ticket** (optional): the issue being tested. The picker lists open issues plus issues closed in the last 30 days, so a defect can be traced to work that already merged; search it by number or title. A linked Finding becomes a sub-issue of the ticket and its body starts with `Found while testing #N`. With no ticket (an old defect, a new idea) it files unlinked.
- **Title and note** go into the issue exactly as typed.
- **Context** is stamped at submit: the page URL, the persona (name and id), the viewport, the browser's user agent and the time. The server adds the commit SHA and branch it runs from.

The issue body has a fixed layout, so an agent can read it reliably:

```md
Found while testing #<ticket>   (only when linked)

## What I saw

<the note, verbatim>

## Context

- URL: …
- Persona: <name> (`<id>`)
- Viewport: <width> × <height>
- Browser: <user agent>
- Commit: `<sha>` on `<branch>`
- Time: <ISO instant>
```

### How it is filed

The toolbar posts the Finding to `POST /api/dev/findings` (contract: `@wellkin/core/dev`). When the Report tab opens it fetches `GET /api/dev/tickets` (number, title, state) and filters it in the browser. The server files it through the developer's own `gh` login, so no GitHub token is ever in the browser or `.env`. It needs `gh` installed and logged in (`gh auth login`); if it isn't, the toolbar says so and keeps the draft.

- **Port**: `IssueFiler` (`@wellkin/core/server`), mounted into `createApi` as `issueFiling` by the composition root only under dev auth. With none mounted, the route is not served.
- **Adapter**: `apps/server/gh-issue-filer.ts` runs `gh issue list` and `gh issue create` (with `--parent <ticket>` when linked) through an injectable `CommandRunner` (`apps/server/command-runner.ts`); `apps/server/git-revision.ts` reads the commit and branch. Tests use a fake runner and never call GitHub.

If gh can't create the issue with its parent, the adapter files it without one and links it with `gh issue edit <ticket> --add-sub-issue`. If that fails too, the issue stays filed and the toolbar shows its link with a warning, to link it by hand.

Filing leaves the persona and the route alone. After filing, the tab links the issue and offers "Report another", which clears the form. On any failure the draft stays.
