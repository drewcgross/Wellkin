# Wellkin — Workout Logging requirements

Status: Agreed product baseline for Workout Logging exploration (2027-01-02); additional completeness research and interaction design required before visual design.

Parent: [Training module requirements](TRAINING_REQUIREMENTS.md), particularly W-4. Inherits [Training module foundation requirements](TRAINING_FOUNDATION_REQUIREMENTS.md) and builds upon [Exercise Library](EXERCISE_LIBRARY_REQUIREMENTS.md) and [Routines](ROUTINE_REQUIREMENTS.md).

Continues in [timing, saving and review](WORKOUT_LOGGING_TIMING_AND_SAVING.md) (WT-8 to WT-11) and [acceptance](WORKOUT_LOGGING_ACCEPTANCE.md) (validation scenarios, open questions, gates and deferred scope: Sections 3 to 6).

## 1. Objective and exploration boundaries

Enable users to prepare, perform, record, resume and review physical activity with minimal interference in the activity itself. Strength training, endurance, mobility, balance, sport, martial arts and recreational activity are first-class use cases.

A routine editor is a composition workspace; a live workout tracker is an execution workspace. The primary focus of live recording is the current exercise, set, interval, round, instruction or recovery period. A user following a prescription should be able to progress through the entire workout without repeatedly navigating or configuring its structure.

The user decides what they perform and record. Neither a routine nor a plan is a prerequisite for recording a workout. Detailed tracking is available but not a prerequisite for participation.

Continue the existing Training /wayfinder exploration. These requirements establish capabilities, semantics, invariants and observable behavior, not a mandated data model, API, component hierarchy or visual solution. Reuse existing Wellkin engineering, authorization, history, unit, accessibility, composition and copy conventions.

| Capability | Exploration state |
|---|---|
| Training foundation, Exercise Library and equipment availability | Established |
| Routines | Baseline completed |
| Workout Logging | Current exploration |
| Plans and Plan Execution | Fog; preserve known integration boundaries |
| Overview and History | Fog beyond the access and review necessary for recording |
| Goals integration, device integrations and authorized agents | Downstream |

The completeness research, interaction design and visual acceptance process in Section 5 is part of this exploration. Do not treat this baseline as authorization to implement an unreviewed visual design or the remaining Training capabilities.

## 2. Product principles

| ID | Principle |
|---|---|
| WT-P01 | The user's recorded experience is authoritative. |
| WT-P02 | Routines and plans inform workouts but do not dictate what was performed. |
| WT-P03 | The current activity is the primary focus of guided execution. |
| WT-P04 | Following a prescription requires minimal navigation, typing and repeated configuration. |
| WT-P05 | Users can deviate from a prescription without modifying its original definition. |
| WT-P06 | Prescribed, suggested, timer-derived and user-confirmed actual values remain distinguishable. |
| WT-P07 | Recording detail is progressively disclosed according to user preference and activity context. |
| WT-P08 | Timing reflects the recorded timeline independently of the visible UI. |
| WT-P09 | Recording is incremental, durable and recoverable. |
| WT-P10 | Partial completion is a valid outcome; absence of data is not failure or nonperformance. |
| WT-P11 | Detailed recording is useful but optional. |
| WT-P12 | Historical recordings retain their meaning as definitions and prescriptions evolve. |

## WT-1. Workout identity, entry paths and lifecycle

A workout session records an instance of physical activity, whether guided live or entered retrospectively. It is distinct from a reusable routine, a plan, a personal plan execution, and a scheduled workout occurrence.

- Start a workout from an accessible executable routine, from a scheduled workout when Plans becomes available, or without a routine or plan.
- Record an already-performed workout directly without requiring live execution or artificial timer events.
- Support summary-only recordings (e.g. a walk or sporting activity), structured recordings and records with different levels of detail across activities.
- Record workout date and, when known, start time, duration and relevant summary measures. Respect Core date, time, timezone and unit conventions. Historical entry may have a known date but unknown time or duration.
- Preserve any relevant routine or scheduled occurrence association and prescription context. Linking to a plan must not be necessary for the independent workout capability.
- Users can finish a workout even when it is only partially performed or recorded. An unfinished record can be resumed, completed retrospectively or explicitly discarded using existing lifecycle conventions.
- Distinguish an unfinished session from actively running live timing. More than one unfinished session is permitted, but at most one live workout is actively running per user. Starting another live workout while one is running requires an explicit pause or finish of the current one; do not silently complete it. Retrospective entry is not itself an active live workout.
- Distinguish completed/confirmed, skipped, unrecorded and still-pending work. A finished session need not have every prescribed activity confirmed. Do not mark missing activity as skipped, nor infer success or failure from completion.
- No mandatory formal draft/publish workflow. Explore how pre-start adjustments, unfinished records, explicit discard and completed records participate in established save/lifecycle conventions.

## WT-2. Prescription context and workout-specific targets

Distinguish:

| Information | Meaning |
|---|---|
| Exercise definition | Applicable recording characteristics and their meaning. |
| Routine prescription | Reusable ordered activities, guidance and enduring targets. |
| Session plan prescription | Targets and intended structure for a particular scheduled workout, supplied by the future Plans capability. |
| Comparable previous performance | Historical actual observations that may inform the upcoming workout. |
| Workout-specific target | Intended value for this particular workout, including source and any deliberate adjustment. |
| Actual performance | Recorded values or completion explicitly supplied/confirmed by the user, or time observations with their provenance. |

Target resolution, per applicable field and occurrence:

1. Explicit workout-specific target or override.
2. Explicit session plan target, when present.
3. Enduring routine prescription.
4. Comparable previous performance as an editable historical default when no explicit target applies.
5. Unspecified.

This elaborates R-6: historical defaults are useful proposed starting values, not independently established explicit prescriptions or evidence of completed activity. Allow a user to deliberately leave a target unspecified rather than forcibly reintroducing a historical default. Prefill where useful to avoid repetitive entry; distinguish the provenance of prefilled values without requiring duplicate UI.

- Show relevant previous performance as a reference in preparation and execution. Comparable history must respect exercise identity, recording semantics, applicable units, assistance/resistance and relevant set or movement characteristics. Do not assert comparability just because names or units match.
- Preserve the originally adopted prescription, session starting targets, subsequent explicit target changes and actual performance as distinct information. Recording a different actual value must not silently rewrite the target.
- Editing a workout's structure or targets does not modify the reusable routine, plan or later scheduled workouts.
- Preserve an integration boundary through which future authorized agents and Plans can provide session-specific targets without editing the routine. Agent invocation, evaluation, progression algorithms and scheduling are outside this capability.
- The precise historical matching algorithm and resolution checkpoints are exploration decisions (Section 4), not a reason to introduce another independent authoritative history.

## WT-3. Pre-workout preparation

Give the user an understandable overview of the upcoming workout with optional drill-down and changes before starting. Preparation is available, not a mandatory configuration sequence.

- Show the name, relevant description and instructions, ordered prescription, sets and repeated series, prescribed or estimated time where supported, and equipment requirements/compatibility.
- Make session-specific targets and applicable prior performance accessible. Users can inspect details and adjust the upcoming workout, including targets, activity order, recovery, exercises, sets and rounds within the supported composition model.
- Make direct start available without requiring adjustments or acknowledgement of optional missing targets.
- Reuse exercise discovery, favourites, equipment filters and exercise preview. Surface equipment compatibility as advisory, retaining the distinction between no equipment, missing requirements, known mismatch and unknown availability. Do not gate execution on a compatibility assessment.
- Users can replace an exercise before starting, particularly when equipment is unavailable or their preferences change (WT-7).
- Preserve changes made during preparation in the started workout; starting does not silently revert them to the routine defaults.
- Follow existing routine readiness and lifecycle rules, subject to intentional corrections or valid session-specific adjustments. Missing optional targets are not an invalid routine. Investigate how retired references or changed recording definitions should be presented without unexpectedly rewriting adopted prescriptions.
- Distinguish prescribed duration, estimated duration and unknown duration. Reuse established calculation rules; do not present a partial sum of time-based steps as total workout duration.

## WT-4. Guided live execution

The current task must be the primary focus. The user should not need to navigate through an exercise list to record each set or manually locate the next prescribed step.

- Surface the current exercise or other step and the applicable activity-specific values, instructions, prescription and recording controls. Make the current set/round/interval and progress through the workout understandable.
- Provide enough upcoming context to prepare for the next activity; keep the entire workout accessible for inspection, navigation and adjustments without losing current progress or timing.
- Support simple confirmation of a performed set or activity; valid unmodified prefilled values may be confirmed without retyping them.
- On confirmation, progress naturally to prescribed recovery or the next task. Handle supporting steps (generic warm-up, cooldown, rest and instruction), explicit active recovery exercises, traditional sets, warm-up sets and repeated series without turning every step into a strength set.
- Preserve series sequence, repeat count, set order, individual prescriptions and relevant round variations supported by the accepted routine capability. A round is not an additional set count independent of the activities it contains.
- Allow moving to earlier or later activity, viewing exercise reference details, correcting prior recordings and altering the remaining workout. Navigation alone does not assert completion, skip a step, or pause time.
- Show current recording and timer state when the user returns from drill-down or another application destination. Provide an accessible way to return to an active workout.
- Preserve the ability to finish or pause at any appropriate point. Do not require routine completion to allow finishing.
- Ensure a user who chooses a minimal recording view still receives appropriate guided execution and timing, if following a structured workout.
- A focused task is an interaction priority, not a requirement that every activity use the same card or screen layout.

## WT-5. Applicable performance and observation recording

Use the existing controlled Exercise Library field catalogue, definition context, units, movement semantics and validation. Do not introduce a parallel catalogue or arbitrary custom field framework.

Representative coverage to verify against the implemented catalogue:

| Area | Examples |
|---|---|
| Repetition | Reps, each-side or alternating reps; actual repetitions for a to-failure prescription if known |
| Resistance | Added load, assistance, bands, machine settings; do not equate distinct resistance types |
| Timing | Activity or hold duration, intervals, recovery |
| Distance | Distance and elevation gain where applicable |
| Intensity | RIR, perceived exertion, heart rate where supported |
| Speed/output | Pace, speed, cadence, power where supported |
| Context | Optional notes, symptoms and instructions |

- Record applicable actual values at the relevant granularity: session, exercise occurrence, set, interval or round as appropriate; avoid requiring redundant entry. Record summary-only activity without forcing invented sets or steps.
- Respect movement and load-counting semantics, including each-side prescriptions. Preserve warm-up/working distinctions. Use the actual accepted routine capabilities for per-set prescriptions, recovery and round-specific targets.
- Fixed targets, ranges, open-ended targets and instruction-only activities remain meaningful. A target range is not an actual measurement, and a to-failure prescription does not prove that a particular number of repetitions was performed.
- Display relevant units and provide direct entry of applicable fields. Additional fields must not disappear from the model simply because a simpler visual representation is chosen.
- Use reliable deterministic derivations where inputs and semantics support them (e.g. average pace from comparable actual duration and distance). Do not require redundant derived entries or conflate moving time, timer time and elapsed time. Clarify inputs and duration basis where relevant.
- Preserve unknown values as unknown, distinct from explicit zero and unavailable/not applicable fields. Do not reject an otherwise valid recording merely because optional fields are absent. Validate invalid supplied values with specific actionable feedback and preserve other input.
- Provide optional notes and user-reported symptoms before, during and after a session and at exercise/set/interval level where meaningful. Distinguish prescribed instructions from recorded observations. No diagnosis, automatic readiness determination or training advice.
- Training owns workout-context observations, including heart rate or soreness when recorded in the workout context. Do not automatically duplicate these into Biometrics.

## WT-6. Recording detail preferences

Provide three levels of presentation that share the same recording model. These are interaction concepts, not separate workout types.

| View | Intent |
|---|---|
| Summary | Minimal information and interaction for following a workout or recording basic completion. |
| Standard | Routine performance entry using the primary applicable exercise fields (recommended initial default). |
| Detailed | Expanded applicable recording fields, notes and less frequently needed observations. |

- Users can choose their preferred default recording view and switch during a session.
- Switching views must not discard information, reset inputs or change the meaning of confirmation.
- Allow access to additional applicable fields and notes without forcing every field onto the primary interaction. Consider context-specific disclosure; do not hide an explicitly prescribed or previously entered value in a way that makes it unclear what will be confirmed.
- The simple view must distinguish confirmation of completion alone from confirmation of specific actual values. Prefilled values must not become actuals without an unambiguous user confirmation.
- Visual density and recorded granularity are independent: a user may confirm visible targets with minimal interaction or record only completion, and another user may enter expanded detail.
- Determine which controlled fields are standard or detailed for representative exercise types during interaction design. Do not hard-code a universal reps/load form or duplicate preferences per exercise unless evidence warrants it.

## WT-7. Workout adjustments and exercise replacement

Allow intentional deviations both during preparation and execution, without changing the reusable definition or future scheduled workouts.

- Add, remove, reorder and explicitly skip exercises or supporting steps. Adjust targets, sets, intervals, rounds and recovery within the supported composition model. Preserve completed actuals and relevant history if remaining activities are rearranged.
- Removing a planned activity and explicitly skipping it are distinct from leaving it unrecorded. Retain the original adopted prescription even when the current workout composition differs. Do not silently delete recorded actuals as a side effect of a structural change.
- Provide a first-class **Replace exercise** action, particularly useful before starting when equipment or preferences differ. The replacement occupies the original occurrence's position, including within a series, and may reference any appropriate accessible exercise selected by the user.
- Reuse the exercise library and preview/filter experience for choosing a replacement; related exercise families may help discovery but must not imply equivalence or suitability.
- Carry over target values or compatible prescription structure only when meanings are compatible and the user explicitly accepts them. Do not blindly carry over loads, reps, assistance or incompatible fields; newly selected exercises use their applicable recording definitions.
- Preserve the factual link when a user explicitly replaces one exercise with another. Do not infer a replacement from independent removal and addition. Replacement is not a claim of equivalent movement, muscle coverage, effect or fulfillment of the original training objective.
- Optional reasons for changes may be recorded but are not required. No automatic substitutions or recommendations.
- Changes are immediately reflected in the guided sequence and upcoming task without resetting unrelated recorded data or timing.
