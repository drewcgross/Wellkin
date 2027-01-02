# UI composition: behaviour

Sections 6 to 8 of the UI composition guide: how screens behave, their interactions, states and wellness data. `UI_COMPOSITION.md` holds the layout and composition, sections 1 to 5 and 9, and `UI_COMPOSITION_GOVERNANCE.md` section 10; its principles and binding strength apply here unchanged, and section numbers refer across all three files.

## 6. Interaction patterns

### Choosing an edit interaction

Prefer the least disruptive interaction that fits the task. Weigh:

- **Size**: a small change that reads in place stays inline; a short, self-contained task or a confirmation takes a dialog; a destination or a larger focused task takes a page (Focused task, section 5). For example, rename a tracking group inline, change an avatar in a dialog, create a goal on its own page.
- **Context**: when the surrounding page matters, or a longer task benefits from it, use a modal drawer to keep the page in view, or a contextual panel to keep working in it too.
- **Return**: when the user should land back where they started, keep the page underneath; when the task is a destination in itself, give it a page.
- **Risk**: the more a change affects, the more deliberate its save (Saving, below).

### Inline editing

- **Purpose**: change a small part of an item where it is shown.
- **Use when**: the change is a field or two that reads in place, such as a name, a value or a note.
- **Don't use when**: the change needs more fields, a choice that reshapes the form, or an explanation first.
- **Composition**: the item turns into its fields in place, with save and cancel beside them. The rest of the page stays as it was.
- **Interaction**: one item at a time. Cancel or the escape key puts back what was shown; saving shows the result in place.
- **Avoid**: several items in edit at once; an edit control that hides the value being edited; saving on every keystroke.
- **Examples**: correcting a reading in a measurement's readings; correcting a recording in History.

### Adding to an optional collection

- **Purpose**: put one more short item, such as a tag, on something, without a permanent field for it.
- **Use when**: the collection is optional and often empty, and adding is a name or a choice from what the user already has.
- **Don't use when**: the item needs more than one field (a dialog or page, Choosing an edit interaction); the collection is the page's main content.
- **Composition**: the items sit in a row, compact enough to align with the text around them, each with its own labelled remove. With none yet, a short text action ("+ Add a tag") stands in their place; with some, a plus beside the last one, named for what it adds, its name also a tooltip on hover and keyboard focus. Both are Core's add action. The action opens the field in place, under the row or anchored to the action, never in a modal; the field suggests the user's existing items and takes a new name, with add and cancel beside it.
- **Interaction**: opening moves focus to the field. Cancel or the escape key puts the field away, drops what was typed and returns focus to the action. A kept item shows in the row, is announced, and puts the field away with focus back on the action. A failed save keeps the field open with what was typed (section 7). Removing an item saves at once and moves focus to the action.
- **Avoid**: a field always showing for a collection most users leave empty; a modal for one name; losing what was typed when a save fails.
- **Examples**: Your tags on an exercise in Training.
- **Add actions elsewhere**: every add of optional content is Core's add action, or its link form for an add that goes to a page, so all draw the same plus, text style, colour and target. What one opens fits the task, not the action: a name stays inline, as above; a task with its own rules or consequences takes a dialog that states them, as "+ Add an image" (file limits, licence) and "+ Add a video link" (which links it takes); writing part of the item takes its editor, as "+ Add a description". Inline is never required of an add because a lighter one is.

### Reordering by dragging

- **Purpose**: put items in an order the user chooses.
- **Use when**: the order means something, and the items sit in one list the user edits.
- **Don't use when**: the list is sorted by a rule, or it is long enough that a drag crosses several screens.
- **Composition**: each row starts with a grip handle, a full-size target (section 9), named for its item ("Reorder Full body one"). The handle alone drags, so the rest of the row still scrolls and opens. The row's menu offers Move up and Move down: dragging is never the only way.
- **Interaction**: the row moves through the list as it is dragged, by mouse or finger, so the page shows where it will land, and the page scrolls near an edge. By keyboard, space or enter on the handle picks the row up, the arrow keys move it, and space or enter puts it down; focus stays on the handle, the row stays in view, and each step is announced with the new position. Leaving the handle puts the row down where it is. The escape key puts it back where it was, however it was picked up. A completed move offers undo, and saves with the rest of the form.
- **Avoid**: a drag that starts from anywhere on the row; moving a row with no announcement; an order kept before the user saves it.
- **Examples**: **Administration**: the routines of a routine group in Training.

### Contextual interaction (dialog, drawer or panel)

- **Purpose**: a task over or beside the current page, without leaving it.
- **Use when**: the task is self-contained and the user stays on the same page after it. Pick the kind by what the page must do meanwhile:
  - **Modal dialog**: a brief choice or a few fields; the page can't be used until it closes.
  - **Modal drawer**: a longer task with more space, the page still visible but not usable until it closes.
  - **Contextual panel** (non-modal): supporting work beside the page, both staying usable.
- **Don't use when**: the task is a destination of its own (Focused task).
- **Composition**: a heading naming the task, its fields, then the primary action with a way to cancel or close. On narrow screens, a dialog or drawer uses the available space needed to keep its content readable and actions reachable. Use full-screen presentation when a bounded layout would constrain the task.
- **Interaction**: closing it returns the user to where they were on the page; a completed change may update what the page shows. An open modal takes precedence over everything else, panels and open menus included; nothing beneath it responds until it closes. Focus follows section 9.
- **Avoid**: a modal opening another modal (a contextual panel, being non-modal, may open one); a dialog that only says something a message on the page could say; closing on a stray click while it holds unsaved input.
- **Examples**: the avatar dialog; the recording sheet over any Biometrics page; closing a goal. **Administration**: the page editor dock is a contextual panel beside the page it edits; a content entry opens in a modal drawer with its own address; publishing confirms in a dialog.

### Saving

- **Purpose**: make it clear when a change is kept.
- **Use when**: explicit save suits most edits: several fields, a change with wide effect, or a form the user may abandon. Immediate save suits a single choice whose effect is visible at once and is undone by choosing again.
- **Don't use when**: a change is hard to undo or reaches other data, such as new bounds for a scale a goal uses: save it explicitly, never immediately.
- **Composition**: one editing scope uses one save model. Independent interactions on a page may each use their own when their boundaries and save behaviour are clear, such as Personal details saved explicitly beside the Avatar changed through its dialog. An explicit save sits at the end of the form or in a bar that appears once something has changed, with a way to discard. A form with a save bar shows where it stands in that bar, beside Save: unsaved changes, saving, saved, or why the save failed with the way forward. The saved confirmation lasts until the form next changes. An immediate save confirms quietly beside the choice.
- **Interaction**: a change is kept only once Wellkin confirms it; until then it may show as pending, and the form says it is saving. A failed save follows section 7.
- **Avoid**: saving silently what the user meant only to try; an enabled save that does nothing; showing a change as kept before it is.
- **Examples**: Personal details and Preferences, with a save bar; the recording sheet's Save.

### Destructive and consequential actions

- **Purpose**: prevent an unintended destructive action, or one with significant consequences.
- **Use when**: an action deletes, ends or replaces something the user can't simply recreate, or has a consequence that reversing it won't undo, such as someone else seeing the user's data.
- **Don't use when**: the action is low-consequence and can be reliably reversed; then act at once and offer undo.
- **Composition**: the action sits with less emphasis than the common actions, often behind the item's menu (section 4). The confirmation names the action, its subject and its material consequences, including whether it can be reversed, and its confirm button repeats the action ("Remove reading", not "OK"). It sums up supporting information rather than reproducing a review or editing workflow.
- **Interaction**: confirmation matches the consequence: none for a low-consequence action undo restores, a confirm before committing a consequential or irreversible one. Cancel is the easy path.
- **Avoid**: a confirmation for every small change; a vague "Are you sure?".
- **Examples**: removing a reading, which says when its recording goes with it; closing a goal, which can't be reopened. **Administration**: discarding a draft version; publishing a content version, which sums up the version, the live version it replaces and how many content entries change.

### Unsaved changes

- **Purpose**: protect what the user entered.
- **Use when**: a form holds changes that aren't saved yet.
- **Don't use when**: nothing has changed; leaving is then silent.
- **Composition**: the form shows that it has unsaved changes, with save and discard together.
- **Interaction**: leaving, closing or switching item with unsaved changes asks whether to discard them; discarding puts back the saved values. Saving one part never drops another part's changes. An explicit discard needs no further confirmation, except in a long editor, whose changes can't easily be made again: there Discard asks first, with the same confirmation as leaving. Discarding to reload after a conflict never asks again. Incidental closure or navigation protects unsaved input. Within a modal interaction, confirm inside it rather than opening another modal.
- **Avoid**: losing input without warning; warning when nothing changed; a warning that doesn't say what would be lost.
- **Examples**: Personal details and Preferences; the recording sheet; the routine editor, where Discard asks first. **Administration**: the page editor dock asks within itself before an unsaved content entry edit is lost; the content entry drawer asks within itself before Close or Esc drops one.

### Search and filtering

- **Purpose**: narrow a collection to what the user wants.
- **Use when**: scanning the collection is slow, or the user looks for items by a quality, such as equipment or category, that narrowing finds faster.
- **Don't use when**: the collection is small and readily understood without narrowing it; show it whole.
- **Composition**: discovery controls take as little room as the list they serve allows: search, what to browse and Filters sit close as one group, apart from the list's main action, and the list follows soon after. Search and the most common filter sit above the list; other filters sit behind one Filters disclosure whose label carries how many are on as a suffix, Filters (2), so a filter coming on never moves it; the row wraps only for want of width. A filter comes out from behind Filters because users reach for it often, never because what it does matters; one used far more than the rest leads the open filters instead. Filters opens inline on a wide screen and as a sheet on a narrow one, whose footer says how many results remain, with Show results. The search box has a clear icon inside it. A live count says how many results show. One quiet Clear filters shows while filters are on: at the top of the open filters, in a place kept for it, or beside the count while they are closed; nothing moves as it comes. Results update as the user types or chooses. Core supplies this presentation (`SearchField`, `FiltersDisclosure`, `ResultsCount`, `NoMatch`); each module keeps its own options, matching and meaning.
- **Interaction**: filtering behaves the same inline and in the sheet. The search and filters survive a trip to an item and back (section 3): filters live in the address, free search text in the view's history state, never the address. With no results, say so and offer one reset of the search and filters together. Results grouped under headings, such as by category, show each heading in the heading style with a muted count of its matches beside it, never in it, and more space between groups than within one. With many groups, each heading may collapse its group: all start open, a search opens every group with a match, clearing it returns the groups as the user left them, and filters, a trip to an item and a group left empty keep them as they are. Core supplies this presentation (`GroupedList`).
- **Avoid**: hiding that a list is filtered; a search button where results could update as the user types; resetting filters when the user returns; a full-width combined clear button while results show.
- **Examples**: Biometrics Measurements, with Filters for category, origin and tracking group. **Administration**: a version's content entries.

## 7. Application states and feedback

Design every state, not just success.

- **Empty**: an absence of data, never a failure. Say what will appear here and offer the way to add it, directly ("No readings yet", then Record) or through the place that holds it, such as a dashboard card's link into its module. A first-time empty state may explain once; it never nags.
- **Loading**: keep the page's expected structure, filling in as content arrives. Show nothing as certain before it is: no placeholder value, chart or zero that could pass for real data.
- **Success**: confirm without interrupting: show the result in place, with a brief notice when the result isn't visible. The user carries on without dismissing anything.
- **Recoverable error**: keep everything the user entered, say what happened in plain words and offer the next step, usually Try again (`COPY_VOICE.md`). A field's error sits under that field; one part of a page failing leaves the rest working.
- **Changed elsewhere**: when an item changed since it was loaded, say so without silently overwriting either version. Keep the user's unsaved input and offer a clear way forward; the lightest recovery that fits the feature is enough.

## 8. Wellkin-specific patterns

**Administration**: these cover wellness data; administration screens don't show any.

- **Measurement presentation**: a value's unit and when it was recorded are clear wherever they matter to reading it, in the user's unit system (Preferences). A shared label, such as a column heading "Weight (kg)", may give the context for grouped values. A scale shows its range; a unitless value stands bare. Precision matches what was recorded. Exact formats and wording follow `COPY_VOICE.md`.
- **Temporal comparisons**: a change states its period ("+1.2 kg since Dec 1") and compares like with like. A chart shows the range it covers and is accessible (section 9).
- **Data collection**: ask only for what the user chose to record, and require only what makes the record meaningful, such as which measurement a reading is for. Optional observations stay optional, and partial completion is never a failure. Show the previous reading beside a field as a hint, never as a default.
- **Goal presentation**: show progress in the terms the user set for the goal: its target value or range, current progress, period and completion state, as they apply, with no interpretation the goal doesn't support. A met goal or passed deadline is a fact, never a pass or a fail. Marking a target the user set as met, in the success colour with a check, states that fact; it gives the measurement's direction no good or bad meaning. A speculative projection is never presented as an established outcome.
- **Missing information**: tell apart three cases, each in words: not recorded, unavailable (saying what is missing, such as the input a derived measurement lacks), and zero, a real recorded value. A gap is never shown as zero or filled with a guess. The wording follows `COPY_VOICE.md`.
- **Notes the user writes**: show them as written, beside what they describe: a recording's note with that recording. An interpretation never replaces or misrepresents the note, and any interpretation, such as a pattern an agent finds across notes, is clearly marked apart from what the user wrote.
- **Trend direction in context**: a rise or fall is neutral: shown as direction and amount, in neutral colour and words. Direction is never called progress or regression except against a goal the user set ("1.5 kg to go").
