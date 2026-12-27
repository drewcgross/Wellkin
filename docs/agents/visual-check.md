# Visual check

A UI change with a design is done when screenshots of the change match the design at desktop and phone widths. The design is the folder the ticket links under `docs/reference/<feature>/`: an approved artboard's PNGs at 1440 and 390 and its `handoff.md` (inventory, component mapping, decisions), or, for older screens, a mockup and its README. The design governs how its screen looks: order, emphasis, spacing, type, colour and shape. When a ticket's wording and the design disagree on layout, build the design and raise the difference. Wording follows `COPY_VOICE.md` and the ticket.

Composition follows `UI_COMPOSITION.md`. A design whose composition conflicts with that guide is raised, never resolved silently: follow section 10 of `UI_COMPOSITION.md`.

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
- Pick the persona whose data fills the screen. The default, `long-history` (Lena Long), has the most readings and the only picture avatar; `sparse`, `new` and `edge` show the thin and empty states and initials. Administration screens (`system/content`, `system/content/modules.biometrics`) need `--persona admin` (Alex Admin).

### States no route reaches

```sh
pnpm shoot --story app-frame--user-menu-open --story account-avatar-dialog--initials
```

`--story <id>` shoots a Storybook story once its play function has finished, at the same widths, beside any routes. Use it for an open menu, a dialog part-way through, or a failure. The id is the one in Storybook's URL (`?id=`); an unknown id names the index that lists them. It needs no Docker. When no story ends in the state you need, add one whose play leaves it there, as `App/Frame`'s `UserMenuOpen` does.

Read each PNG directly; don't crop or process it. To see a part closer, shoot a story of that component alone.

## Fidelity review

The review is done by an agent that did not build the change, so it isn't anchored on the builder's choices. Read each screenshot beside the design at the same width and list every difference, each with the component that renders it:

- **order**: section order, and what sits above, below or beside what
- **emphasis**: which field leads a row and which is emphasised (weight, size, colour)
- **spacing**: gaps, padding, alignment, how much room each element takes
- **type**: size, weight and font of headings, labels and values
- **colour**: surface and text colours: Evergreen, Soft Mint, the green text links
- **shape**: pill or card, link or button, outlined or underlined input
- **narrow**: at 390, nothing clipped, squeezed, scrolled sideways or wrapped mid-word

Check the inventory too: every row in `handoff.md` appears in some screenshot. A missing row is a difference.

Each difference is fixed, or put to a human and recorded in `handoff.md` (or the mockup's README) as an accepted decision. The change is done when the list holds only recorded decisions and wording and data differences. Report the screenshot paths and each recorded decision.

## In a pull request

Attach screenshots to the PR with `gh`'s `--attach`; never commit them. Reference each image in the body file by its path, relative to the body file, and attach the same path; `gh` uploads it and rewrites the reference.

```sh
gh pr edit 189 --body-file .scratch/pr-body.md \
  --attach .scratch/shots/before/biometrics-1440.png --attach .scratch/shots/after/biometrics-1440.png
```

`gh pr create` and `gh pr comment` take `--attach` too, for an image or a video, up to 50 per command. For a before shot, shoot `main` from a worktree (`git worktree add .claude/worktrees/<name> main`, then `pnpm install` there).

## Reviewing

A review of a diff that changes a screen with a design shoots that screen and makes the same fidelity review. Each difference that is neither fixed nor recorded as a decision is a finding.
