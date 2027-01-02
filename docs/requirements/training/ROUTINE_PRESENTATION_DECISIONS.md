# Wellkin — How routines are shown

Part of the [Routines requirements](ROUTINE_REQUIREMENTS.md): the rules kept from the approved designs when the screens shipped (#355). The product rules are in the [browse](ROUTINE_BROWSE_DECISIONS.md), [editor](ROUTINE_EDITOR_DECISIONS.md) and [administration](ROUTINE_ADMINISTRATION_DECISIONS.md) decisions.

## The approved designs

The stories and the app are now the record of how these screens look (ADR 0016). Their designs were deleted when they shipped. The decision docs still name a board by its number where the build differs from it on purpose, so nobody takes the difference for a fault; they need no board to be understood.

| Design | Canvas | Approved version |
|---|---|---|
| Routine editor (#295) | [Routine editor](https://claude.ai/artifact/3NhwQPeNU8B9HGKf7LFXB7) | `1798489517-7374` |
| Browse and detail (#296), boards titled "E:" | [Wellkin Biometrics](https://claude.ai/artifact/1BNEJ3jkukJPvaExKorers) | `1798606311-3f73` |
| Routine groups administration (#331), boards titled "Groups:" | The same canvas | `1798658603-71d6` |

The board images and notes are in git history, last in commit `73879bb3`, under `docs/reference`.

## The list

* **A row** says the routine's name, primary muscles, time, level and one equipment status, with the favourite star and a small front and back figure. It adds "Yours", "Includes a retired exercise", "Required details missing" or "Retired" where they apply, and the activities when there is more than one.
* **Going back** to the list restores its filters, its scroll position, and focus on the routine last viewed.
* **Previous and next** can't be used at the ends. They are left out for a single result and when the routine was opened directly. Where the page is one column, a "Next" card at the end names the next routine.

## A routine's page

* **Steps come first.** "Muscles and equipment" stands beside them, or after them where the page is one column, with a link to it near the top.
* **The exercise count** is of different exercises: one used twice counts once.
* **The routine's note** has its own block above the steps, apart from the description.
* **Long notes** are shortened, with "Show more": the routine's past 200 characters, or 90 where the page is one column; a step's past 100. A set's note always shows in full, under its set. With the sets closed, the exercise says how many notes there are.
* **"View sets"** shows only when a step's sets differ. Otherwise its summary already says everything.
* **A long series** keeps its rounds and recovery in view while it scrolls on a wide page. On a phone, a series of more than six steps says the recovery again at its end.
* **Unknown muscles:** the page names the exercises that say nothing of their muscles. With none known, the figure is left out.
* **Missing equipment** is said on each exercise that needs it, and in the equipment list with what it is needed for.
* **No claim** is made that a routine is safe, suitable, intense or adequate, and nothing offers to start a workout (R-10).

## Not checked

Safari and a screen reader: accepted as untested for the first version (#336). Dragging was checked on a phone.
