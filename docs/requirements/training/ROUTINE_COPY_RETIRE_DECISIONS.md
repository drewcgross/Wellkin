# Wellkin — Copying, retiring and restoring routines (#349)

Part of the [Routines browse decisions](ROUTINE_BROWSE_DECISIONS.md#retired-routines-r-9): what the build settled beyond them.

## Make a copy

* **What may be copied:** any routine the user can open: Wellkin's or their own, ready or not, retired or not. Another user's, a removed one and one that never was are all "not found". A routine with no steps has no Make a copy.
* **What a copy keeps:** every step, with its sets, series, targets by round and notes, and what each exercise meant when the source adopted it (ADR 0015). A retired or changed exercise stays marked in the copy, where the user can replace or review it.
* **What it leaves:** the favourite and tags. A copy of a retired routine isn't retired.
* **Its name** is the source's with "(copy)". A name too long for that is cut after a word, or within one that is itself too long, never within a character. A copy never has exactly its source's name, so a copy of a cut name is cut again.
* **One copy for each time it is meant:** until a try succeeds, Make a copy and Retry ask for the same copy, also after going elsewhere and back. So a copy whose reply was lost isn't made twice. If that copy was retired meanwhile, another is made, and until it succeeds that is the one every try asks for. Trying again takes the error away, and nothing starts while one runs. Reloading the page forgets the try.
* **Changed since the failed try:** if no copy was made, the routine is copied as it is now. If one was, it opens as it is, and its page says "This routine was already copied. Changes made to it since aren't in the copy." in place of "Copied to your routines"; making another copy then copies the routine as it is now.
* **Retired since the failed try:** a copy the user found and retired is done with, so Make a copy makes another.
* **"Copied to your routines"** shows on the new page until it is dismissed, the user leaves the page or reloads it. It isn't kept.
* **Previous and next:** the copy follows its source in the results. Made from Favourites or under a tag filter it has no place in them, so it has neither.
* **Leaving while it copies:** the user stays where they went, and a message says it was copied.
* **At the most routines a user may have,** the message says so without Retry, which would fail again.

## Retire and Restore

* **Undo** restores; Restore on the page does the same and says "Routine restored".
* **While retired** the page offers Make a copy and Restore, not Edit or Replace. The editor still opens from its own address, and saving there leaves the routine retired.
* **Its place:** the open routine keeps its place in previous and next once retired; the list leaves it out.
* **Focus** goes to the routine's name whenever the control that had it goes: after retiring, restoring, Undo, Retry or dismissing the copied notice.
* **Changed elsewhere since it was opened:** nothing is retired or restored, and the message offers Reload.
* **One message at a time for each routine:** trying again, or changing it another way, takes the last one away. An Undo or Retry left on screen acts on the routine as it is by then.
* **Undo from the list** puts focus on the count above it, as removing a favourite there does. Going back to the list after retiring puts it on the list, as the row is gone.

## Show retired routines

* It adds the user's own retired routines, marked "Retired", in their usual groups. Wellkin's retired routines show only in Favourites.
* It counts as a filter: it has a chip, Clear filters turns it off, and the address keeps it (`retired=1`).
* When all of the user's routines are retired, All (if nothing else is listed) and Yours say "All your routines are retired." and offer to show them.
* A tag that only hidden retired routines have isn't offered as a filter until they show.
