# Routines store adopted exercise meaning

A routine's targets mean what they meant when their exercise was adopted, until the author revises them (R-9). Only four exercise attributes change what a target means: the performance fields it records, laterality, load basis and distance scale. So each exercise step stores those four as its adopted meaning, instead of recovering them through ADR 0013's as-of reads of history. Everything else about the exercise is informational and read as current. The targets can then be read on their own, and "exercise changed" is a plain comparison between the adopted meaning and the current one.

This narrows ADR 0013 for Routines; it doesn't replace it. Other consumers, such as Workout Logging, can still read exercises as of a time.

## Considered Options

- **Exercise `version` plus batched as-of reads** (the option from the #292 research): exact and cheap (about 3 ms for 30 occurrences), but rejected for Routines.
  - `version` also bumps on retire, restore and data migrations, which would raise false "changed" signals.
  - The meaning would depend on history surviving: erasure, purge, or an enum value removed from the snapshot parser would leave the targets unreadable.
  - Every read and every comparison would need a temporal lookup.
- **Adoption timestamp alone**: rejected. History stamps the time a transaction starts, so a timestamp can adopt an edit the user never saw.

## Consequences

- A new or updated exercise step sends the exercise `version` the editor showed. If it no longer matches, the save fails with conflict feedback and the editor reloads the meaning. This closes the race the timestamp option had.
- The stored meaning is small and is the prescription's own data, not a copy of history. It is copied with the routine.
- An exercise removed outside the app still leaves its targets readable on the step.
