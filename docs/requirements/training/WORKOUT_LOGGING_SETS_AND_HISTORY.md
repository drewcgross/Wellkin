# Wellkin — Workout Logging: sets, earlier performance and reuse

Part of the [Workout Logging requirements](WORKOUT_LOGGING_REQUIREMENTS.md). Decided in [#363](https://github.com/drewcgross/Wellkin/issues/363).

## WT-12. What a set or series can hold

A workout can use everything a routine can, whether or not it came from one, live or after the fact.

**Left and right**

- A set has one value per field by default. On an exercise done one side at a time or alternating, the user can split a set when the sides differ.
- A split gives each side its own copy of every field. One side may stay empty.
- Routine targets don't change: one target still covers each side.

**Drop sets and rest-pause**

- Both are one set with parts, and each part has its own values. Parts have no timed recovery between them, and the set counts once.
- Drops are extra work after the main set. Each shows as its own row, marked as a drop, under its set.
- A rest-pause set has a repetition total, and its parts are the breakdown of that total. Never add them to it.
- In v1 a set can be split by side or have parts, not both.

**Series against a clock**

The series has its own result. Values for each exercise are optional, and their totals are never treated as one set.

| Format | What is recorded |
|---|---|
| As many rounds as possible in a set time | Rounds, plus extra repetitions |
| Every minute on the minute | Done or missed, for each interval |
| For time | Time taken, or rounds plus extra repetitions if the time cap comes first |

Drop sets, rest-pause, the clock formats and continuous timing (WT-8b) are first added to Routines, as one addition with its own spec and acceptance. What a routine prescribes for each, and their names: [set parts, clock formats and continuous timing](ROUTINE_SET_PARTS_AND_CLOCK_DECISIONS.md).

## WT-13. Last time and past performance

Fatigue from the rest of a workout affects each exercise, so the useful comparison is the same routine, not the same exercise anywhere.

- **Last time** is the last time the same routine was done. Match by exercise step, then set position and round, with warm-up and working sets apart.
- If the exercise wasn't recorded on that run, use the latest run of the routine where it was, and show its date. Sets done without values don't count as recorded.
- Editing a routine keeps the link. A copy is a different routine.
- "Do again" on a workout without a routine uses the original workout as its last time.
- **First run of a routine:** show nothing beside the sets. The targets set expectations for the routine as a whole.
- **An exercise swapped in or added:** show its most recent performance from any workout, labelled with that workout and date. Never call it "Last time". This includes exercises added to a workout without a routine.
- Skip any performance recorded when the exercise's fields, laterality, load basis or distance scale meant something else.
- An after-the-fact workout looks back from its own date.
- From any exercise in a workout, including on a routine's first run, the user can open a short list of its recent performances across all workouts, each with its date and workout name. Charts and records belong to History.

## WT-14. Using a finished workout again

Nothing here is ever prompted.

- **Update routine** opens the routine editor with the workout's changes to structure and targets as unsaved edits, to review and save. Recorded values never become targets.
- **Save as new routine** works the same way. It covers workouts without a routine and Wellkin's own routines, which a user can't edit.
- If the routine changed after the workout started, only Save as new routine is offered, and the screen says why.
- **Do again** starts a workout with the same exercises and targets, and no recorded values.
- Each exercise in a workout records which routine it came from, so combining routines can be added later.
