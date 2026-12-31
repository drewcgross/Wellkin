# Visual check

A UI change with a design is done when screenshots of the change match the design at desktop and phone widths. The design is the folder the ticket links under `docs/reference/<feature>/`: an approved artboard's PNGs at 1440 and 390 and its `handoff.md` (inventory, component mapping), or, for older screens, a mockup and its README. Where two images of the folder overlap, the one its note marks as newer wins. Decisions about the design, accepted differences included, live in the feature's requirements doc under `docs/requirements/<module>/`. The design governs how its screen looks: order, emphasis, spacing, type, colour and shape. When a ticket's wording and the design disagree on layout, build the design and raise the difference. Wording follows `COPY_VOICE.md` and the ticket.

Composition follows `UI_COMPOSITION.md`. A design whose composition conflicts with that guide is raised, never resolved silently: follow section 10, in `UI_COMPOSITION_GOVERNANCE.md`.

A reference that arrives as a PDF gets its pages rendered as PNGs in its folder, then each renamed for its screen:

```sh
python -c "import pymupdf, sys; d = pymupdf.open(sys.argv[1]); [p.get_pixmap(dpi=110).save(f'{sys.argv[2]}/{i + 1}.png') for i, p in enumerate(d)]" <pdf> <folder>
```

PyMuPDF (`pymupdf`) is the only Python package this expects; nothing else here needs Python.

## Screenshots

```sh
pnpm shoot biometrics "biometrics?record=" biometrics/measurements
```

`pnpm shoot` starts its own seeded stack on this checkout's ports, screenshots each route at 1440 and 390 wide, prints the PNG paths, and stops the stack. It runs beside `pnpm e2e` and leaves the dev database and dev servers alone. Docker must be running. The header comment of `scripts/shoot.ts` lists the options (`--story`, `--persona`, `--width`, `--anchor`, `--out`).

- Write routes without the leading slash: Git Bash rewrites `/biometrics` into a Windows path.
- Open a sheet or dialog through its URL (`?record=`, `?record=<measurement>`, `?checkIn=<id>`), so one route is one screenshot.
- Route shots carry the dev persona badge at the bottom right, which can cover content at 390; it isn't page content, and what it covers needs another shot.
- Pick the persona whose data fills the screen. The default, `long-history` (Lena Long), has the most readings and the only picture avatar; `sparse`, `new` and `edge` show the thin and empty states and initials. Administration screens (`system/content`, `system/content/modules.biometrics`) need `--persona admin` (Alex Admin).

### States no route reaches

```sh
pnpm shoot --story app-frame--user-menu-open --story account-avatar-dialog--initials
```

`--story <id>` shoots a Storybook story once its play function has finished, at the same widths, beside any routes. Use it for an open menu, a dialog part-way through, or a failure. The id is the one in Storybook's URL (`?id=`); an unknown id names the index that lists them. It needs no Docker. When no story ends in the state you need, add one whose play leaves it there, as `App/Frame`'s `UserMenuOpen` does.

A shot shows where the play ends, which can be past the state a story is named for (a dialog closed again, a form saved). A story's play ends by asserting its named state (the dialog open, the row focused), so a play that runs past it fails. Read a story's source before shooting it, and what its wrapper adds (stand-in tabs, a location readout) that isn't page content.

A story that shows an approved board claims it with `parameters: { board: "<png name without .png>" }`; `pnpm boards <feature>` lists the boards no story claims.

Read each PNG directly; don't crop or process it, and confirm it shows the state you shot it for. To see a part closer, shoot a story of that component alone.

## State checklist

The states a canvas draws or rules out, and a review shoots, for every control and row they apply to: **hover**, **focus**, **selected** or open, **disabled**, **error**, **empty**, **busy** (loading, saving), and the widths **320**, **390**, **820** and **1440**. Hover and focus are shot from a story whose play hovers or focuses the element. A play hovers with `hoverForShot(element)` from `.storybook/shoot-hover.ts`: `userEvent.hover` alone runs the handlers but shows no `:hover` style in a shot.

## Fidelity review

The review is done by an agent that did not build the change, so it isn't anchored on the builder's choices. It reads the design, the requirements doc's decisions and the screenshots, and changes nothing.

**Inventory first.** The screen under review is the feature's own; the app frame around it is reviewed only where the design draws it. List every field, state and variant the screen must show: the rows of `handoff.md`, or, for an older mockup, what its images and README show. Each row appears in some screenshot, and each thing a screenshot shows appears in the inventory; a missing row, or an addition, is a difference. Run `pnpm boards <feature>` first: a board it lists has no story, and is listed as not reviewed with the story that would reach it (the builder adds the story). Not reviewed is only for a state no story reaches; a board with a story is compared, and the review stays incomplete until every board is.

**One context per group.** A screen with more boards than one context holds (about 10 boards with their shots) splits them into groups, each compared in full by its own subagent, and merges the groups' rows into one report.

**Then compare.** Read each screenshot beside the design at the same width. An older mockup drawn at another size is compared by proportion, A state the design doesn't draw (an error, a refusal, a narrow screen with no drawing) is compared against the requirements doc and `UI_COMPOSITION.md` instead. List every difference under one category:

- **order**: section order, and what sits above, below or beside what
- **emphasis**: which element leads, by weight, size or colour
- **spacing**: gaps, padding, alignment, how much room each element takes
- **type**: font, size and weight of headings, labels and values
- **colour**: surface, text and accent colours, by theme token
- **shape**: pill or card, link or button, outlined or underlined input, corner radius
- **behaviour**: feedback and states: a notice, a layout that moves when an error appears, a state the design draws differently
- **narrow**: at 390, nothing clipped, squeezed, scrolled sideways or wrapped mid-word

Classify each one:

- **decision**: already recorded in the requirements doc. Cite it.
- **wording or data**: copy that follows `COPY_VOICE.md` and the ticket, or a story's sample data.
- **guide**: the build follows `UI_COMPOSITION.md` where the design doesn't. It needs a section 10 decision.
- **concept**: against an older mockup, which was an unvetted concept refined during the build, a difference of look that breaks no requirement and no rule of the guide. The build stands. A change to what the user can do is never concept: unless the requirements doc records it, it is a defect.
- **filed**: a defect already in an issue. Cite the issue.
- **defect**: anything else, including a build that breaks the guide where the design is silent. **Major** when the user would notice it at a glance or it changes what they can do: order, what leads, a control's kind, a dropped row, a broken narrow layout; **minor** otherwise. A defect whose fix would remove an interaction or a field (a table read-only, a control gone) cites the board region that shows it so; without one it is a question for the human, not a defect.

Write `.scratch/fidelity/<feature>.md`: one table row per difference (`# | Screenshots | Design image | Category | Difference | Class | Severity | Component`; the component, as a file, only for a defect), then the not reviewed states. The builder fixes each defect, or puts it to a human and records the accepted difference in the requirements doc, as the guide class requires too. The change is done when every state was reviewed and the list holds no defect and no unsettled guide difference.

## In a pull request

Attach screenshots to the PR with `gh`'s `--attach`; never commit them. Reference each image in the body file by its path, relative to the body file, and attach the same path; `gh` uploads it and rewrites the reference.

```sh
gh pr edit 189 --body-file .scratch/pr-body.md \
  --attach .scratch/shots/before/biometrics-1440.png --attach .scratch/shots/after/biometrics-1440.png
```

`gh pr create` and `gh pr comment` take `--attach` too, for an image or a video, up to 50 per command. For a before shot, shoot `main` from a worktree (`git worktree add .claude/worktrees/<name> main`, then `pnpm install` there).

## Reviewing

A review of a diff that changes a screen with a design shoots that screen and makes the same fidelity review. Each defect or guide difference is a finding.
