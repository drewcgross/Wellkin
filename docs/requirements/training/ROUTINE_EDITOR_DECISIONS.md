# Wellkin — Routine editor decisions (#295)

Part of the [Routines requirements](ROUTINE_REQUIREMENTS.md).

Settled against the editor's reference boards (`docs/reference/routine-editor/`), before its design on the Wellkin design system. They refine R-3 to R-5 and R-10 and the decisions in #290 and #293.

* **Recovery**: set once for an exercise step, or for each set where its sets vary. Both are supported.
* **Rounds**: rounds of a series repeat by default. An exercise in a series may have different targets by round (R-3).
* **What the target is**: the author says what an activity aims at, such as distance or duration for a run, or load and repetitions for a strength exercise. A target describes the aim; it is never an end condition (R-4).
* **Pace**: a target in its own right, entered as time per distance (min/km, or min/mi in the imperial unit system). Devices measure training against a target pace, so it is not only derived from distance and duration. This adds a field to #293's targets; see R-4 for how it is stored and its units.
* **Distance or duration**: a cardio step goes by one of them, never both (R-4). "Go by" chooses which.
* **Time display**: routine targets show lengths of time by the rules in `COPY_VOICE.md` (Lengths of time), where 75 minutes is "75 min". Recorded times keep `performance-fields.ts`' `h:mm:ss`; this work leaves them alone, so the two differ for now.
* **Discard asks first**: the editor's Discard opens the shared confirmation ("Discard unsaved changes?") before dropping changes. This is an exception to `UI_COMPOSITION_BEHAVIOUR.md` (Unsaved changes), where an explicit discard needs no further confirmation, because a long edit can't easily be recreated.
* **Ready**: a routine is ready when it has a name, at least one exercise, and no empty instruction. A missing optional target is never flagged.
* **Name**: required to save, so a routine never appears unnamed in a list.
* **Series label**: Superset, Intervals or Series, chosen from the series' shape; its hint explains that shape. Nothing extra is stored.
* **Retired or updated exercise**: the editor marks it. "Got it" acknowledges the change; Replace swaps the exercise in this routine only. This is not the deferred exercise substitution.
