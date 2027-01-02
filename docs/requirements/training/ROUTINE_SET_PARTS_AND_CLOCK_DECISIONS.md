# Wellkin — Set parts, clock formats and continuous timing in routines (#367)

Part of the [Routines requirements](ROUTINE_REQUIREMENTS.md). Status: decided, not yet built. Layout and final on-screen wording come with the design ([#368](https://github.com/drewcgross/Wellkin/issues/368)). How a workout records each is in [WT-12](WORKOUT_LOGGING_SETS_AND_HISTORY.md#wt-12-what-a-set-or-series-can-hold).

## Sets with parts

* **Drop set**: a working set followed by one or more drops, in order. Each drop has its own optional targets, for any field the exercise records, To failure included. A drop has no note or recovery of its own; the set's recovery comes after its last drop. Changing to another exercise is not a drop: use a series.
* **Rest-pause set**: its repetitions target is the total, exact, a range or empty, beside targets for other fields such as load. How the total splits into parts is known only once performed, so it is never prescribed. To failure and RIR aren't offered, as neither describes a total. A pause length goes in the set's note.
* **Clusters** planned in advance, such as 5 × 2 with 15 seconds between, are ordinary sets with a short recovery.
* **Where allowed**: working sets only, never warm-up sets. A drop set needs an exercise that records repetitions or a hold; a rest-pause set needs repetitions. A set is one or the other, never both.
* **In a series**: allowed with fixed rounds, and can differ by round, such as a drop in the last round only. Not allowed in a clock format.

## Clock formats

Every series has fixed rounds, the default, or one of three clock formats. The format is a setting of the series, not a new kind of step, and one exercise is enough. Repeating a format with a break between is several series with Rest steps between them.

| Format | Prescribes | Targets by round | Rest steps inside |
|---|---|---|---|
| As many rounds as possible (AMRAP) | One exact time; no number of rounds | No, every round is the same | Yes, the clock keeps running |
| Every minute (EMOM) | An interval length, 1:00 unless changed, and rounds | Yes | Only as an interval of its own |
| For time | Rounds, and an optional exact time cap | Yes, as in 21-15-9 | Yes, the clock keeps running |

* **Recovery**: no clock format has recovery between rounds.
* **What fills an interval** is the author's choice: the whole series, or one step at a time in turn. With one step at a time, a Rest step fills an interval and has no time of its own. What is left of an interval is the rest.
* **Number of intervals**: the author enters rounds, and the resulting total is shown. Three steps taken in turn for 4 rounds are 12 intervals. A round stays one pass through the series. Instructions never take an interval.
* **For time with a cap**: reaching the cap first gives rounds plus extra repetitions as the result, not a time.
* **Rising ladders** in an AMRAP (3, 6, 9 and so on) go in a note for now.

## Continuous timing

* A setting the author turns on for a series with fixed rounds. Off by default and never inferred. Clock formats don't offer it, as they run their own clock.
* Steps with an exact time move on by themselves. A step without one (repetitions, distance, To failure, a range or nothing stated) waits for the user. Recovery follows the same rule.
* It is offered once any step has an exact time, and later edits never make it an error.
* An instruction shows with the step after it and never stops the clock.
* A time for each side runs once per side.

## Ready to use

These can be saved, but the routine isn't ready to use:

* As many rounds as possible without a time.
* Every minute, when the exact times in one interval add up to more than its length. Estimated time never counts here.

An empty time cap, a part without targets, and continuous timing with no exact time left are never flagged.

## Time estimate

Extends the [time estimate](ROUTINE_BROWSE_DECISIONS.md#time-estimate-r-7).

* **As many rounds as possible**: its time, exact.
* **Every minute**: the number of intervals times their length, exact.
* **For time**: the estimate of its work, never more than the cap. If the work can't be estimated, the cap, shown as an estimate ("About"). With neither, "No time estimate".
* **Drop set**: each drop adds its own time, by the rules for a set.
* **Rest-pause set**: its total repetitions. Pauses aren't counted.
* **Continuous timing** changes nothing.

## Sets by muscle

* A set with parts counts once.
* Every minute and For time count one set a round.
* As many rounds as possible counts none, as its rounds aren't known. Its exercises are named among what is left out, and their muscles still show as worked.

## Changes that lose something

* Changing a series' format, or the kind of a set, removes what no longer fits, with Undo.
* Moving an exercise into a clock format names the parts and other details it would lose first, as moving into a series does today.
* If an exercise no longer records a field, **Use current** lists and removes its targets in drops too. A rest-pause set whose exercise no longer records repetitions becomes an ordinary set, and so does a drop set whose exercise records neither repetitions nor a hold.

## Names, limits and Wellkin's routines

* **Series label**: a clock format's name replaces Superset, Intervals or Series. Names are in plain words, with the abbreviation (AMRAP, EMOM) in the hint. "Every minute" reads "Every 2 min" when its interval is longer.
* **"Intervals"** stays the label for two cardio exercises taking turns. As a term, an interval is one slot of Every minute.
* **Limits**: 10 drops a set, each counting toward the 500 sets and rounds with their own targets in a routine. Times follow the existing limits.
* **Administrators** can use all of this in Wellkin's routines. The release changes no existing routine: which starter routines should use continuous timing is a content review, planned with the slicing ([#369](https://github.com/drewcgross/Wellkin/issues/369)).
