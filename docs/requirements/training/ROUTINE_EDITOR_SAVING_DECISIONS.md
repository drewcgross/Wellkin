# Wellkin — Recovery notes, limits and saving in the routine editor (#336)

Part of the [Routine editor decisions](ROUTINE_EDITOR_DECISIONS.md): what the final review of the editor settled.

## Notes on a recovery

* **Where:** between sets that share one, after each set but the last, and between a series' rounds. An exercise in a series has no recovery of its own, so it has no note on one either.
* **Adding:** "Add a recovery note" is in the menu of what holds the recovery: the exercise's while its sets are edited together, the set's once they are edited one by one, or the series'. It opens the note ready to type in, and is gone from the menu while the note shows.
* **Editing and removing** work as for a note on a step: the note is a field where it stands, and emptying it removes the note. The field stays to be written again.
* **A note of spaces alone** is none, and without a time there is then no recovery either.
* **An added or duplicated set** repeats the time of the recovery beside it but not its note, which says something of the break it is on. Sets edited together keep their one recovery, note included.
* **One set** has no recovery after it, so none shows. What was between the sets is neither checked nor saved, so it never stops a save unseen. Until the save it is kept: more sets, or Undo of a set removed, bring it back, with anything still to put right. A series shows its recovery with one round too, so there it is checked and saved.
* **A note without a time** is kept, so a recovery can be only described. Adding one between rounds that have no recovery yet opens the time's field with it.
* **Too long,** it says so and stops the save.
* **A closed step** counts these notes with those on its sets.
* **Moving into a series** leaves them out, as it does the notes on sets, and the dialog counts both.

## Errors and missing details

Decided on #336 in place of a list of links, which got out of hand with several errors.

* **One line above the steps** says how the routine stands, with no count, list or links. The first that applies:
  * "Fix the errors to save": a value can't be used, or the name is asked for.
  * "Remove steps to get down to 100" or "Remove sets to get down to 500".
  * "Required details missing": an exercise, a series' exercises or an instruction's words are missing, or an exercise was removed. It can still be saved. These words, not "Not ready to use", make clear that the user has something to enter, rather than something to wait for. When the steps hold no exercise there is no step to say so, so " · Add an exercise" follows.
  * "Ready to use".
* **Each field or step says its own:** a field is red with its message; an empty series, an empty instruction and a removed exercise say what they need.
* **A step whose sets or rounds are closed** says "Needs fixing" in red when one of them can't be used. Open, it adds nothing.
* **Save** goes to the first error, opening the sets it is in.
* **The routine's page** says "Required details missing" to its owner in the same one line. The list uses the same words for its group and on the row. The steps say which, and Edit is where to put them right.

## Limits

* **Nothing offers what would be too much** (decided on #336): the editor never lets the user add past 100 steps or 500 sets.
  * **Buttons that always show** (Add a step, the library's Add, Add set) are disabled, with the reason in words beside them. If the last add disables the button just used, focus goes to the reason.
  * **Menu items** that would go over (Duplicate, Add exercise after, Move out of series, Edit rounds) are left out, as is Add to series. Moving into a series offers only those with room for the sets.
  * **Sets and Rounds** take the most there is room for in place of a larger number, and say why: "A routine can have 500 sets in all, so the most here is 10."
  * **Exercise and Series** can't be added once the sets are full, as either would need one. Rests, instructions, warm-ups and cooldowns still can. A new strength exercise starts with the sets there is room for when that is fewer than 3.
  * **Replace** is always offered, as it adds nothing.
* **Too many steps or sets in a routine** should not happen now, but if one is ever opened, the line above the steps says which to remove, steps before sets. Save goes to the last step, sending nothing.
* **Too many routines** (retired ones count): the save says it: "You have as many routines as Wellkin can keep, so this one wasn't saved."
* **At that limit, New routine can't be used** (sign-off on #336): on the Routines tab it is disabled, and says why in words beside it, never on hover alone, which touch and the keyboard don't have. The save still says it, for someone who opens the editor directly.
* **No Try again when it can't work:** at that limit, and when an exercise is gone from the library or has changes to review, only Discard is offered. Save returns with the next change to the routine.

## A save whose reply was lost

* **What was typed since is kept.** When the next save finds a newer version, the editor reads it. If it is the very next version after the one an earlier try was sent over, and holds what that try sent, that try was stored, and the changes made since are saved over it.
* **Any other newer version** was made elsewhere, and is never saved over, even when it puts back what an earlier try held: the user is offered Discard and reload. That holds for a new routine too, which then opens at its own address. Every try that may be stored is remembered until a save succeeds or the newer version is opened: a later try may not have been stored, and then an earlier one is what is there.
* An exercise's own version isn't compared: it may have moved on in the library meanwhile.

## Duplicating what can't be used

* A copy of a step, a series or a set carries the text typed that can't be used, with its error, and what each set was chosen to aim at. Both the original and the copy need fixing.
