# @wellkin/dev-tools

The DEV toolbar: the dashed-amber DEV pill bottom-right of the SPA in development. It never ships: the SPA imports it behind `import.meta.env.DEV`, and `pnpm bundle:check` fails if its marker reaches a production build. It calls only `/api/dev/*`, served only under `WELLKIN_AUTH=dev` (ADR 0003, "dev tooling exemption").

The pill opens a panel with two tabs:

- **Users** switches between the seeded personas.
- **Report** files a Finding.

## Finding

A **Finding** is an observation a developer files from the DEV toolbar while testing locally; it becomes a GitHub issue. It is dev tooling, not wellness domain, so it is not in `GLOSSARY.md`.

- **Kind**: a Defect is labelled `bug`, an Enhancement `enhancement`. Every Finding is also labelled `needs-triage`. An old defect is still a Defect.
- **Ticket** (optional): the issue being tested. The picker lists open issues plus issues closed within `RECENTLY_CLOSED_DAYS` (`@wellkin/core/dev`), so a defect can be traced to work that already merged; search it by number or title. A linked Finding becomes a sub-issue of the ticket and its body starts with `Found while testing #N`. With no ticket (an old defect, a new idea) it files unlinked.
- **Title and note** go into the issue exactly as typed.
- **Screenshots**: "Capture screenshot" asks the browser to share a surface, offering this tab first (`getDisplayMedia` with `preferCurrentTab`). The toolbar hides, one frame is grabbed as a PNG, the stream stops at once and the toolbar comes back. Each capture shows as a thumbnail that can be removed, and is stamped with the URL and persona it shows. A Finding needs none.
- **Context** is stamped at the first capture; with no screenshot, at submit. It holds the page URL, the persona (name and id), the viewport, the browser's user agent and the time. The server adds the commit SHA and branch it runs from. Each screenshot also names its own URL and persona, so a later capture on another route or as another persona is not misattributed.
- **Runtime evidence**: from the moment the toolbar mounts, it records the page's `console.error` calls and failed calls to `/api/*` (method, path, status, error body; a call that got no response has no status and its error as the body). The toolbar's own calls to `/api/dev/*` are not recorded. It keeps the most recent `RUNTIME_EVIDENCE_LIMIT`, each message or body cut to `RUNTIME_EVIDENCE_TEXT_MAX` characters (both in `@wellkin/core/dev`), and sends them with the Finding. It wraps `console.error` and `fetch` without changing what they do or delaying a failed response (its body is read alongside), and puts them back when it unmounts. This is not a general client log channel (#121).

The issue body has a fixed layout, so an agent can read it reliably:

```md
Found while testing #<ticket>   (only when linked)

## What I saw

<the note, verbatim>

## Screenshots

![Screenshot of <path> as <persona>](<uploaded image>)

On <URL> as <name> (`<id>`)

## Context

- URL: …
- Persona: <name> (`<id>`)
- Viewport: <width> × <height>
- Browser: <user agent>
- Commit: `<sha>` on `<branch>`
- Time: <ISO instant>

## Runtime evidence

<details>
<summary>1 console error, 1 failed API call</summary>

`console.error` at <ISO instant>

<message, fenced>

`GET /api/…` answered 500 at <ISO instant>

<error body, fenced>

</details>
```

### How it is filed

The toolbar posts the Finding to `POST /api/dev/findings` (contract: `@wellkin/core/dev`). When the Report tab opens it fetches `GET /api/dev/tickets` (number, title, state) and filters it in the browser. The server files it through the developer's own `gh` login, so no GitHub token is ever in the browser or `.env`. It needs `gh` installed and logged in (`gh auth login`); if it isn't, the toolbar says so and keeps the draft.

- **Port**: `IssueFiler` (`@wellkin/core/server`), mounted into `createApi` as `issueFiling` by the composition root only under dev auth. With none mounted, the route is not served.
- **Screenshots** travel in the JSON body as base64 PNGs with alt text (at most 10). The adapter writes them, and the body that references them, to a temporary directory, passes each as `--attach '<file>#<alt>'`, and always deletes the directory. If an upload fails, gh still files the issue; the toolbar links it with a warning to add the screenshot by hand. The repo is public, so screenshots are public: capture only seeded, fictional data.
- **Adapter**: `apps/server/gh-issue-filer.ts` runs `gh issue list` and `gh issue create` (with `--parent <ticket>` when linked) through an injectable `CommandRunner` (`apps/server/command-runner.ts`); `apps/server/git-revision.ts` reads the commit and branch. Tests use a fake runner and never call GitHub.

If gh can't create the issue with its parent, the adapter files it without one and links it with `gh issue edit <ticket> --add-sub-issue`. If gh filed a linked issue with screenshots but exited with an error, either an upload or the parent failed; the adapter reads the issue back (`gh issue view --json parent,body`) to tell which: a reference still pointing at a local file is a failed upload, and a missing parent is linked as above. If that fails too, the issue stays filed and the toolbar shows its link with a warning, to fix by hand. A client that gives up stops gh.

Filing leaves the persona and the route alone. After filing, the tab links the issue and offers "Report another", which clears the form. On any failure the draft stays.
