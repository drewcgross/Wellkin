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

## Completion and handoff

Routines is complete when the accepted product behavior is implemented, representative scenarios pass through existing check and testing practices, relevant UI stories and documentation are updated, and material architectural decisions are recorded in the Wayfinder map. Raise product tradeoffs during exploration rather than silently broadening or narrowing scope.

Suggested exploration order: domain composition and historical adoption; target, set and repetition semantics; routine authoring and discovery; lifecycle/administration and derived summaries; representative validation. The agent may choose implementation slices based on dependency and risk.

Retain Workout Logging, Plans and Plan Execution, Overview and History, Goals integration, workout-specific target resolution, exercise substitution, timer execution, advanced analytics, detailed equipment capabilities, agent interactions and tools as downstream fog or expressly deferred scope. Complete the responsive application-frame enhancement before live Workout Logging, as previously agreed.

The next detailed requirements are to be established with the user after Routines is completed.
