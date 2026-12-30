# Routines browse and detail: handoff

Browsing routines and reading one routine, on wide (1440) and narrow (390) screens, light theme. Ticket [#296](https://github.com/drewcgross/Wellkin/issues/296) on the Training map (#230). Requirements: `docs/requirements/training/ROUTINE_REQUIREMENTS.md` (R-n), `ROUTINE_ACCEPTANCE.md` (A-n), `ROUTINE_EDITOR_DECISIONS.md` (ED), and the discovery parts of `EXERCISE_LIBRARY_REQUIREMENTS.md` (EL-n). Decisions from earlier tickets: #290 composition, #293 targets, #294 changed and retired exercises. UIC = `UI_COMPOSITION.md`. T = the ticket.

The editor is designed separately ([`../routine-editor/`](../routine-editor/handoff.md), approved). This screen is where the editor is opened from and returned to, and it reads the same prescription without editing it.

`exercise-library/` holds screenshots of the built Exercise Library (catalogue, an exercise's detail with its muscle figure, the filters sheet at 390). The design system holds only Core components, so these are the reference for the Training patterns this screen reuses (T: "Reuse the Exercise Library's patterns"): the catalogue panel, the muscle figure and legend, the facts block, Fits my equipment.

## Approval

Approved by the human on 2026-12-29: option E on the "Routines: browse and detail" page of the "Wellkin Biometrics" canvas, https://claude.ai/artifact/1BNEJ3jkukJPvaExKorers, version `1798606311-3f73`. Only boards titled "E:" are approved; the three "without figures (not chosen)" boards are for comparison. The boards are rendered in [`approved/`](approved/README.md). [`handoff-notes.md`](handoff-notes.md) is the human's handoff: the rules behind the boards (headings, Work and Avoid, equipment statuses, time estimate, retired routines), the answers to the gaps below (its section 6), the requirements changes (section 7) and what the boards don't draw (section 9). The build waits until the module's remaining screens are designed.

Challenges to the guide, accepted with the design:

- A routine opens on its own page with previous and next, not beside the list (UIC 5): a prescription is too long to read beside the results.
- Find routines by muscle (Work and Avoid on the figure) is added; the requirements had no muscle search.

## Inventory

### Destination and page

| # | Row | Source |
|-|-|-|
| 1 | Routines as a Training tab beside Exercises and Your equipment; Training heading and tabs above | R-7; UIC 3 |
| 2 | List and detail: the catalogue beside the open routine at 1440; at 390 they take turns, the detail with a back link to the list. **Answered:** a routine opens on its own page at every width, with previous and next (see Approval) | R-7, EL-2; UIC 5, 9 |
| 3 | The list's main action "New routine" in the catalogue header (opens the editor) | R-1; UIC 4, 5 |
| 4 | Every view has an address: the open routine; filters survive the trip to a routine and back; search text stays out of the address | UIC 3; #241 |

### Catalogue

| # | Row | Source |
|-|-|-|
| 5 | Search by routine name, with clear | R-7, A-8 |
| 6 | All / Favourites | R-7, A-8 |
| 7 | Fits my equipment: on, off, and equipment not set up (offers setup, as the library does) | R-8, EL-3; #239 |
| 8 | Filters (n), inline at 1440 and a sheet at 390, Clear filters, result count | R-7; #241 |
| 9 | Filter: experience level (Beginner, Intermediate, Advanced; "not specified" routines are never hidden by default) | R-7, A-8 |
| 10 | Filter: your tags | R-7, A-8 |
| 11 | Filter: activity, derived from the routine's exercises (a routine can match several) | R-7 |
| 12 | Filter: made by Wellkin / you (answered by "Yours"; no separate filter) | R-1, R-7 |
| 13 | Filter: includes retired exercises | R-9, A-9; #294 |
| 14 | Show retired routines (off by default) | R-1, R-7 |
| 15 | Row: name, its most useful fact, "Yours" for a personal routine, favourite star as its own area | R-7; UIC 4 |
| 16 | Row: subtle indication when it includes a retired exercise | R-9; #294 |
| 17 | Row: a retired routine marked "Retired" when shown | R-1 |
| 18 | Row: a routine that isn't ready to use (own, incomplete or empty) | R-10; ED Ready |
| 19 | Long routine names wrap | UIC 9 |
| 20 | No matching routines, with Clear filters | A-8; UIC 7 |
| 21 | No routines at all (a new user, before any Wellkin routines exist): says what a routine is, with New routine | A-8; UIC 7 |
| 22 | Loading and failed to load (retry) | A-8; UIC 7 |

### Routine detail

| # | Row | Source |
|-|-|-|
| 23 | Heading: routine name, favourite toggle | R-1, R-7 |
| 24 | Quiet metadata: Wellkin routine / your routine, experience level (or nothing when not specified) | R-1, R-7 |
| 25 | Description and the routine's note, each shown only when set | R-1, R-4 |
| 26 | Actions: your routine: Edit, Make a copy, Retire (Restore when retired); Wellkin routine: Make a copy only | R-1, A-6; UIC 4 |
| 27 | Your tags on the routine, with Add a tag | R-7, A-6 |
| 28 | Activities: derived categories, possibly several | R-7, A-7 |
| 29 | Equipment needed, derived: items needed together and alternatives ("Dumbbells or Kettlebells"); No equipment; some exercises' equipment unknown | R-8, A-7; #239 |
| 30 | Fit with your equipment: fits, doesn't fit (what's missing), unknown for some, equipment not set up; advisory, never "safe" or "suitable" | R-8, A-7 |
| 31 | Muscle summary on the front/back figure: primary if any exercise has it as primary, secondary otherwise; text legend; some exercises without muscle information; figure omitted when none has any | R-7, A-7, EL-5; #242 |
| 32 | Prescription, read-only, in order: exercise steps with their sets (warm-up and working, targets fixed, range, To failure, blank), recovery between sets | R-2, R-3, R-4, R-5 |
| 33 | Series: rounds, its lettered members, recovery between rounds, a member varied by round; several series | R-3; ED |
| 34 | Warm-up, cooldown, rest (duration fixed, range or none), instruction | R-2, R-5 |
| 35 | Distance or duration with pace, and the estimate of the other, labelled as an estimate | R-4; ED |
| 36 | Notes on the routine, a step, a set, a series, recovery | R-4; #293 |
| 37 | Retired exercise: "Retired" tag on its step, still readable | R-9, A-9; #294 |
| 38 | Exercise changed since adopted: quiet indication, owner only, on the detail too; targets read in the adopted meaning | R-9, A-10; #294 |
| 39 | Removed exercise: neutral "Removed exercise", targets still readable | #294 |
| 40 | Readiness of your routine: not ready, with what to fix in the editor; empty routine (named, no steps) | R-10, A-4; ED Ready |
| 41 | Retired routine: marked, with Restore | R-1 |
| 42 | Single-activity routine with no targets (a hike) reads simply | R-2, A-4 |
| 43 | Mixed routine (strength, cardio, martial arts) | A-3, A-7 |
| 44 | Long routine: many steps, long exercise names | UIC 9 |
| 45 | Loading, failed to load, not found | UIC 7 |
| 46 | No Start workout action | R-10 |

## Gaps

### Requirements leave open

1. **Tab order**: Exercises, Routines, Your equipment, or Routines first. Routines is what users come to do more often once it exists.
2. **Grouping the catalogue**: exercises group by activity, but a routine can have several. Options: no groups; Wellkin / yours; by level.
3. **The row's useful fact**: activities, exercise count, estimated duration, level, or equipment (as exercise rows show).
4. **Detail order**: summary (activities, equipment, muscles) before or after the prescription; the prescription is what a user reads to decide, the summary is quicker.
5. **Detail beside the list**: UIC 5 puts it beside when users move between items often; a long prescription may want a page of its own.
6. **Exercise links**: whether an exercise in the prescription opens its exercise detail, and where back leads.
7. **Copy of your own routine**: R-1 says users *duplicate* their own and *copy* system ones. One "Make a copy" for both, as the library does, unless shown otherwise.
8. **Estimated total duration** of the routine: not required. Only per-step estimates are decided (ED).
9. **Not-ready routines in the list**: whether rows mark them, or only the detail does.
10. **Your tags filter** with no tags yet, and **Fits my equipment** applied to routines with unknown equipment (EL hides and counts unknowns, #239).
11. **Retire confirmation** and what Retire says about the routine's use (none yet: no plans exist).
12. **Changed indication for Wellkin routines**: #294 gives it to the owner; an administrator's view belongs to #297.

### Out of this screen

- Administering system routines and their dependencies: #297.
- Editing: the approved routine editor.
- Starting a workout: Workout Logging.

## Decisions

Settled by the human on 2026-12-29 with option E; written back to `ROUTINE_REQUIREMENTS.md` and `ROUTINE_BROWSE_DECISIONS.md`. The rules behind them are in [`handoff-notes.md`](handoff-notes.md).

| Gap | Outcome |
|-|-|
| 1 Tab order | Exercises, Routines, Your equipment |
| 2 Grouping | By body area and activity (headings in the notes, section 3); by "Primarily works" and "Secondarily works" once a muscle is chosen |
| 3 Row fact | Primary muscles, then time, level and equipment status |
| 4 Detail order | Steps first; "Muscles and equipment" beside them wide, after them on phone |
| 5 Beside the list | Own page at every width, with previous and next (inventory row 2) |
| 6 Exercise links | The name opens the exercise; back returns to the routine at the same place (not drawn) |
| 7 Copying your own | "Make a copy" for both |
| 8 Total duration | Shown, by the time-estimate rules |
| 9 Not-ready routines | Marked, under their own heading |
| 10 Tags; unknown equipment | Tags filter hidden until there is a tag. Fits my equipment hides unknown equipment and counts it |
| 11 Retire confirmation | None: acts at once, with Undo |
| 12 Changed exercises, Wellkin routines | Not shown to users; the administrator's view is #297 |
| Row 12 "Made by" filter | None; "Yours" answers it |
| Additions | Find routines by muscle (Work, Avoid), groups of routines, the five equipment statuses, retired routines in groups |

## Brief

Paste into Claude Design on the web:

> Using the **Wellkin** design system, design **Routines** in the Training module: a List and detail page where a user finds a routine to follow or adapt, and reads one before using it. Users search and filter their own and Wellkin's routines, mark favourites, tag their own, check whether a routine fits the equipment they have, and read a routine's full prescription, what it trains and what it needs. From here they open the editor, make a copy, or retire their own.
>
> Constraints: `UI_COMPOSITION.md` (sections 3–5, 9), `UI_COMPOSITION_BEHAVIOUR.md` (search and filtering, states), `docs/requirements/training/ROUTINE_REQUIREMENTS.md` (R-1, R-7 to R-10) and `ROUTINE_EDITOR_DECISIONS.md`, and the design system's conventions: tokens only, text through keys, Core components. Light theme only.
>
> Every row of the **Inventory** in `docs/reference/routines-browse/handoff.md` appears, and each of its **Gaps** is answered by the design or listed as open.
>
> This must read as part of the Exercise Library, which is already built: `docs/reference/routines-browse/exercise-library/` shows its catalogue panel, filters, an exercise's detail and the front/back muscle figure. Reuse those patterns: search, All / Favourites, Fits my equipment, Filters (n), favourite stars as their own area, the muscle figure with its Primary / Secondary legend, quiet metadata under the heading. The prescription reads like the approved routine editor (`docs/reference/routine-editor/approved/`): the same order, set rows, series on the dark brand surface with rounds and recovery, warm-up and rest lighter, durations like `5 min`, `1:30`, `2–3 min`, but as text, with nothing that looks editable.
>
> Start with **2 or 3 structurally different directions** (for example: detail beside the catalogue vs its own page; summary first vs prescription first; how the catalogue groups and what each row says). Once one is chosen, make it a canvas I can click through, with boards at 1440 and 390 for: the catalogue with a routine open; filters open; Fits my equipment not set up; no matching routines; no routines at all; a strength routine; a routine with supersets and a circuit; running intervals with pace and estimates; a single hike with no targets; a mixed routine whose equipment is partly unknown and muscles partly missing; a routine with retired, changed and removed exercises; your own routine not ready; an empty routine; a retired routine; loading and failed to load. Draw or rule out each state of the state checklist in `docs/agents/visual-check.md` (hover, focus, selected, disabled, error, empty, busy; widths 320, 390, 820, 1440).
>
> Must not change: the Training heading and its tabs; the Exercise Library's patterns; the editor's approved way of showing a prescription; no Start workout action; summaries never claim a routine is safe, suitable, intense or adequate.
>
> Where a guideline makes this screen worse, say so under **Challenges** and draw what you'd do instead.
