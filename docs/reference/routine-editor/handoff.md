# Routine editor: handoff

The routine editor: building and editing a routine on wide (1440) and narrow (390) screens, light theme, including picking exercises from the library (panel, filters, preview). Ticket [#295](https://github.com/drewcgross/Wellkin/issues/295), with its composition and target decisions in #290 and #293. Requirements: `docs/requirements/training/ROUTINE_REQUIREMENTS.md` (R-n), `ROUTINE_ACCEPTANCE.md` (A-n), and the discovery parts of `EXERCISE_LIBRARY_REQUIREMENTS.md` (EL-n). The 31 boards in this folder (see `README.md`) are the human's worked design, drawn with no design system. They are the reference to redraw on the Wellkin design system: keep their hierarchy and how series, sets, recovery, targets and durations read. Boards are cited by number. Tablet (09, 10) and 320 (17) are extra reference, not required widths.


## Approval

Approved by the human on 2026-12-28: the "Routine editor" canvas, https://claude.ai/artifact/3NhwQPeNU8B9HGKf7LFXB7, at version `1798489517-7374`. Its 50 boards are saved as PNGs in [`approved/`](approved/README.md). The build works from [`build-handoff.md`](build-handoff.md) (components, values, menus) and [`design-system-changes.md`](design-system-changes.md) (what moves into `@wellkin/core/web` first), with this note's Inventory and Decisions. The numbered boards in this folder are the earlier reference; where they differ from the approved boards, the approved boards win.

## Inventory

| # | Row | Source | Reference board(s) |
|-|-|-|-|
| 1 | Page: Focused task "Edit routine", with a back link or breadcrumb to the routine (long name truncated) | T (name the pattern); UIC 3, 5 | 01, 11, 31 |
| 2 | Routine name: an editable heading; required for a routine to be ready | R-1, R-10 | 01, 11, 28, 31 |
| 3 | Level: Beginner, Intermediate, Advanced or Not specified (the default) | R-7 | 01, 11 |
| 4 | Routine description and routine note, each optional, added with "+ Add"; the note is separate from the description | R-1, R-4, #293 | 01, 11 (closed only) |
| 5 | Steps: one ordered list; exercise steps and series numbered, supporting steps lighter | R-2, R-10, #290 | 03, 12 |
| 6 | Readiness line: "Ready to use", or what still blocks it, with a count; not an error | R-10, #290 | 01, 28, 29 |
| 7 | Exercise step, simple: N identical sets with one shared prescription edited in place | R-3, #290 | 01, 11, 22 (step 4) |
| 8 | Exercise step: which of the exercise's fields a set shows first, and a choice to switch (Reps, Time or To failure) | #293 (left to the prototype); T comment | 21, 22, 26, 30 |
| 9 | Exercise step, sets varied: "Customize individual sets" opens a set table, one row per set, one column per field | R-3, A-1 | 03, 12, 17 |
| 10 | Warm-up sets marked apart from working sets; "+ Add set", "+ Add warm-up set" | R-3, A-1, #290 | 03, 12, 22 |
| 11 | A set can use a different field from its siblings (Set 3 as hold, the rest reps) | #293 (each set chooses) | 31 |
| 12 | Exercise step closed after Done: a structured summary (warm-up/working counts, grouped set lines, recovery, note count); "Edit sets" reopens | R-10 | 05, 13, 22 |
| 13 | Set note: an icon on the set, the note under its row | R-4, #293 | 03, 12, 31 |
| 14 | Exercise step note | R-4, #293 | none (only "2 notes" summary, 05) |
| 15 | Recovery between sets: optional, one per exercise step, fixed, range or blank | R-5, #290 | 19 (step 3), 22, 30 |
| 16 | No recovery after the last set or round | R-5, A-1 | 03, 12, 19 |
| 17 | Targets: fixed value, range (5:30–6:00, 2–3 min), blank shown as "–", never 0 | R-4, A-5, #293 | 01, 08, 18, 27 |
| 18 | To failure for repetitions (and hold), in place of a value | R-4, A-5, #293 | 01, 03, 22, 31 |
| 19 | Load in the exercise's unit, RIR, hold and duration in seconds or minutes | R-4, #293 | 01, 22, 24, 26 |
| 20 | Distance or duration target, never both, with an optional pace. The missing value shows as an estimate | #293 (combinations) | 08, 18, 19 |
| 21 | Imperial setting: lb, mi, yd follow Preferences | R-4, #293, TF-3 | 21 |
| 22 | Series: rounds (1 or more) with − / +, its members indented and lettered (1a, 1b), its extent clear | R-3, R-10, A-2, #290 | 01, 20, 23, 24 |
| 23 | Series member: one prescription, edited inline, or different targets by round; with its own note | #290, #293 | 23, 26 |
| 24 | Recovery between rounds: optional; "+ Add recovery between rounds" when blank; range allowed | R-5, #290 | 08, 25, 31 |
| 25 | Superset: a two-exercise series | A-2 | 01, 23 |
| 26 | Circuit: a series of many exercises | A-2 | 24 |
| 27 | Several series in one routine, with rests between | A-2 | 20, 23 |
| 28 | Run/walk intervals: warm-up, a series of run and walk exercise steps, cooldown | R-5, A-3 | 25 |
| 29 | Timed-hold mobility routine, no reps or load forced | A-3 | 26 |
| 30 | Single activity (a walk or hike) with no targets | R-2, A-4 | 18 (step 3), 27 |
| 31 | Warm-up and cooldown steps: duration fixed, range or blank, plus note | R-2, #290, #293 | 03, 22, 25 |
| 32 | Rest step: duration fixed, range or blank, plus note | R-5, #290 | 03, 12 |
| 33 | Instruction: free text placed in the sequence | R-2, #290 | 03, 26, 31 |
| 34 | Add a step: Exercise, Series, Warm-up, Cooldown, Rest, Instruction | R-2 | 01, 11 |
| 35 | Step ⋯ menu: reorder, move into or out of a series, duplicate, remove | R-2, T | 20 ("Move into" only) |
| 36 | Moving a step into a series: choose an existing series or a new one | R-3, T | 20 |
| 37 | Empty routine: named, no steps; says what to add; saveable but not ready | R-10, A-4 | 28 |
| 38 | Incomplete routine: readiness names what blocks it and links to it; the field marked | R-10, #290 | 29 |
| 39 | Empty series: saveable, not ready | #290 | 29 |
| 40 | Retired exercise kept in a step, marked to need attention | R-9, A-9 | 30 |
| 41 | Exercise changed in the library since it was adopted; its material difference reviewable | R-9, A-10 | 30 |
| 42 | Long routine and exercise names wrap; mixed fields per set | R-10; UIC 9 | 31 |
| 43 | Save and Discard in the app's save bar; status (unsaved, saving, saved, failed); Save off when nothing changed | R-10; UIC 6 | 01, 03 |
| 44 | Save bar pinned at laptop height (1440 × 820) and on phone | UIC 5, 9 | 04, 11 |
| 45 | Exercise library beside the routine at 1440 (contextual panel); full screen on phone with Done | R-8, R-10, T | 01, 14 |
| 46 | Where an exercise will be added: end of routine, into a series, or after a step; "Add to end" resets it | T (adding) | 03, 10, 14 |
| 47 | Library search, All / Favourites, Filters (n), count, Clear filters | R-8, EL-2; UIC 6 | 01, 06, 15 |
| 48 | Filters: Fits my equipment, Activity, Family, Muscle group, Equipment, Your tags; inline at 1440, open in the panel on phone | R-8, EL-2, EL-3 | 06, 15 |
| 49 | Results grouped by activity category with counts, groups collapsible | EL-2; UIC 6 | 01, 03 |
| 50 | Library row: name, "In routine" marker, favourite toggle, add | R-8, EL-2 | 01, 14 |
| 51 | Exercise preview: description, front/back muscles with legend, equipment, "Add to …"; a popover at 1440, a sheet on phone | EL-2, EL-5 | 07, 16 |
| 52 | No Start workout action | R-10 | all (none shown) |

## Gaps

### (a) Boards show, no requirement states

1. **Recovery per set** ("Recovery after set" column, 03, 08; "↳ Recovery" per row, 12, 19, 31; "Recovery varies by set", 05, 22). #290: recovery is once per exercise step; sets get none.
2. **Varying a member by round** ("Edit rounds", "Rounds 1–2 · … / Round 3 · …", 03, 05, 23, 31). R-3, #290 and GLOSSARY Series: every round the same; one prescription per member.
3. **Series labels** (Superset, Intervals, Series) with a hint that changes with them ("Go straight from one to the other." / "Do these in order each round." / "Exercises here repeat together each round."). The model has no series name; R-3 bars semantic differences for labels.
4. **"Completion target: Distance | Duration"** (08, 19, 21). R-4 and #293: no target is a completion condition, and distance and duration may both be set.
5. **Pace as a target** (min/km, min/100 m, 08, 18, 19, 21, 25). Pace is not one of #293's eight fields; #293 reaches pace through distance + duration.
6. **Estimated duration or distance** ("Estimated duration: 27:30–30 min", 08, 18, 19, 21). Not stated; it's a derived value (UIC 2.8).
7. **A unit choice per target** (km/mi select, 08, 19, 21). #293: targets follow the field's unit and the Preferences unit system. In 21 (imperial), the interval run still reads 400 m with min/mi.
8. **Readiness flags optional targets** ("Warm-up needs a time", "Reps not set", an empty note step, 29). R-4: an absent target isn't incomplete; don't warn about omissions. #290 counts only name, an exercise step, non-empty series, access and valid targets.
9. **"Replace"** on a retired exercise and **"Got it"** on an updated one (30). R-9 asks for review of the material difference, not just an acknowledgement. Substitution is deferred (A, Completion).
10. **Step numbering skips** warm-up, rest, cooldown and note steps (03, 12).
11. **"In routine" marker** in the library (01, 14).
12. **Adding target banner** ("Adding to #1 – Superset", "Adding after 2 Barbell back squat", "Add to end", 03, 10, 14), and the series showing "Adding here from the library".
13. **"Each side."** written as a member note (23, 26), though laterality is the field's meaning (#293).
14. **Rounds and recovery − / + steppers** and the series drawn on a dark brand surface (all series).
15. **Phone boards draw no app frame** (11–31): no global navigation. UIC 3 says it adapts; only a dedicated experience may reduce it.
16. **Placeholders** "[57 MORE EXERCISES]", "[COUNT]", "[OTHER CATEGORIES]" (03, 05, 08, 10): how a long group shows isn't stated.
17. **"Instruction"** labels the note step and its add button. GLOSSARY and #290: "Note step"; "Instruction" is avoided.
18. **Dark theme** (02): out of scope. Light only.

### (b) Requirements need, no board shows

1. **Reorder** (R-2, T): no drag, no move up/down; the ⋯ menu is shown only with "Move into" (20).
2. **Move out of a series**, **duplicate** and **remove** a step or set (R-2): not shown.
3. **Rest or note step inside a series** (#290): not shown.
4. **Exercise step note** and notes on warm-up, cooldown, rest, series and recovery (#293): only set and member notes are drawn. Note limits (2000 or 500 characters) aren't shown either.
5. **Routine description and note filled in** (R-1, #293): only "+ Add" is drawn.
6. **Invalid values and their feedback** (R-10, A-5, #293): out of bounds, range low ≥ high, To failure with RIR, a whole-number rule. 29 marks a 0 but shows no message.
7. **Save failed, saving, saved, changed elsewhere, leaving with unsaved changes** (R-10; UIC 6, 7).
8. **Loading** of the editor and the library; **library error**; **no matching exercises** with reset (A-8, EL-2; UIC 7).
9. **New routine** (create) vs edit: 28 is headed "Edit routine" with a placeholder name. Whether an unnamed routine can be saved isn't shown (R-10).
10. **Assistance, band and setting (text) targets**; **per-side and per-implement load** (R-4, #293): not shown.
11. **Mixed martial arts routine** (A-3): not shown.
12. **Equipment availability or mismatch** for the routine (R-8): only the library filter is shown.
13. **The material difference** of an updated exercise (R-9, A-10): the board has only "Updated in the library".
14. **How "after a step" is chosen** as the adding position (10): the trigger isn't drawn.
15. **Inaccessible or unauthorized exercise references** (R-10, A-6): not shown.
16. **Keyboard reorder and announcements** (UIC 9): not shown.
17. **Derived summaries** (activities, equipment, muscles; R-7): not on the editor boards. Decide whether the editor shows them or only the routine's page does.

## Decisions

Settled by the human on 2026-12-27 and 2026-12-28; written back to `ROUTINE_EDITOR_DECISIONS.md`.

| Gap | Outcome |
|-|-|
| a1 Recovery per set | Both: once per exercise step, or per set where sets vary |
| a2 Varying by round | Kept: rounds repeat by default, and an exercise in a series may have different targets by round |
| a3 Series labels | Kept: label chosen from the series' shape, hint explains it, nothing stored |
| a4 Completion target | Reframed: the author says what the target is (distance or duration, load and reps); never an end condition |
| a5 Pace | A target in its own right (min/km, min/mi) |
| a8 Readiness | Ready = a name, at least one exercise, no empty series, no empty instruction and no invalid value; optional targets and times are never flagged |
| a9 Replace, Got it | Kept: Replace swaps in this routine only; not substitution |
| a7 Imperial board | Distances, loads and paces follow the imperial setting. A track distance such as 400 m stays in meters |
| a14 Series surface | Kept from the boards: series sit on the dark brand surface (`--wk-brand-surface`), a contrast point that may become a design element elsewhere |
| b9 Unnamed save | A name is required to save |
| a17 "Instruction" | The standalone step is an "Instruction". "Note" is guidance on a routine, step or set |
| b1, b2, b7, b6, b8 | Drawn in the redesign: reordering, moving out of a series, the save bar's states, an invalid value, no matching exercises |

### Proposed defaults (the human can overrule at artboard review)

- a6 Estimated duration or distance: shown, labelled as an estimate (UIC 2.8).
- a7 Units: each target follows the field's unit and the Preferences unit system; no unit select per target. A track distance stays in meters.
- a13 "Each side": shown from the exercise's laterality, not typed as a note.
- a15 Phone: the app frame stays (UIC 3).
- a16 Placeholders: real lists, collapsed with a count.
- b17 Derived summaries: on the routine's page, not the editor.
- The remaining (b) gaps (notes on every level, special targets, mixed routine, equipment, update difference, inaccessible references, keyboard) follow shared patterns and are covered in the build's stories, not drawn.

## Brief

Paste into `/design`:

> Using the **Wellkin** design system, design the **routine editor** (Training): a Focused task page for building and editing a routine, with exercise picking from the library beside it on wide screens and in a sheet on narrow ones.
>
> Redraw the reference boards in `docs/reference/routine-editor/` (see its `README.md`; boards 01, 03–08 at 1440 and 11–31 at 390) on the design system's components and tokens. **Keep their hierarchy and how they read**: series as one framed group on the dark brand surface (`--wk-brand-surface`, as the boards draw it) with its rounds and recovery, sets as rows, warm-up sets set apart, recovery and targets in place, durations like `5 min`, `1:30`, `2–3 min`. Change only what the design system or the decisions below force, and list each change.
>
> Read first: `UI_COMPOSITION.md` (sections 2–5, 9), `UI_COMPOSITION_BEHAVIOUR.md` (sections 6–7), `docs/requirements/training/ROUTINE_REQUIREMENTS.md` and `ROUTINE_EDITOR_DECISIONS.md`, and `docs/reference/routine-editor/handoff.md`: its **Inventory** is the list of what must appear, and its **Decisions** and **Proposed defaults** override the boards. Use the design system's conventions: tokens only, text through keys. Light theme only.
>
> Draw artboards at **1440 and 390** for: the editor with a strength routine (varied set, warm-up sets, per-set recovery); a superset and a circuit; running intervals with warm-up, cooldown and a pace target; a timed-hold mobility routine; a single hike; a new empty routine; an incomplete routine (what "not ready" shows); retired and updated exercises; long names; the library with filters and an exercise preview, and no matching exercises; reordering a step; moving a step into and out of a series; an invalid value with its message; and the save bar unsaved, saving, saved and failed. Plus 1440 at laptop height (820) with the save bar pinned.
>
> Must not change: the requirements, the decisions, the app frame, the shared save bar and its states, and any field the inventory lists. Never drop a field, even an optional one.

The design's review later changed the requirements and decisions on the human's direction: rounds may vary an exercise's targets, distance or duration (never both) with pace as its own target, Discard asks first, and the time display rules. They are recorded in `ROUTINE_REQUIREMENTS.md`, `ROUTINE_EDITOR_DECISIONS.md`, `GLOSSARY.md` and `COPY_VOICE.md`, and override this brief where they differ. A change to the requirements or decisions still needs the human's direction.
