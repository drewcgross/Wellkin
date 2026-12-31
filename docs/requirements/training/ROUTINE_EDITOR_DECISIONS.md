# Wellkin — Routine editor decisions (#295)

Part of the [Routines requirements](ROUTINE_REQUIREMENTS.md).

Settled against the editor's reference boards (`docs/reference/routine-editor/`), before its design on the Wellkin design system. They refine R-3 to R-5 and R-10 and the decisions in #290 and #293.

* **Recovery**: set once for an exercise step, or for each set where its sets vary. Both are supported.
* **Rounds**: rounds of a series repeat by default. An exercise in a series may have different targets by round (R-3).
* **What the target is**: the author says what an activity aims at, such as distance or duration for a run, or load and repetitions for a strength exercise. A target describes the aim; it is never an end condition (R-4).
* **Pace**: a target in its own right, entered as time per distance (min/km, or min/mi in the imperial unit system). Devices measure training against a target pace, so it is not only derived from distance and duration. This adds a field to #293's targets; see R-4 for its units, written min/km, min/mi, min/500 m, min/100 m and min/100 yd. It is stored unrounded in one unit, milliseconds per kilometer, whatever it is shown per; only the display rounds, to the second. Opening a routine in the other unit system therefore never changes its pace.
* **Distance or duration**: a cardio step goes by one of them, never both (R-4). "Go by" chooses which.
* **Time display**: routine targets show lengths of time by the rules in `COPY_VOICE.md` (Lengths of time), where 75 minutes is "75 min". Recorded times keep `performance-fields.ts`' `h:mm:ss`; this work leaves them alone, so the two differ for now.
* **Discard asks first**: the editor's Discard opens the shared confirmation ("Discard unsaved changes?") before dropping changes. This is the long editor rule in `UI_COMPOSITION_BEHAVIOUR.md` (Unsaved changes): a long edit can't easily be recreated. It began here as an exception; the guide took it in with #331. "Discard and reload", shown when the routine changed elsewhere, does not ask again.
* **Ready**: a routine is ready when it has a name, at least one exercise, no empty series, no empty instruction and no invalid value. The editor lists each of these that is still to fix. A missing optional target or an empty time is never flagged.
* **Name**: required to save, so a routine never appears unnamed in a list.
* **Series label**: Superset, Intervals or Series, chosen from the series' shape; its hint explains that shape. Nothing extra is stored.
* **Retired or updated exercise**: the editor marks it, with Review changes or Replace: see Settled when slicing, below. Replace is in this routine only, not the deferred exercise substitution.
* **Undo**: covers the last step or exercise added, removed or moved in the current draft, and the last choice of target or number of rounds that dropped something typed. It ends at the next change, or on save, discard or leaving. There is no Undo after Discard.
* **Estimates**: when pace and either distance or duration are set, the missing value shows as text, never as a field. For ranges, it shows the smallest and largest possible result. Estimated distances round to one decimal place.
* **Typing a time**: one field takes a value or a range, and is tidied when the user leaves it. A bare number means minutes for warm-up, cooldown and cardio outside a series, and seconds for a timed hold. For rest, recovery and cardio inside a series, 15 or more means seconds and less than 15 means minutes. For a range, the larger number decides. Text that is not a time stays as typed, with an error.
* **Plus and minus**: only recovery between rounds has them. Each press moves the time by 15 seconds, a range as a whole; reaching zero empties the field.

## Decisions from the build prototype

Made while building the approved boards (`prototype/295-routine-editor-design`, stories "Prototype/Routine Editor Build"). Where a board and a rule disagreed, the rule won.

* **Collapsed sets summary**: lists at most two runs of identical sets, working sets first, then a warm-up run if there is room. Revised for the full build below.
* **Go by**: the distance-or-duration switch shows in the step only while the chosen value is empty; afterwards it lives in the step's menu ("Go by duration" or "Go by distance").
* **Series label over the Undo board**: a series of three exercises is labelled "Series", though board 47 draws "Superset". The Undo message names the series as it reads: "moved into #1 - Series".
* **Set to failure**: a step whose target is To failure shows To failure in its target choice; board 01's Push-up draws "Reps", a drawing artefact.
* **RIR in a series**: shows for every exercise that records RIR; the boards show it for some members and not others.
* **"Adding to" after a step**: "Add exercise after" names its place as "After #2 - Barbell back squat" (or "After #1 - Superset"). No board draws this. Shortened for the library filters below (#345).
* **Library filter headings**: `h3`, not the boards' `h4`, so the heading order holds under the panel's `h2`.
* **Fits my equipment**: on by default and not counted in "Filters (n)". Revised for the full build below.
* **New series**: Add a step → Series adds an empty series and opens the library pointed at it.
* **Breadcrumb links**: core's Breadcrumb passes axe `link-in-text-block` when the name is shorter than "Edit routine" (#320): the current page is a box of its own, not running text around the links. Stories keep the rule on.
* **Series colours**: the series' remapped tokens live in core as `.surface-brand-tokens` (`packages/core/theme.css`), since a module may not set `--wk-*`; `.surface-page` puts the page's tokens back for menus inside it.
* **Exercise preview on a phone**: its content is a focusable group, so a keyboard can scroll the bottom sheet when nothing in it takes focus.
* **Rail on a phone**: the editor is a focused task, so the app frame hides its rail below `sm`, as boards 02 to 49 at 390 draw it.
* **Adding here**: the series pill and outline follow the add destination, with the library open or not (board 02). The pill has no plus: it isn't a button. While the library is open on it, the series drops its Add to series link.
* **Readiness with an empty series**: "Add an exercise to series N" stands in for "Add an exercise"; the list never shows both (board 13). The status icon is an info mark and its links are primary, underlined on hover.
* **Emptied name**: a saved routine whose name is emptied shows an error underline and "Name the routine to save it."; a new routine starts nameless with no error.
* **A hold's target**: a timed hold offers the target choice too, with Time and To failure (board 07).
* **Bodyweight exercises**: record reps or time, not RIR (board 03). Revised for the full build below.
* **Retired or updated exercise**: the card keeps its plain border; the notice uses a refresh icon for an update and an alert icon for a retirement (board 15).
* **Move up and Move down**: a member's menu leaves out a move it cannot make (no Move down on the last member), though board 30 draws both.
* **Description and note**: always stacked, full width (board 17).
* **Series member rows, wide**: name, fields and menu on one line, fields to the right, to save height on a data-heavy screen. Each member wraps its fields under its name when the name would get under 8rem beside them, so a narrow member column (an 820 screen) stacks instead of breaking names a letter a line. The rounds column is 240px, leaving members room to stay on one line at 1440.
* **Library rows**: a row tints on hover, its name underlines, and the add plus fills green with a white plus; the row whose preview is open keeps a stronger tint. "In routine" has a green tick on plain text. No board draws these hover states. Names are medium weight in the strong text colour, as in the concept.
* **Warm-up sets**: told apart by a muted label and the divider before the working sets, not a tinted row, which read as a disabled field. Kept for the full build; see below.
* **Note fields**: grow with their text and can't be dragged taller, though the canvas lets them.
* **Exercise preview on a phone, focus**: opening the preview moves focus to its own close button, as UI_COMPOSITION requires for a modal; board 22 draws the ring on the library's close.
* **Menu focus**: a keyboard-highlighted menu item keeps the app's focus ring over its fill, though boards 26, 27, 30, 31 and 44 draw the fill only. The ring is the app's only focus style, and keyboard focus stays visible everywhere.
* **Filters sheet footer on a phone**: "Done" and "Show n exercises" stay pinned to the bottom of the screen, even when the filters are short, though board 20 draws them under the last filter.
* **Times board layout**: board 50 is a reference sheet for how times show and are heard, not a screen. Its content and spoken words follow the canvas; its spacing, column widths and line breaks need not.

## Revised for the full build

The prototype is left as it is. The full implementation follows these instead of the build prototype's decisions above.

* **Collapsed sets summary**: shows every run of identical sets, so 60, 70 and 80 kg all appear. Where they don't fit, the last item reads "+ n more"; a run is never dropped silently.
* **Bodyweight exercises**: record RIR as well as reps or time, as the approved boards draw for Pull-up (6 reps, 1 RIR). RIR is a useful target there.
* **Fits my equipment**: off by default. When on, it counts in "Filters (n)" like any other filter, so a shorter list always has a visible reason.
* **Warm-up sets**: keep the prototype's muted label and divider, not the boards' tinted rows. This departs from the approved design, so the build lists it as a design change for sign-off.

## Settled when slicing (#298)

* **Review changes** replaces the boards' "Got it" on an updated exercise, which never showed what changed (R-9). It opens a dialog with before and now for each changed attribute, and the targets affected. **Use current** adopts the current meaning, by the rules in #294: targets on a field no longer recorded are listed there and removed, other numbers stay (those that count something else now are listed to check), and new fields are offered empty. **Cancel** stores nothing, so the notice stays. The dialog isn't drawn: it is signed off on screenshots.
* **Replace** on a retired or removed exercise keeps the sets, their notes and every target that means the same for the new exercise, and drops the rest, with Undo. A target means the same when the new exercise records its field, with the same load basis for load, distance scale for distance, and laterality for repetitions, hold, duration and distance. The step adopts the new exercise's current meaning.

## Stored and shown (#339)

* **Series label**, exactly: two exercises with nothing between them are Intervals when both are cardio, else Superset. Anything else is Series.
* **Recovery** is never shown after the last set or round, whatever is stored there.
* **Distance or duration, never both**, holds for every exercise step, set and round, not only cardio. The server refuses it.
* **Distance in a series** reads in meters in both unit systems (a track repeat, "400 m"); elsewhere it follows the exercise and the user's units. Pace still follows the user's units.
* **Pace basis** comes from the exercise's catalogue family and equipment: per 500 m for rowing, per 100 m or 100 yd for swimming, else per km or mile.
* **Estimates** follow the units of the distance they stand beside or for, so one in meters or yards is a whole number. On the routine's page they show under a step's summary and under each exercise of a series, not in the open table of sets. A pace, distance or duration of zero estimates nothing.
* **Limits:** 1,000 routines a user, 2,000 of Wellkin's; 100 steps, 30 steps in a series, 50 sets a step, 100 rounds, 500 sets and rounds with their own targets in a routine; notes 500 characters, the routine's note and an instruction 2,000.

## Exercises and sets (#344)

* **To failure for one set** is chosen in the set's menu; the choice then shows in the set's own cell.
* **Collapsed sets summary** also lists each run of warm-up sets, muted and marked "Warm-up".
* **An invalid value** keeps what was typed, says how to fix it, and stops the save until it is fixed or cleared. While its sets are closed, their summary says how many values to fix. A comma between thousands is read ("1,000" is 1000). Enter in a field tidies its value; it doesn't save.
* **After creating**, the user stays in the editor, now at the routine's own address, with "Routine saved". Changes made while a save is under way are kept as unsaved.
* **Library**: open from the start only beside a routine without steps. An added exercise goes to the place named at the top of the library, and the next one follows it.
* **After removing a step**, focus moves to the next one. Undo offers back only the last addition, copy, move, removal, or choice of target or rounds that dropped something typed; focus then goes to the step it concerned. After a save, focus stays in the editor.
* **A change after a failed save** clears the failure, and Undo is offered again.
* **Trying a failed create again** never makes a second routine: if the first try was stored, the changes made since are saved to it.
* **Duplicating a set** keeps its note, as duplicating a step does.
* **A time too long for its column on a phone** takes the set's first line; the set's other values go on the next, under their headings.
* **An exercise that changed after it was added** stops the save once, and a message names it. A step not saved yet takes the current meaning, unless a value typed there would go or count something else: then it waits for Review changes. A routine changed elsewhere offers Discard and reload.

## Library filters, preview and narrow layouts (#345)

* **What the library keeps**: its search, All or Favourites, filters, which groups and filters are open, and scroll position last while the routine is being edited, through a preview, closing the library, and a change of width. None of it is part of the routine, so none of it counts as an unsaved change.
* **Filters** open in the panel beside the routine, and in a sheet over the library where it covers the page. "Clear filters" keeps the search and Favourites. Focus then goes to Filters, or in the sheet to the filters it cleared.
* **Filters sheet footer** reads "8 exercises · 3 filters on" beside "Show results", as the routine list's: a button's label holds no computed value (`docs/coding-standards/frontend.md`). This replaces "Show n exercises" above.
* **Without listed equipment**, "List your equipment" takes the place of "Fits my equipment".
* **One group left** by the search or filters is open.
* **Preview**: an exercise's name opens it. Beside the routine it isn't modal: another exercise's name replaces it. Focus goes to its Close button, and back to the exercise's row when it closes or adds. Esc closes the preview before anything under it. If the description can't load, the rest still shows and the exercise can still be added.
* **Adding from a preview** reads "Add to end of routine". After a step, a line names the place ("Adding after #2 - Barbell back squat") over "Add to routine", for the same rule about labels.
* **No matching exercises** names the search, the filters or both, and clears what narrowed the list. For a search alone, the search's own Clear does that.
* **After a step**, the place reads "Adding after #2 - Barbell back squat", shorter than "Adding to After #2 - …", and wraps beside "Add to end" rather than push it to a line of its own. Using "Add to end" moves focus to the place it changed.
* **Undoing an add** also puts back the place chosen for it, so the next exercise goes there.
* **Leaving with changes** while the library, its filters or a preview is open asks over them. Keep editing gives back what was open.
* **What leaving a field changes** (its error, what is left to finish, the save bar) waits for the click or tap that left it, so what was pressed never moves from under the pointer.
* **Muscle names in a list** are lower case after the first ("Glutes and hamstrings"), on an exercise's page too.

## Supporting steps, cardio targets and pace (#346)

* **One effort**: a cardio step with one set, such as a run, shows its targets under their labels, without "1 set" or "Customize individual sets", as boards 09, 41 and 43 draw it. Its menu offers "Customize individual sets", so intervals can still be written; no board draws that.
* **Go by** (Distance or Duration) shows in the step while the chosen value is empty, and stays while focus is in it. Afterwards the other choice is the first item in the step's menu. Changing it empties the value left behind, never the pace. When it, or any other choice of target, drops something typed, Undo brings it back.
* **The estimate** under a step's targets is the one its own page shows, from the same calculation; a range gives the smallest and largest result. It is hidden while a value it needs is invalid.
* **Sets alike**: an open step whose sets all go by the same distance or time says so under its name ("4 sets · 100 m each"). A single set says only "1 set".
* **Supporting steps** are written where they stand: a time that may be left empty, or the instruction's words. A note is added from the step's menu. An empty time is never flagged; an empty instruction is, in the step and above the steps.
* **After adding a supporting step**, focus goes to its field. Undo takes it away again.
* **Column headings on the narrowest phone** put a distance's unit on a line of its own, as a load's.

## Series and targets by round (#347)

* **A new series** has 3 rounds, no recovery, and the library adding to it.
* **Moving in** goes to a series already there or a new one. Rounds have no warm-ups, set notes or recovery of their own, so those go; the dialog says so first for warm-ups and notes, and for differing sets past the series' rounds. Equal sets become one target for every round; different sets become its targets by round. A new series has a round per working set. Rest and instructions go only into a series already there.
* **Moving out** gives a set per round, at most 50, with the same targets; differing rounds past that are named first, and the user confirms. The place is just after the series.
* **By round**: rounds left all alike become one target again. "Same as round 1" is in a round's menu, and Undo takes it back. Undo of a move restores exactly what was there.
* **Fewer rounds** that drop targets or text offer Undo, as "Superset cut to 2 rounds". Rounds that more rounds would bring back as they were don't.
* **Text that can't be used** goes with its field (a move, another target, fewer rounds or sets, a removal), so it never stops a save unseen. Undo brings back both.
* **Errors on a line of fields** go under the whole line, as in a phone's list of sets; in a table they wrap in their column. No field moves or widens.
* **No exercise** in a series, a rest or an instruction aside, marks it as empty.
* **What a member aims at** (reps, time, to failure) is chosen in its menu, as no board draws a choice in the row.
* **A narrow card**: where the exercises' column is under 520px, their fields go under their names and open rounds use the phone's list. On the narrowest phone "Edit rounds" goes under the rounds.
* **What is left to fix** names a series with its number ("Fix the number of rounds on #1 - Superset").

## Retired and changed exercises (#348)

See [Changed exercises in the routine editor](ROUTINE_CHANGED_EXERCISE_DECISIONS.md).

## Recovery notes, limits and saving (#336)

See [their own page](ROUTINE_EDITOR_SAVING_DECISIONS.md).
