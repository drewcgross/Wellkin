# Routines browse and detail: build handoff

For the build session that implements option E as drawn. Inventory and rules: [handoff.md](handoff.md), [handoff-notes.md](handoff-notes.md). Layout per width: [build-layout.md](build-layout.md).

- **Canvas**: https://claude.ai/artifact/1BNEJ3jkukJPvaExKorers, version `1798606311-3f73`, page "Routines: browse and detail", option E. The board source is the measurement: copy its values, don't estimate from PNGs. Boards that share a width share one template and differ only by initial state, so read one template per width (1440, 820, 390/320) plus the states board. Ignore the "without figures" boards.
- **PNGs**: [approved/](approved/README.md), 01–67, numbered in canvas order. Each row below cites them.
- **Copy**: the canvas keys are `app.*`; the build uses Training's namespace, `modules.training.*` (for example `app.search` becomes `modules.training.routines.search`). Text on the boards is final English; ranges keep U+2060 word joiners around the en dash and a no-break space before units, as the boards do.
- **Widths**: 1440 (and 1920, board 42: same layout, results stop at 896, page at 1120), 820, 390, 320. Spacing below is `calc(var(--spacing) * n)`; n is given. Raw px is the board's own value.

## Components

| Element | Renders it | Notes |
|---|---|---|
| App frame, rail, Training current | existing app shell | Unchanged. |
| Training header and tabs | Core `ModuleHeader` via `TrainingLayout` (`modules/training/src/web/training-layout.tsx`) | Add a Routines tab between Exercises and Your equipment, `modules.training.tabs.routines`, path `/training/routines` in `paths.ts`. |
| Loading, failed | Core `PageLoad` | Boards 53/54, 59/60: Core's own states, nothing local. |
| Not available | Local | Boards 55/61: h2 text-2xl "This routine isn’t available", p "It may have been removed.", link "See all routines". |
| Search | Core `SearchField` | Label "Search routines". 300px wide at 1440; fills its row at 820 and below. |
| All / Yours / Favourites | Core `PillToggle` | Label `app.show`. |
| New routine | Core `Button variant="link"` | 16px plus icon. Top right of results at 1440/820; beside the count on phone. |
| Work / Avoid | Core `PillToggle` | Label "What to do with the muscles you choose". |
| Muscle figures (filter, support, group, thumbnails) | Local, drawn from `muscle-figure.tsx` paths and `anatomy-regions.ts` | `MuscleFigure` comes in 192/224 only, with primary/secondary only. The boards need 102×224, 136×300, 91×200, 80×176, 35×84 and 30×72 (thumbnails use viewBox `8 0 184 440`), a hatch for Avoid and clickable regions. See Raise. |
| Choose by name pills | Local `.mp` button, `aria-pressed` | Pill: text-sm, 1px border-strong, radius full, padding 0 12px, min-h 32 (44 on phone). Selected: accent-surface, border primary, 14px check (Work) or minus (Avoid). |
| Fits my equipment | Local checkbox label, as `exercise-catalogue.tsx` does | 20px box, `accent-color: var(--wk-primary)`. Without equipment: link "List your equipment" + text-sm muted "Then you can find routines that fit it." (boards 50/56). |
| Facets Time, Level, Activity, Your tags | Local fieldsets, as `ExerciseFilters` facets | Legend is a disclosure with count, "Level (1)"; Time and Level open by default. Options in the canvas source. |
| Filters at 1440 | Local panel, always open | Not `FiltersDisclosure`: the board shows a 288px side panel. See Raise. |
| Muscles / Filters sheets (820 and below) | Core `Sheet` | Boards draw them inline (45/46, 49): h2 text-xl, Close, figures 136×300, full-width primary "Show 8 routines" as the footer. Buttons that open them: local `.sb` (flex 1, min-h 44, 600, 1px border-strong, radius-lg, surface), "Muscles (1)", "Filters (2)". |
| Chosen-filter chips | Local `.chip` | accent-surface, 600, no border, radius full, x button "Remove work lower back". |
| Count | Local `p role="status"` text-sm muted | Text in handoff-notes. Core `ResultsCount` exists; see Raise. |
| No matching routines | Local p + Core `Button variant="link"` "Clear search and filters" | Core `NoMatch` exists, with a secondary button; see Raise. Favourites empty: "No favourites yet. Choose the star on a routine to add it." |
| No routines yet | Local card | Board 52/58. Text in build-layout. |
| Result groups | Local; Core `GroupedList` is the nearest | Heading text-base disclosure (chevron rotates 90°) + count text-sm muted. Order: Full body, Upper body, Lower body, Core and hips, Cardio, Mobility, Mixed activities, Required details missing (drawn as "Not ready to use", renamed on #336). With Work chosen: "Primarily works lower back", "Secondarily works lower back". |
| Result row | Local `.wr` | One area opens (name button with a stretched `::after`), the star is its own. Hover `color-mix(in oklab, var(--wk-accent-surface) 50%, transparent)`. Fields in build-layout. |
| Equipment status in a row | Local `.eqb` disclosure (min-h 32) or plain text | Opens what's needed (600) and what you have (muted). Five statuses in handoff-notes. |
| Favourite star | Local, after `FavouriteStar` (`favourite-toggle.tsx`) | 44×44, radius-lg, hover accent-surface, lucide `Star` 20px: on = primary fill, off = muted stroke. Label "Favourite Upper body superset". `FavouriteStar` takes an exercise; routines need their own subject. |
| Made to go together (group cards, 1440) | Local `.cc` card | Whole card opens the group. Border, radius-xl, padding 16px, hover tint + accent-border. Name text-lg, meta, time, a 30×72 thumbnail per routine. |
| Groups as rows (820, phone) | Local `.nr` row | Flex gap 12px, padding 8px, radius-xl. |
| Back link | Local `.bk2` | Muted, min-h 44, chevron. "All routines", "Back to 11 results", or the group name. |
| Previous / next | Local `.nb` icon buttons + "3 of 11" | 44×44, 20px chevrons, opacity .35 disabled at the ends; hidden when opened directly or alone. Labels "Previous routine", "Next routine". |
| Next card (820, phone) | Local `.nx` | min-h 56, radius-2xl, border, padding 8px 16px, 600: "Next" text-sm muted, the routine's name, 20px chevron. Not at 1440. |
| In this group | Local nav of `.mp` pills | Current: accent-surface, border primary, 600, `aria-current="page"`. |
| Make a copy, Restore, Edit | Core `Button variant="secondary"` | 20px icons. Make a copy only when the routine has steps; Restore only when retired; Edit only when you can edit. |
| More actions | Core `ActionMenu` | Label "More actions"; one item, Retire, destructive. |
| Copied banner | Local `role="status"` block | Board 34/38: "Copied to your routines. Changing it won’t change the original." + Dismiss. |
| Routine note | Local | accent-surface, "Note", Show more / Show less (`.mo`, underlined 600, min-h 24). Cut at 200 characters wide, 90 at 820 and phone. |
| Supporting steps (Warm-up, Rest, Instruction, Cooldown) | Local | 20px muted icon, label 600, value. Empty instruction: "Not written yet" muted. |
| Series | Local `section.surface-brand` | Rounds, hint, "Recovery between rounds", members 1a/1b. Hints: "Go straight from one to the other." / "Do these in order each round." / "Alternate these each round." |
| Exercise step | Local card | Name links to the exercise (`.ex`), "Each side" pill, set summary, View sets / Hide sets. |
| Sets table | Local `table.st` | Columns Set, Reps, Load (kg), RIR, Recovery after set ("Recovery" on phone). |
| Muscles and equipment | Local section; legend after `MusclesPanel` | Primary/Secondary swatches 12px radius 2px. "Stretches" for mobility. |
| Equipment list | Local `dl` | Item 600 + text-sm muted line. Links "Update your equipment", "Find routines that fit". |
| Your tags | Local spans + Core `AddAction` | `AddAction` label "Add a tag". Tag spans: radius full, accent-surface, padding 2px 10px; Core `Tag` is h-6 px-2.5. See Raise. |
| Retire done | Core `toast` | "Routine retired" with Undo; Core's success toast has no action. See Raise. |
| Errors | Core `toast.error` | States board 67: "Couldn’t save that. Try again." (star goes back), "Couldn’t copy this routine. Try again.", "Couldn’t retire this routine. Try again." |

Icons are lucide-react, as Training uses; match the board's shapes (Strength `activity`, exercises `dumbbell`-style, time `clock`, fit `check`, note `message-square`, rest `timer`).

## States (board 67)

- Make a copy busy: "Copying…", disabled. Failure: nothing changes, error toast.
- Retire acts at once: the routine shows the retired line, toast "Routine retired" with Undo.
- Favourite failure: the star goes back, error toast.
- A tag that fails to save keeps what you typed.
- Focus everywhere: `outline: 2px solid var(--wk-focus); outline-offset: 2px; border-radius: var(--radius-md)`; stretched name buttons offset -2px; inside `.surface-brand` the focus ring is `--wk-selected`.
- Below 360px: action gap 4px, icons dropped from the action buttons (not the menu), sets table auto layout at text-xs.

## Raise before building

Listed, not resolved. Board and value given.

1. **Values with no token or spacing step**: left panel 288px, results max 896px, page max 1120px, support column 344px, search 300px, 820 Muscles/Filters box 260px (board 62), rounds column 212px with sticky top 24px, by-round value min-width 116px, row columns 74px/124px/214px/44px (1440) and 208px (820), facet grid `minmax(112px, 1fr)` column-gap 2px, label gap 6px, swatch 12px, figure gaps 12px/20px/10px/4px, `.cc` padding 16px, `.nr` padding 8px gap 12px, `.nx` min-h 56 padding 8px 16px, tag padding 2px 10px, pill padding 0 12px, context box close margin -12px and actions padding-left 20px (board 48), margin-top -8px under the header (phone, 820), disabled opacity .35, figure hover `brightness(.8)`, hatch pattern 9×9 with a 4px stripe.
2. **Colour mixes not in the theme**: row and card hover `color-mix(in oklab, var(--wk-accent-surface) 50%, transparent)`; series member rules `color-mix(in oklab, var(--wk-on-brand-surface) 22%, transparent)` (matches `.surface-brand-tokens --wk-border`, so that class may cover it).
3. **Training's `MuscleFigure` (`modules/training/src/web/muscle-figure.tsx`) missing props**: size (only 192/224), Avoid hatch, the context tint (primary shown as `--wk-figure-secondary`, board 48), clickable regions with hover. Boards 41–49, 35, all support sections.
4. **Favourites and tags are exercise-scoped**: `FavouriteStar`/`useFavourite` take a `FavouriteSubject` exercise; `PersonalTags` takes an exercise. Routines need the same for a routine.
5. **Core `toast.success` has no action**: "Routine retired" with Undo (states board 67) can't be drawn with it.
6. **Filters drawn locally where Core differs**: at 1440 a 288px always-open side panel instead of `FiltersDisclosure` (which opens inline from 768px); at 820 the boards use sheets, where `FiltersDisclosure` would open inline. Muscle choosing has no Core equivalent.
7. **Local where Core has a component**: count as a plain `p` (Core `ResultsCount`); no match as text + link button (Core `NoMatch` uses a secondary button); tags as spans 2px 10px (Core `Tag` h-6 px-2.5); Copied as a banner rather than a toast; back and previous/next drawn locally.
8. **Pill height differs by width**: `.mp`/`.chip` min-h 32 at 1440 and 820, 44 at 390/320; board doesn't use `pointer-fine:` as Core does.
9. **UI_COMPOSITION.md conflicts**: a routine opens on its own page, not List and detail (5, accepted in handoff.md row 2); result rows have no closing chevron (4, Cards: "holding the name, facts and a closing chevron") and the star has no divider; group cards are bordered cards in a list.
10. **No board**: retired Wellkin routine page (use board 17 with the text in handoff-notes), several series, imperial units: all per handoff-notes. (Copying…, the Retire toast and the failures are on the states board, 67.)
