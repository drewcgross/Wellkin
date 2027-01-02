# Wellkin — Reusable prescriptions and evolving workout targets (R-6)

Part of the [Routines requirements](ROUTINE_REQUIREMENTS.md).

A routine defines a durable structure and may prescribe enduring targets, including load when the author intends it to be part of the reusable prescription. Users should not need to revise routines every time their performance changes.

Distinguish:

|Information|Meaning|
|-|-|
|Routine prescription|Reusable structure and any enduring targets or notes|
|Previous performance|Comparable actual observations from earlier performed activity|
|Workout-specific prescription|Intention for the particular planned or initiated workout|
|Actual performance|What the user records or confirms was performed|

Known downstream intent, to be elaborated in Workout Logging:

* Where no explicit target applies and comparable previous performance exists, that performance should provide the default editable workout-specific target. This serves both as a reference to prior performance and as a useful starting value without requiring duplicate UI or manual re-entry.
* Users may explicitly set or override workout-specific targets. An explicit workout-specific target takes precedence over routine defaults; an enduring routine target takes precedence over an inferred historical default. If neither an explicit target nor comparable history exists, leave the target unspecified.
* Retain the ability to distinguish prior performance, its use as a default, explicitly prescribed targets and actual performance, even if presented together in a compact experience. Do not imply that a default has been reviewed or an actual observation has occurred merely because a value is displayed.
* Changing a workout-specific prescription or recording actual progress does not automatically revise the reusable routine.
* Future authorized agents should be able to prescribe workout-specific targets without modifying the routine. Agent interaction and automatic progression are outside Routines.
* Comparable-history selection, matching prior sets and exercise steps, when defaults are resolved, preserving target provenance, workout planning interactions and live logging composition are fog. Do not implement historical defaulting, workout-specific records or prefill behavior now.

Illustrative case: a routine prescribes three sets of 8–12 repetitions without specifying load. A first workout has no comparable load history; subsequent workouts default to comparable previous performance unless an explicit target applies. Performing or prescribing a different load in a workout does not require editing the routine.
