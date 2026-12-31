# Wellkin — Routine filters (#341, #342)

Part of the [Routine browse decisions](ROUTINE_BROWSE_DECISIONS.md): what the build settled about narrowing the list of routines.

## Filters (#341)

* **Combining:** any of one filter's choices, and every filter that is on, with the search and Yours. All are kept in the address except the search. A value the list doesn't offer is ignored.
* **Fits my equipment** keeps "Fits your equipment" and "No equipment", and a routine with no exercises, which needs nothing: it stays under "Required details missing", its row claiming no equipment status. The filter is off until chosen, and narrows nothing without listed equipment.
* **Equipment that isn't loaded:** with Fits my equipment on, only the results wait for the user's equipment. If it can't load, "Your equipment couldn't be loaded." and Try again take the results' place, and the search, filters and chips stay usable, so the filter can be turned off. It is offered even then.
* **Hidden for missing data:** "2 hidden because some equipment isn't specified" counts only routines the search and the other filters would show, with nothing known to be missing.
* **Time** follows the time shown: up to 30 minutes, 30 to 60, over 60. Exactly 30 is "Up to 30 min" and exactly 60 is "30 to 60 min". A range is found under every choice it reaches. "No time estimate" and level "Not specified" are choices of their own.
* **Activity** offers only the activities the routines use, by name. A routine with several is found by each.
* **Filters (2)** counts filters, not choices, as in the Exercise Library. "Time (2)" counts its choices, and a screen reader says "2 chosen".
* **Chips** show every choice, at every width, and take it off. "Clear filters" sits beside the count and in the sheet; it leaves the search and Yours. "Clear search and filters", when nothing matches, resets all three.
* **The sheet's button** reads "Show results" under the count, not "Show 13 routines" as drawn: `docs/coding-standards/frontend.md` keeps computed values out of button labels.
* **"Find routines that fit"** shows on a routine that needs equipment the user doesn't have. It opens the list from its start with only Fits my equipment on.
* **A chosen filter's pill** says what it is where its words alone don't: "Level: Beginner", "Activity: Strength", "Tag: Gym", as "Work: chest" does. Time, "Fits my equipment", "Includes a retired exercise" and "Show retired routines" speak for themselves (sign-off on #336).

## Finding by muscle (#342)

* **One muscle is either worked or avoided.** Choosing it under the other moves it. The choices are kept in the address, with the filters.
* **Work** keeps a routine that involves any chosen muscle. **Avoid** hides one where any is primary. With both, a routine must pass both.
* **Hidden for missing data:** a routine is counted, not shown, when nothing recorded settles it and an exercise names no muscles. Under Avoid that includes one where the muscle is known to be secondary, as the rest may work it primarily. Each routine is counted once, for its muscles before its equipment, and only if the search and other filters would show it.
* **Several muscles:** the headings and the set line say "these muscles", and a set is counted once however many of them it works. The Avoid note names the muscles.
* **"Muscles (2)"** counts muscles; "Filters (2)" leaves them out. "Clear filters" beside the count clears both; each sheet clears its own.
* **From a routine,** the address holds whose muscles are tinted, so a reload keeps them. "Work these" and "Avoid these" replace any muscles chosen before and end the tint. For a mobility routine the box reads "Muscles stretched in". Below the side panel's width, the Muscles sheet opens on arrival.
* **Names** start closed in the side panel and open in the sheet, as drawn.
