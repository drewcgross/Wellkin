# UI composition: behaviour

Sections 6 to 8 of the UI composition guide, kept apart so each file stays small enough to read in one go. `UI_COMPOSITION.md` holds sections 1 to 5, 9 and 10, its principles and binding strength apply here unchanged, and section numbers refer across both files.

## 6. Interaction patterns

### Choosing an edit interaction

Prefer the least disruptive interaction that fits the task. Weigh:

- **Size**: a field or two stays inline; a short, self-contained task takes a dialog or drawer; many fields or steps take a page (Focused task, section 5). For example, rename a tracking group inline, change an avatar in a dialog, build a workout routine on its own page.
- **Context**: when the user needs the page behind them while they work, use a drawer; when they don't, a dialog or a page.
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

### Contextual interaction (dialog or drawer)

- **Purpose**: a short task over the current page, without leaving it.
- **Use when**: the task is self-contained and the user returns to the same page after it. A dialog suits a brief choice or a few fields; a drawer suits a longer task where the page behind still matters.
- **Don't use when**: the task is a destination of its own, or needs another dialog on top (Focused task).
- **Composition**: a heading naming the task, its fields, then the primary action with a way to cancel. On narrow screens it takes the full screen, with its actions easy to reach.
- **Interaction**: it opens at its own address when a link should open it, and closing it returns the user to the page as they left it. Focus follows section 9.
- **Avoid**: a dialog opening another dialog; a dialog that only says something a message on the page could say; closing on a stray click while it holds unsaved input.
- **Examples**: the avatar dialog; the recording sheet over any Biometrics page; closing a goal. **Administration**: the page editor dock sits beside the page it edits; publishing confirms in a drawer listing every change.

### Saving

- **Purpose**: make it clear when a change is kept.
- **Use when**: explicit save suits most edits: several fields, a change with wide effect, or a form the user may abandon. Immediate save suits a single choice whose effect is visible at once and is undone by choosing again.
- **Don't use when**: immediate save, when a change is hard to undo or reaches other data, such as new bounds for a scale a goal uses. One form never mixes the two.
- **Composition**: an explicit save sits at the end of the form or in a bar that appears once something has changed, with a way to discard. An immediate save confirms quietly beside the choice.
- **Interaction**: a change is kept only once Wellkin confirms it; until then the form says it is saving. A failed save follows section 7.
- **Avoid**: saving silently what the user meant only to try; an enabled save that does nothing; showing a change as kept before it is.
- **Examples**: Personal details and Preferences, with an unsaved-changes bar; the recording sheet's Save.

### Destructive actions

- **Purpose**: let the user remove or end something without doing it by accident.
- **Use when**: an action deletes, ends or replaces something the user can't simply recreate.
- **Don't use when**: the action is easily reversed; then act at once and offer undo.
- **Composition**: the action sits with less emphasis than the common actions, often behind the item's menu (section 4). The confirmation names what goes, what goes with it, and whether it can be undone, and its confirm button repeats the action ("Remove reading", not "OK").
- **Interaction**: confirmation matches the consequence: none for what undo can restore, a confirm for what can't be undone. Cancel is the easy path.
- **Avoid**: a confirmation for every small change; a vague "Are you sure?"; a destructive action styled or placed as the primary action.
- **Examples**: removing a reading, which says when its recording goes with it; closing a goal, which can't be reopened. **Administration**: publishing a content version.

### Unsaved changes

- **Purpose**: protect what the user entered.
- **Use when**: a form holds changes that aren't saved yet.
- **Don't use when**: nothing has changed; leaving is then silent.
- **Composition**: the form shows that it has unsaved changes, with save and discard together.
- **Interaction**: leaving, closing or switching item with unsaved changes asks whether to discard them; discarding puts back the saved values. Saving one part never drops another part's changes.
- **Avoid**: losing input without warning; warning when nothing changed; a warning that doesn't say what would be lost.
- **Examples**: Personal details and Preferences; the recording sheet. **Administration**: the page editor dock warns before an unsaved content entry edit is lost.

### Search and filtering

- **Purpose**: narrow a long list to what the user wants.
- **Use when**: a list is long enough that scanning it is slow.
- **Don't use when**: the list fits on screen; show it whole.
- **Composition**: search and the most common filter sit above the list; other filters sit behind one disclosure that, while closed, says how many are on. Results update as the user types or chooses.
- **Interaction**: the search and filters are part of the view's address (section 3) and survive a trip to an item and back. With no results, say so and offer to clear the filters.
- **Avoid**: hiding that a list is filtered; a search button where results could update as the user types; resetting filters when the user returns.
- **Examples**: Biometrics Measurements, with Filters for category, origin and tracking group. **Administration**: a version's content entries.

## 7. Application states and feedback

Design every state, not just success.

- **Empty**: an absence of data, never a failure. Say what will appear here and offer the way to add it ("No readings yet", then Record). A first-time empty state may explain once; it never nags.
- **Loading**: keep the page's expected structure, filling in as content arrives. Show nothing as certain before it is: no placeholder value, chart or zero that could pass for real data.
- **Success**: confirm without interrupting: show the result in place, with a brief notice when the result isn't visible. The user carries on without dismissing anything.
- **Recoverable error**: keep everything the user entered, say what happened in plain words and offer the next step, usually Try again (`COPY_VOICE.md`). A field's error sits under that field; one part of a page failing leaves the rest working.
- **Changed elsewhere**: when an item changed since it was loaded, say so and offer to reload it, rather than overwriting either version.

## 8. Wellkin-specific patterns

**Administration**: these cover wellness data; administration screens don't show any.

- **Measurement presentation**: a value always comes with its unit and its date, in the user's unit system and date format: "80.0 kg · Dec 13". A scale shows its range ("7 / 10"); a unitless value stands bare. Precision matches what was recorded.
- **Temporal comparisons**: a change states its period ("+1.2 kg since Dec 1") and compares like with like. A chart shows the range it covers and has a text alternative (section 9).
- **Data collection**: ask only for what the user chose to record. Every field in a check-in or recording may be skipped, and a partial recording is complete. Show the previous reading beside a field as a hint, never as a default. Never present a check-in as due, missed or overdue.
- **Goal presentation**: show progress against the target the user set, in the goal's terms: the current value, how far to go or when it was met, and the deadline. A met target or passed deadline is a fact, never a pass or a fail, and nothing is projected.
- **Missing information**: tell apart three cases, each in words: not recorded ("Not recorded yet"), unavailable, saying what is missing (a derived measurement naming the input with no reading), and zero, a real recorded value. A gap is never shown as zero or filled with a guess.
- **Notes the user writes**: show them as written, beside what they describe: a recording's note with that recording. Wellkin never interprets, summarizes or judges them.
- **Trend direction in context**: a rise or fall is neutral: shown as direction and amount, in neutral colour and words. Only a goal the user set gives direction a meaning, and only relative to that goal ("1.5 kg to go").
