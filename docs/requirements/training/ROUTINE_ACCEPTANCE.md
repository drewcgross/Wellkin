# Wellkin — Routines acceptance

Part of the [Routines requirements](ROUTINE_REQUIREMENTS.md).

## Acceptance scenarios

Use representative examples to validate the behavior rather than requiring a large system routine catalogue.

1. Create a strength routine with repeated identical sets, individually different set targets, warm-up sets, recovery between sets, and an independent rest. Recovery is not added after the final set unless prescribed.
2. Create a repeated two-exercise series and a multi-exercise circuit; repeat their ordered prescriptions without nested groups. Vary one exercise by round, such as more load in the last round.
3. Create a running interval routine with generic warm-up, alternating running and walking, optional recovery, and cooldown; create a mobility or timed-hold routine and a mixed martial arts routine without forcing repetition/load fields. Set a run by duration with a pace range and show its estimated distance; set another by pace alone.
4. Create a simple hike or other single activity with no prescribed duration, distance or load. Save a named empty routine and distinguish it from an executable prescription.
5. Express fixed, ranged, unspecified and to-failure targets as appropriate; preserve field units and semantics and validate invalid values. Instructions may be present without creating actual observations.
6. Copy a system routine without duplicating exercises or changing the original. Edit, reorder, favourite, tag and retire a private routine. Enforce authorization and prevent references to inaccessible exercises.
7. Derive mixed activity categories, equipment requirements/availability and an intended muscle summary, including equipment alternatives, unknown information and absent muscle classifications.
8. Discover routines by name, favourite, tag and optional experience level. Handle empty results, errors, loading and narrow layouts using existing application behavior.
9. Retire a system exercise cited by a system routine; identify the dependency, preserve the routine and permit explicit maintenance. Existing personal references remain private and meaningful. Verify indication and filtering for retired exercise references.
10. Change a prescription-relevant exercise definition and demonstrate that an existing routine retains its adopted meaning until explicitly revised. Validate representative historical retrieval and access controls.
11. Demonstrate from the routine model that a target can be absent while enduring targets, set order and historical meaning remain representable. Do not implement the future workout-specific defaulting or recording process to satisfy this scenario.
12. In administration, make a Wellkin group of routines with a level, a description and three routines in order, one of which is also in a second group. Users see the group, its level, its routines in order, and a time and muscles derived from them; previous and next follow the group's order. Retire the second group: users no longer see it, and its routines remain. Restore it and it returns as it was. A user can't make or edit a group, and copying a routine from a group gives a copy with no tags and in no group. The group records an owner.
13. Find routines by muscle. Work on one muscle splits results into "Primarily works …", most primary working sets first, and "Secondarily works …". Avoid hides a routine where the muscle is primary and keeps, with a note, one where it is only secondary. A mobility routine is left out of Work and never hidden by Avoid. A routine with unknown muscles is counted beside the result count, not dropped. Muscles can be chosen by name from the keyboard. "Find routines by muscle" on a routine opens the browser unfiltered with that routine's primary muscles tinted.
14. Estimate total time. "Upper body superset" (31–34 minutes counted) shows "About 35 min"; a routine whose rounded shortest and longest totals are 10 minutes or more apart shows a range such as "About 50–60 min"; a routine made only of set times shows its exact time; a routine with a step that has no time to count shows "No time estimate". Recovery after the last set or round, and changing equipment, are not counted; an "each side" exercise counts twice.
15. Retire a routine that is in a group and is a user's favourite. It leaves the group's list, "In this group" and previous and next; the group's count, time and muscles drop it; the group itself is unchanged, and administration lists it as affected. The user still opens it from Favourites, marked "Retired", and its page doesn't link to the group. Restore it and it returns to its place in the group. Retire routines until fewer than 2 are left in the group and users no longer see the group. A retired Wellkin routine says "Retired: Wellkin no longer offers this routine. You can keep using it.", with no Restore and with Make a copy.
16. In administration, save a system routine that isn't ready: administrators see it marked "Not ready" and users don't see it in the catalogue, nor any group that holds it. Make it ready and users see both. A system routine can't use a private exercise.
17. In administration, open a system exercise used by system routines: "Used in routines" lists the active ones, and marks one whose adopted meaning differs after the exercise's recording fields change. A private routine that uses it appears nowhere. Retire one of the only two routines a group shows: the confirmation lists the group and says it will be hidden from users.
18. A group can't be saved without a routine, its last routine can't be removed, and a retired routine can't be added. A group with one routine saves but stays hidden from users until it has a second. Two groups can't share a name, ignoring case. Retire a group, after a confirmation, and its routines remain.

## Completion and handoff

Routines is complete when the accepted product behavior is implemented, representative scenarios pass through existing check and testing practices, relevant UI stories and documentation are updated, and material architectural decisions are recorded in the Wayfinder map. Raise product tradeoffs during exploration rather than silently broadening or narrowing scope.

Suggested exploration order: domain composition and historical adoption; target, set and repetition semantics; routine authoring and discovery; lifecycle/administration and derived summaries; representative validation. The agent may choose implementation slices based on dependency and risk.

Retain Workout Logging, Plans and Plan Execution, Overview and History, Goals integration, workout-specific target resolution, exercise substitution, timer execution, advanced analytics, detailed equipment capabilities, agent interactions and tools as downstream fog or expressly deferred scope. Complete the responsive application-frame enhancement before live Workout Logging, as previously agreed.

The next detailed requirements are to be established with the user after Routines is completed.
