# Wellkin — Training module requirements

Status: Initial product baseline (v1.0 scope). Detailed implementation requirements are established incrementally for each capability, beginning with [Exercise Library](EXERCISE_LIBRARY_REQUIREMENTS.md).

## Purpose and boundaries

Training enables users to define, plan, perform, record and review physical activity. It supports structured strength training, endurance training, mobility, sport and recreational activity as first-class use cases. It is not a strength tracker with cardio as an exception.

The domain provides reliable facts, prescriptions and user-controlled adjustments for use by people and future authorized agents. It does not assess the adequacy of a workout, automatically change a plan, diagnose symptoms, or prescribe progression in v1.0.

## Domain concepts

| Concept | Meaning |
|---|---|
| Exercise | Reusable definition of a movement, technique or activity and the applicable recording characteristics. |
| Routine | Reusable prescription for an ordered workout, including exercises, targets, instructions and recovery. |
| Plan | Reusable schedule or sequence of routines and recovery days. |
| Plan execution | A user's personal instance of a plan, with a schedule, revisions and adjustments. |
| Scheduled workout | An intended occurrence within a plan execution, distinct from a recorded session. |
| Workout session | A planned or ad-hoc instance of physical activity, recorded live or retrospectively. |
| Exercise performance | Actual observations of an exercise, including sets, intervals and applicable measured values. |

These are product concepts, not mandated database entities or service boundaries.

## Common behavior

- System exercises, routines and plans are available to users. Users can create private definitions, including independent copies of system definitions; they cannot edit the shared system version. Public sharing is out of scope.
- Definitions, prescriptions and actual values are distinct. Editing or retiring a definition does not silently change the meaning of historical records or existing adopted prescriptions.
- Users may explicitly revise an active plan for future workouts. Past scheduled and performed activity remains accurate to its historical context.
- Use existing Wellkin authorization, privacy, measurement units, date and time preferences, copy and UI composition guidance. User-created content and records are private.
- Missing values are unknown, not zero. A failed retrieval is not an empty state. Explicitly skipped activity is distinct from an activity for which nothing has been recorded.
- Preserve factual records without interpreting whether they constitute success or failure. User and authorized agent decisions are distinct from application-generated observations.

## Capability areas

### W-1. Exercise Library

Users can discover and view exercises, create private exercise definitions, copy existing definitions, organize and find related variations, and identify equipment and muscles involved. An original front/back Wellkin anatomical visualization communicates primary and secondary muscle groups, where applicable.

Exercises describe relevant recording fields from a system-maintained catalogue rather than forcing every activity into strength sets. Users can maintain the types of equipment available to them; availability can inform exercise filtering.

Detailed scope: [Exercise Library requirements](EXERCISE_LIBRARY_REQUIREMENTS.md).

### W-2. Routines

- View, create, edit, duplicate and retire reusable system or personal routines as permitted.
- Compose an ordered sequence of exercises, warm-up and cooldown activities, rest/recovery periods and instructions.
- Support individual sets and repeatable series of multiple activities (e.g., circuits, supersets and run/recovery intervals). Single-level repeated series are the v1.0 baseline; nested series are deferred pending concrete needs.
- Support exercise-specific targets, including fixed values, ranges and open-ended or instruction-only activities. Do not require load, repetition count, duration or any other target on every exercise.
- A routine can combine activities of different types and be started independently of a plan.
- Prescriptions retain their point-in-time meaning when adopted into a plan. Editing a library routine does not automatically update a plan that adopted it.

Examples to validate: strength sets with rest, repeated running intervals, timed holds, mixed martial arts practice, and a simple hike without prescribed targets.

### W-3. Plans

- View, create, duplicate and customize system and private plans composed from routines and recovery days.
- Support finite schedules, schedules repeated a specified number of times, and ongoing recurring schedules. A schedule may include different routines across successive weeks.
- Support more than one workout per day and multiple concurrently active plans, maintaining the identity of each plan.
- Start, pause, resume, abandon and restart plans while preserving prior executions and history.
- Explicitly revise future prescriptions within a personal plan execution without changing past prescriptions or records. A change to the reusable definition is a separate operation.
- Provide scheduled and historical views with enough context to distinguish plans. Potential scheduling conflicts or unrecorded workouts may be surfaced, but the system must not silently rearrange them.

A fixed-duration program, a weekly indefinitely recurring schedule, and a four-week repetition of a maintenance week are representative cases. Event-oriented preparation can be represented with finite schedules; a separate event scheduling engine and named phases are not commitments for v1.0.

### W-4. Workout recording

- Start a session from a scheduled workout, a reusable routine, or ad-hoc activity.
- Record live or retrospectively, including summary-only activity (e.g., a walk) without requiring exercise-by-exercise detail.
- Record applicable exercise-specific values such as repetitions, resistance/assistance, duration, distance, intensity and other supported fields, as appropriate.
- Display relevant previous performance as reference, distinguish it from current targets and actual current records. Proposed or prefilled values never constitute performed activity without user confirmation.
- During a session, allow changes to activity order, exercise substitutions, additional or removed exercises, sets and intervals, and explicit skips without changing the reusable routine or plan definition.
- Allow partially completed sessions to be finished, resumed when unfinished, or explicitly discarded.
- Support rest timers and per-move count-up/countdown timers for timed activity, including open-ended holds and target-duration holds.
- Allow optional notes and symptoms before, during and after a session, and at exercise and set/interval level as appropriate. These are user-reported observations, not diagnoses.
- Record date and, when known, start time, duration and applicable summary measures. Allow corrections afterward.

#### Durability and mobile use

Live recording is a mobile-first workflow. It must remain usable with limited space, repeated short interactions and interruptions. Previous performance and recording controls should be accessible without unnecessary navigation or typing.

Persist progress incrementally during a session, rather than waiting until completion. Completing an exercise is a meaningful durability checkpoint; finer checkpoints may be appropriate. Saving must not interrupt recording. An unfinished session can be resumed, including one partially persisted. Distinguish unsynchronized changes; preserve work through temporary connection loss and retry when connectivity returns, without silently creating duplicate records or overwriting changes. Local retention is subject to browser storage availability and must respect user privacy. Full offline operation of the entire module is not required.

Complete a responsive app-frame enhancement before live recording; improve the shared navigation and header on narrow screens rather than create a module-specific workaround. Reuse the Focused task pattern and validate with representative phone widths.

### W-5. Plan execution and scheduling adjustments

- Reschedule one occurrence, swap occurrences, shift remaining scheduled workouts, skip an occurrence, replace its activity, and add ad-hoc workouts associated with a plan when desired.
- Preserve the original prescription, relevant adjustments and actual performed activity. The reusable plan definition is unaffected by execution adjustments.
- Offer optional reasons for adjustments; encourage recording them without making them mandatory.
- A missing record does not cause automatic advancement, rescheduling or skipping. Explicitly skipped means the user indicated the activity was not performed.
- A replacement is a factual association between intended and recorded activity. Whether it fulfills the training objective is not decided by the application.
- Preserve completed history while accommodating explicit revisions of future prescriptions.

### W-6. Training Overview

Provide an action-oriented landing experience that answers what the user plans to do today, what is next, what has recently been recorded, and how to start or record another activity.

- Show relevant active plan context and scheduled work across concurrent plans, with direct access to applicable tasks.
- Provide entry points to the Exercise Library, Routines, Plans and History as capabilities become available.
- Users without an active plan can still start a routine or ad-hoc session and access recent workouts.
- Avoid filler, redundant navigation, streaks or readiness scores added merely to make the landing page appear complete.

### W-7. History and progress

- Retrieve and view chronological sessions and their underlying details, including planned and actual activity where applicable.
- Correct previously recorded workouts while preserving the relevant prescription history.
- Review exercise-specific performance and current and previous plan executions. Provide useful filtering by period, activity, exercise or routine as appropriate.
- Future agents must be able to distinguish historical prescriptions, actual observations and user-reported reasons. Do not infer outcomes from missing data.
- Present performance trends only where comparable values exist. Detailed analytical metrics and automated coaching are not necessary for the initial logging capability.

## Delivery sequence

1. Exercise Library and equipment availability.
2. Routines.
3. Workout Logging (including responsive app-frame work as a prerequisite for live recording).
4. Plans and Plan Execution.
5. Evolve Overview and History alongside working capabilities.

This is a suggested sequence, not a requirement to delay useful Overview or History functionality until all other areas are complete.

## Deferred scope

Public sharing; wearable integrations and activity imports; automatic coaching, readiness and fatigue scoring; automated progression and substitutions; exercise animations; advanced analytics; arbitrary recording field definitions; unrestricted nested workout builders; full offline-first functionality; detailed equipment inventories.

## Reference use

OpenGym, Hevy, Garmin and TrainingPeaks provide domain research examples. Independently implement Wellkin's behavior and visual assets. Do not copy proprietary illustrations or exercise animations, or adopt third-party code or catalogue data without reviewing provenance and license compatibility. See the Exercise Library research requirements for specific catalogue preparation.
