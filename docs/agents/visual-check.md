# Visual check

A UI change with a design (a mockup under `docs/reference/`) is done when screenshots of the change match the mockup at desktop and phone widths. The mockup governs how its screen looks: order, emphasis, colour, spacing and component shape. When a ticket's wording and the mockup disagree on layout, build the mockup and note the difference in your report. Wording follows `COPY_VOICE.md` and the ticket.

Composition follows `UI_COMPOSITION.md`. A mockup whose composition conflicts with that guide is raised, never resolved silently: follow section 10 of `UI_COMPOSITION.md`.

## Mockups

Each design PDF has its pages rendered as PNGs in a folder beside it. Read the PNG for the screen you are building:

| Design | Pages |
| --- | --- |
| `Wellkin_Biometrics_UI_UX_Design_Concept.pdf` | `biometrics-design/` (overview, measurement detail, recording sheet, components, groups, visual language) |
| `Wellkin_CMS_UI_UX_Design_Concept.pdf` | `cms-mockups/` (Content Studio, entry editor, page editor dock, preview, Show it, lifecycle). Its `README.md` lists where the build deliberately differs. |
| `user-account-design/Wellkin_Account_UI_UX_Design_Concept.pdf` | `user-account-design/` (user menu, personal details, account and avatar, preferences, security, handoff). Its `README.md` lists where the build deliberately differs. |

A new PDF gets its own folder of PNGs in the same change that adds it:

```sh
python -c "import pymupdf, sys; d = pymupdf.open(sys.argv[1]); [p.get_pixmap(dpi=110).save(f'{sys.argv[2]}/{i + 1}.png') for i, p in enumerate(d)]" <pdf> <folder>
```

Then rename each PNG for its screen and add a row above. PyMuPDF (`pymupdf`) is the only Python package this expects; nothing else here needs Python.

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

## Comparing

Read each screenshot beside its mockup page and list every difference in:

- section order, and what sits above, below or beside what
- which field leads a row and which is emphasised (weight, size, colour)
- surface and text colours: Evergreen, Soft Mint, the green text links
- component shape: pill or card, link or button, how much space it takes
- the 390 layout: nothing clipped, squeezed or wrapped mid-word

Fix and shoot again until the list holds only wording and data differences. Report the screenshot paths and any layout difference you kept, with the reason.

## In a pull request

Attach screenshots to the PR with `gh`'s `--attach`; never commit them. Reference each image in the body file by its path, relative to the body file, and attach the same path; `gh` uploads it and rewrites the reference.

```sh
gh pr edit 189 --body-file .scratch/pr-body.md \
  --attach .scratch/shots/before/biometrics-1440.png --attach .scratch/shots/after/biometrics-1440.png
```

`gh pr create` and `gh pr comment` take `--attach` too, for an image or a video, up to 50 per command. For a before shot, shoot `main` from a worktree (`git worktree add .claude/worktrees/<name> main`, then `pnpm install` there).

## Reviewing

A review of a diff that changes a screen with a mockup shoots that screen and makes the same comparison. Each layout difference that the implementer didn't report, or that the mockup's known deviations don't cover, is a finding.
