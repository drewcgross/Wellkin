# Wellkin — Routines requirements

Status: Agreed product baseline for Routines exploration (2026-12-23).

Parent: [Training module requirements](TRAINING_REQUIREMENTS.md). Inherits [Training module foundation requirements](TRAINING_FOUNDATION_REQUIREMENTS.md) and builds upon the completed [Exercise Library](EXERCISE_LIBRARY_REQUIREMENTS.md). Acceptance scenarios and handoff: [Routines acceptance](ROUTINE_ACCEPTANCE.md).

## 1\. Objective and exploration boundaries

Complete, review and accept Routines before elaborating Workout Logging. Downstream examples inform boundaries but do not authorize implementing downstream functionality.

## R-1. Routine identity and ownership

A routine is a reusable prescription for one workout, which may combine activities of different types. It is neither a scheduled occurrence nor a record of activity performed.

* A routine has a meaningful name, optional description, and an optional note.
* Users can browse, create, edit, duplicate and retire their own private routines. They can view and independently copy accessible system routines.
* Authorized administrators maintain system routines through Training administration, not Content Studio. System routines reference system exercises, not private exercise definitions; personal routines may reference accessible system and personal exercises.
* Copy the routine's complete prescription into an independent definition while retaining valid references to exercise definitions. Do not duplicate the referenced exercises themselves. Later changes to the source routine do not silently change its copy.
* Use stable identities, existing authorization and lifecycle conventions, and preserve historical meaning upon editing or retirement. Retired routines are not offered for new use by default.
* Routines have no scheduling information, actual performance, session execution state, or progression engine. They will eventually be usable independently of a plan.
* Personal routines and their metadata remain private. Public sharing, routine marketplace functionality and agent interaction are not part of this capability.

## R-2. Routine composition

A routine defines an ordered sequence of prescribed activities, intentional breaks and contextual guidance. Explore a composition model that supports the following without prescribing the underlying representation:

|Element or concept|Intended meaning|
|-|-|
|Exercise step|A reference to a specific exercise definition with applicable optional performance targets and notes. The same exercise may occur more than once with different prescriptions.|
|Generic warm-up|An intentional warm-up activity without requiring enumeration of each exercise performed. May have optional duration and notes.|
|Generic cooldown|An intentional cooldown activity, with optional duration and notes, without requiring a detailed exercise list.|
|Rest|An independently positioned break, e.g. to hydrate, stretch or transition.|
|Note step|Guidance placed at a meaningful point in the sequence, without requiring performance recording.|
|Repeated series|An ordered collection of prescribed activities and relevant steps performed repeatedly.|

* Support explicitly prescribed exercises used for warm-up, cooldown or active recovery in addition to generic warm-up and cooldown steps. These roles do not require separate exercise definitions or a new mandatory section hierarchy.
* Preserve the order of elements and allow users to add, remove, duplicate and reorder them.
* Generic warm-up, cooldown and rest are routine concepts, not artificial entries that must be added to the Exercise Library.
* Ordinary single-activity or note-led routines must be simple to author. Rich composition must be optional, not a prerequisite.
* Do not interpret a note as a measured observation or automatically determine whether it was followed.

## R-3. Sets and repeated series

Support traditional sets of an exercise and single-level repeated series of multiple activities, covering circuits, supersets, repeated run/recovery intervals, and similar structures.

* Traditional sets may share a common prescription; users must also be able to prescribe different targets and notes for individual sets without creating separate exercise definitions or unnecessarily duplicating exercise steps.
* Provide convenient ways to prescribe multiple identical sets and adjust individual sets. Support distinguishing warm-up and working sets without requiring an exhaustive taxonomy of advanced training methods.
* A repeated multi-activity series specifies its sequence and positive repeat count. Initially, rounds repeat the same prescription.
* Support repeated series without nested series or per-round overrides in the initial capability. Revisit these only when concrete use cases demonstrate a need.
* The user experience should present concepts in ways that suit their use cases. A common underlying representation does not require a generic programming-style builder or identical interaction patterns for strength sets, circuits and intervals.
* Do not mandate distinct persistence types or semantic differences for labels such as circuit, superset and interval unless the exploration demonstrates distinct required behavior.
* Preserve independently prescribed set targets and notes and the scope/order of repeated activities.

Representative validation structures include conventional strength sets, sets with changing loads and repetitions, a repeated pair of exercises, a repeated circuit, and a running interval alternating running and walking.

## R-4. Exercise-specific targets and guidance

Use the Exercise Library's existing controlled performance-field definitions, applicable units, movement semantics, load-counting semantics and validation. Extend them only when a concrete Routines use case demonstrates a gap.

* Each applicable performance target is optional. An absent target is not zero, an error or necessarily an incomplete prescription.
* Support fixed numerical values and ranges where meaningful. Validate bounds, field types and units using existing domain conventions.
* Support an explicit **To failure** repetition target as an alternative to a fixed or ranged repetition target. It is author-selected, not a default or automatic recommendation. Do not introduce an arbitrary stopping-condition language.
* Support non-numeric targets where the exercise's controlled recording fields genuinely permit them, such as a setting. Do not equate band ratings or assistance with added free-weight load or invent equivalent mass.
* Permit multiple applicable targets on the same prescription. Do not implicitly turn duration, distance, repetition or other simultaneous targets into automated completion conditions.
* Encourage useful targets by presenting applicable fields naturally in the authoring experience; do not force targets, score prescription completeness or warn about every omission.
* Support notes at routine, exercise step, individual set, series and note step level. Preserve the distinction between general exercise technique and notes specific to a routine prescription.
* The existence of guidance does not require all guidance to appear during future live logging. Appropriate execution-time disclosure is fog; do not introduce speculative visibility infrastructure now.

## R-5. Rest and recovery

Support intentional recovery without making it a mandatory property of training.

* Allow optional recovery between sets of an exercise and between repetitions of a repeated series.
* Allow independent Rest steps at user-selected positions in the sequence.
* Treat active recovery (e.g. walking between running intervals) as a prescribed exercise, rather than an inactive Rest step.
* Allow fixed duration, duration range, or unspecified duration, together with an optional note.
* Between-set or between-round recovery applies between repetitions, not automatically after the final repetition. Users can add a Rest step when an additional break is intended.
* Do not automatically add rests or recovery prescriptions, infer readiness, or implement timer execution. Reuse underlying duration semantics where appropriate while presenting contextual terminology.

## R-6. Reusable prescriptions and evolving workout targets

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

## R-7. Discovery and derived summaries

* Add Routines as a Training destination once functional. Use existing module navigation, responsive composition, loading, error, empty-state and search privacy conventions.
* Provide browsing, search by routine name and useful filtering. Support favourites and optional personal tags, with the established interaction patterns from the Exercise Library.
* Support an optional author-assigned experience level: Beginner, Intermediate, Advanced, or not specified. Make it useful for discovery, but do not infer personal suitability, rate workout intensity or restrict access based on this classification.
* Distinguish Wellkin and personal routines. Make retired routines discoverable when explicitly requested.
* Derive activity categories from constituent exercise definitions instead of requiring redundant routine classification. A routine may contain several activity categories. Overall training intent or separate classification is fog.
* Display useful derived summaries of activities, required equipment and intended muscle groups. Do not require users to manually maintain these summaries.
* Reuse the existing front/back anatomy visualization and accessible primary/secondary text. For the initial aggregation, a group is primary if designated primary by any included exercise, and secondary if designated secondary by an included exercise but never primary. Missing data remains unknown. Do not promote a secondary group to primary solely because of repeated involvement.
* Frequency of involvement and cumulative training stimulus are distinct from primary/secondary roles. Further investigation of meaningful involvement counts, weighting, muscle distribution visualization and stimulus analysis is fog. Do not represent the initial visualization as activation, training volume, fatigue, suitability or measured physiological effect. Do not infer aerobic versus anaerobic characteristics merely from activity classification.
* Use relevant summaries to support understanding and discovery, not to assess the adequacy of a routine.

## R-8. Equipment compatibility

* Reuse Exercise Library selection, favourites, search and filtering, including Fits my equipment when applicable.
* Derive required equipment and compatibility from constituent exercise definitions, respecting conjunctions and alternatives and distinguishing no equipment from unspecified requirements.
* Show useful information about equipment availability or mismatches without implying that a routine is safe or suitable for a particular user.
* Compatibility is advisory. Users can create, retain and view routines requiring equipment they do not currently have, or with unknown availability.
* Do not create a manually maintained second equipment inventory on the routine.
* Equipment grouping/classification may be explored as catalogue growth warrants. Specific equipment capabilities, model-dependent achievable loads, adjustable dumbbell settings, inventories by location and detailed equipment configuration remain outside v1. Do not introduce speculative structures for them.

## R-9. Lifecycle dependencies and historical integrity

Adopting an exercise into a routine preserves its prescription-relevant meaning. Subsequent changes to the definition, including retirement, must not silently reinterpret an existing prescription. Routine revisions similarly must not reinterpret previously adopted prescriptions or historical records.

* Distinguish informational edits from changes that affect the interpretation of a prescription. Do not require explicit approval for every textual correction.
* When newer recording characteristics would change an existing prescription's meaning, make the material difference available for explicit review or revision when relevant to routine editing. Do not silently discard targets or change their meaning.
* Newly selected exercises use their current applicable definition; existing adopted prescription semantics remain stable until intentionally revised.
* Existing routines can retain retired exercise references. Identify affected exercises in detail and provide a subtle indication and filter for routines containing retired exercises, including in administration.
* When an administrator retires a system exercise, identify dependent active system routines and provide access to review, update or retire them explicitly. Do not cascade retirement or automatically change dependent routines. Do not expose private routine contents through administrative dependency inspection or modify personal routines automatically.
* A routine containing a retired exercise is not itself necessarily retired. Existing prescriptions remain understandable.
* Future sessions must not be interrupted or silently changed because an exercise or reusable routine changes during execution. Do not require ordinary execution to adopt a new revision solely because one exists. Specific workout execution behavior is fog.
* Investigate the established trigger-based history and retrieve-as-of mechanisms. Validate that adopted definition meaning can be recovered accurately, including referenced recording semantics, without unnecessarily duplicating historical data.
* Evaluate representative historical retrieval costs and avoid repeated per-reference temporal lookups where batch retrieval or existing mechanisms can meet the need. Do not mandate snapshots, new version tables, caching or materialization in advance of evidence.
* Raise material gaps in existing lifecycle/history support rather than conceal them with speculative parallel infrastructure.

## R-10. Authoring, validation and interaction

* Provide a deliberate routine construction and editing experience suitable for both wide and narrow layouts. Reuse established UI patterns and existing exercise discovery where they satisfy the need; explore and prototype the editor within Wayfinder.
* Present the ordered structure and individual prescriptions clearly, including the extent of repeated series, optional targets, rest and recovery, and notes.
* Allow a named routine to be saved before activities are added. Do not introduce a formal publishing or draft lifecycle solely to represent incomplete construction.
* Distinguish saveable work from a valid, usable workout prescription. A routine eligible for future execution has a meaningful name, at least one meaningful activity (not merely rest or notes), a valid structure, authorized references and valid supplied targets. Missing optional targets do not invalidate a routine. Retired references are governed by R-9, not automatically invalidated.
* Invalid supplied values or contradictory structure receive actionable validation feedback. Preserve inputs on recoverable errors and follow existing save/discard and conflict behavior.
* Do not expose a nonfunctional Start workout action. Eligibility may inform routine presentation; actual starting and recording are downstream.
* Apply existing shared patterns for list/detail, action placement, optional additions, favourites, collapsible collections and responsive controls where appropriate. Avoid speculative component extraction or unrelated redesign.

## Decisions from the routine editor design (#295)

Settled against the editor's reference boards (`docs/reference/routine-editor/`), before its design on the Wellkin design system. They refine R-3 to R-5 and R-10 and the decisions in #290 and #293.

* **Recovery**: set once for an exercise step, or for each set where its sets vary. Both are supported.
* **Rounds**: every round of a series is the same. An exercise is not varied by round.
* **What the target is**: the author says what an activity aims at, such as distance or duration for a run, or load and repetitions for a strength exercise. A target describes the aim; it is never an end condition (R-4).
* **Pace**: a target in its own right, entered as time per distance (min/km, or min/mi in the imperial unit system). Devices measure training against a target pace, so it is not only derived from distance and duration. This adds a field to #293's targets.
* **Ready**: a routine is ready when it has a name, at least one exercise, and no empty note step. A missing optional target is never flagged.
* **Name**: required to save, so a routine never appears unnamed in a list.
* **Series label**: Superset, Intervals or Series, chosen from the series' shape; its hint explains that shape. Nothing extra is stored.
* **Retired or updated exercise**: the editor marks it. "Got it" acknowledges the change; Replace swaps the exercise in this routine only. This is not the deferred exercise substitution.
