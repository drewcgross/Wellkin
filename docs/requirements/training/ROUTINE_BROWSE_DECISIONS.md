# Wellkin — Routine browse decisions (#296)

Part of the [Routines requirements](ROUTINE_REQUIREMENTS.md).

Decided with the approved browse and detail design (`docs/reference/routines-browse/`, option E). They refine R-7 to R-9 and detail R-11; the rule for copies is in R-1. The design's handoff notes hold the presentation rules (headings, notes, layout); these are the product rules.

## Finding by muscle (R-7)

* Find routines by muscle. **Work** keeps routines that involve any chosen muscle, split into "Primarily works …" (most primary working sets first) and "Secondarily works …". **Avoid** hides routines where a chosen muscle is primary; where it is only secondary, the routine stays and says so. Mobility routines are left out of Work and never hidden by Avoid. Routines hidden because their muscle or equipment data is missing are counted beside the result count, never dropped silently. Muscle names are the keyboard and screen reader route; the figure takes pointer input only. "Find routines by muscle" on a routine opens the browser unfiltered, with that routine's primary muscles tinted and "Work these" and "Avoid these" offered; it never suggests what to train next.

## Working sets by muscle (R-7)

* Counting a routine's primary working sets by muscle is allowed for filtering, ordering results, grouping the catalogue (Upper body or Lower body when at least two thirds of them are there) and the "Sets by muscle" list. Such counts describe what a routine contains.
* Separately, using counts to prescribe, recommend or judge volume, stimulus, fatigue or suitability stays deferred (R-7).

## Time estimate (R-7)

* Estimate a routine's total time. A rep counts 5 seconds; a set to failure 60 seconds; a hold or timed exercise its own time; distance with a pace, distance × pace; an "each side" exercise twice; recovery between sets or rounds every one except after the last; warm-up, cooldown and rest their own time; warm-up sets and their recovery count; changing equipment is not counted. For a range, work out the shortest and longest totals. If any part is estimated, show "About" and the midpoint rounded to the nearest 5 minutes, never less than 5, or a range ("About 50–60 min") when the rounded ends are 10 minutes or more apart. If every part is a set time, show it exactly ("34 min", "35–45 min"). If an exercise, warm-up, cooldown or rest has no time to count, show "No time estimate". Check: "Upper body superset" comes to 31–34 minutes and shows "About 35 min".

## Equipment status (R-8)

* Give each routine one equipment status: **No equipment** (no exercise needs any); **Fits your equipment** (every need met, counting alternatives); **Additional equipment needed** (at least one need isn't met); **Equipment not fully specified** (nothing known missing, but an exercise doesn't say what it needs); **Equipment needed** (the user hasn't listed their equipment, so fit can't be claimed). When equipment isn't listed, "List your equipment" replaces Fits my equipment.

## Retired routines (R-9)

* Retiring a routine never breaks what someone already has; it only stops new use. Anyone already using it can still open and read it in full from a favourite or a direct link; favourites and tags stay. Earlier copies are separate routines and don't change. When plans exist, a plan that already uses the routine keeps it and new plans can't add it (intent only; plans don't exist yet).
* A retired routine leaves the results unless "Show retired routines" is on. A user's own Favourites still show it, marked "Retired". Its groups no longer show it (the group's list, "In this group", previous and next), and the group's count, time and muscles come from the routines still showing. Its page doesn't link to its groups.
* The group keeps the retired routine's place, so restoring the routine puts it back. Retiring a routine never retires or edits a group; administration lists the groups affected, as it lists the routines affected by a retired exercise. A group with no routines left to show isn't listed for users.
* A retired Wellkin routine's page says "Retired: Wellkin no longer offers this routine. You can keep using it." It has no Restore; Make a copy stays.

## Groups of routines (R-11)

* A group of routines is a named, ordered list of existing routines with a description. Its level, time and muscles come from its routines.
* It refers to routines and never copies them. A routine can be in several groups. Deleting a group leaves its routines alone.
* It holds no days or schedule; those belong to plans.
* Only Wellkin makes groups in the first version. Record an owner from the start, with the same private and Wellkin permissions as routines, so users can make them later.
* Groups are made on their own administration page, not in the routine editor (#297).
* Retired routines in a group: see Retired routines above.
