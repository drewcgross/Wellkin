# How established systems record workouts

Research for #361, 2027-01-02. Compared with the baseline, `docs/requirements/training/WORKOUT_LOGGING_REQUIREMENTS.md`. Walkthroughs, smaller cases, recurring problems, web limits and the field comparison are in [workout-recording-walkthroughs.md](workout-recording-walkthroughs.md).

This reports facts and options. The decisions belong to the consolidation ticket.

**How each claim is marked**

- **[D]** documented by the vendor or the project.
- **[C]** read in openGym's source, at commit `1160bc00` (2026-12-13).
- **[U]** reported or requested by users. An openGym issue is [U] evidence of a need, even when its author is a maintainer.
- *(excerpt)*: seen only in a search result, not on the page.

No app was installed or used. openGym is over-represented because its code and issues are public. One project's issues show that a need exists, not how common it is.

## In short

- The baseline is strong on durability, provenance and partial completion, often stricter than any system read.
- Its largest gaps are in **what one set or block can contain**: two sides, several parts, or a score against a clock. These reach shipped Routines and the performance fields, so they are the costliest to add later.
- Next is **time**: the moment a user confirms a set is often not when they did it, and workouts are left running.
- Then **identity**: one workout can come from several routines, or from an earlier workout.

## Missed use cases, by downstream impact

### 1. Left and right recorded separately

Touches WT-5, WT-8a, WT-8b, WT-V06, WT-V17. Affects: **performance fields, Routines, timers, history**.

The baseline "respects each-side semantics", but Wellkin records one value that stands for both sides. 10 reps left and 7 right can't be recorded, nor can work on one side only.

- openGym stores each side's own reps, load and done state [C: [model.ts][c-model]].
- Bevel users ask for separate left and right sets; 59 votes, marked planned [U: [board][bevel]]. Trainerize has the same request [U: [board][trainerize]].
- A Garmin user doing physiotherapy on one limb can't say which side [U: [forum][g-side]].
- Users want the second side's timer to follow the first, with time to change sides [U: [#1854], [#1345]].
- One exercise may mix two-sided and per-side sets [U: [#1859]].

Options: one value per side on any each-side set; one value with an optional split; or sides out of scope, stated.

### 2. One set made of several parts

Touches WT-5, WT-8a, WT-V01, WT-V02. Affects: **set model, Routines, recovery, comparison**.

Drop sets, rest-pause, myo-reps and clusters have several loads or rep counts and little or no recovery inside one set. Routines ships only warm-up and working sets.

- Hevy has warm-up, normal, failure and drop sets. Its rest timer doesn't start when the next set is a drop set [D: [Hevy][h-types]]. Jefit has the same four kinds [D: [FAQ][jefit]].
- openGym separates drops (extra work after the set) from clusters (a breakdown of the set's total) [D: [SET_TYPES][c-types]]. Mixing up the two gave silently wrong numbers [U: [#2129]], and a rest-pause start was logged as a warm-up [U: [#1252]].
- A related need: one set of a reps exercise done as a hold, or with partial range or tempo [U: [#1093], [#1140]].

Options: linked sets with no recovery between them; parts inside a set; or a note only. Linked sets look closest to today's model, but need a "no recovery, same effort" meaning.

### 3. Blocks scored against a clock

Touches WT-4, WT-5, WT-8b, WT-V03, WT-V07. Affects: **Routines series, timing, result model**.

A Routines series has a fixed number of rounds. Three common formats don't:

| Format | What ends it | What is recorded |
|---|---|---|
| AMRAP (as many rounds as possible) | The time cap | Rounds plus extra reps |
| EMOM (every minute on the minute) | The number of intervals | Done or missed per interval; what is left of the minute is the rest |
| For time | The work, or a cap | Time taken |

- openGym has modes for circuits, AMRAP, EMOM and intervals. Each EMOM interval starts at start + n × length, so lateness never builds up [C: [circuit.js][c-circuit]].
- Users asked for them repeatedly [U: [#560], [#725], [#765], [#507]], then for complexes inside an EMOM round [U: [#2207]].
- A movement's total in such a block isn't a set, and shouldn't set a record as one [U: [#1855]].

The baseline's only result for a block is its sets. **The block itself needs a result.** In an EMOM, recovery isn't a prescribed length at all, which WT-8a doesn't allow for. Options: add to Routines; record only, in an unstructured workout; or defer, but leave room for a block result.

### 4. Confirmed later than performed, or never finished

Touches WT-1, WT-8c, WT-8d, WT-10, WT-V12, WT-V14, WT-V16. Affects: **timing, lifecycle, duration**.

WT-8c defines duration from start to stop. Users forget to stop, or confirm several sets at once.

- A 50-minute workout finished the next morning read as 30 hours. openGym now ends at the last work when Finish comes more than 20 minutes after it. An earlier version cut a 107-minute workout to 7 [C: [finish-workout.ts][c-finish]; U: [#1021]].
- It asks "still training?" after 45 quiet minutes, then finishes by itself. It never discards, and can reopen for 24 hours [C: [forgotten-workout.js][c-forgot]]. A deliberately paused workout was once ended as forgotten [U: [#1449]].
- A Garmin watch saves a stopped activity by itself after 30 minutes, and offers Resume Later [D: [fēnix 7][g-stop]].
- Hevy lets the user change the duration when saving [D: [Hevy][h-duration]].
- openGym treats confirmations seconds apart as catching up, not as performance times [C: [finish-workout.ts][c-finish]].

So: a confirmation time is provenance, not evidence of when a set was done. Recovery shouldn't start for each set of a catch-up. Finish needs "when did you stop?". A forgotten workout also blocks the next one, since only one may run.

### 5. Workouts that don't come from exactly one routine

Touches WT-1, WT-2, WT-10, WT-V09, WT-V10. Affects: **identity, prescription link, history**.

WT-1 keeps "any relevant routine" and says nothing of several.

- Users combine routines, or add one midway; openGym keeps a list of routines and marks which each exercise came from [D: [COMBINE_ROUTINES][c-combine]].
- They pick up what was left from last time [U: [#985], [#2332]]. Counting leftovers as the next routine was a bug [U: [#1648]].
- Hevy copies an earlier workout as a new one [D: [Hevy][h-copy]]. The baseline has no way to repeat a workout.
- Two workouts in a day must both show [U: [#1538]].

Options: associate the routine with each activity rather than only the workout; that also covers repeats and leftovers. Saving a workout as a new routine is a separate choice.

### 6. Effort of a whole workout, and fields promised but absent

Touches WT-5, WT-6, WT-V05, WT-V07. Affects: **performance fields, session model**.

WT-5 names perceived exertion, heart rate, elevation, speed, cadence and power "where supported". **None is one of the eight fields.** RIR is whole numbers only, and doesn't suit a run or a match.

- Jefit asks for one effort rating for the whole session, not per set [D: [FAQ][jefit]]. Garmin asks for effort and feel after saving [D: [fēnix 7][g-stop]].
- Hevy offers RPE per set, with half steps [D: [Hevy][h-rpe]].
- openGym offers RIR, RPE or neither, and can leave warm-ups out [U: [#1374]].
- Users want calories from a rowing machine [U: [#1847]], and sets with RIR but no reps [U: [#1922]].

See the field comparison in the second file. A session-level effort field is the smallest addition with the widest use.

### 7. The same number on a different machine

Touches WT-2, WT-3, WT-5, WT-V07, WT-V08. Affects: **comparable history, units, equipment**.

- Hevy says machine loads aren't comparable and advises duplicating the exercise [D: [Hevy][h-machine]].
- Users want history per gym or brand, and to choose the gym at the start [U: [#988], [#2014]].
- They want kg for one exercise and lb for another [D: [Hevy][h-units]; U: [#657]], or to enter the number of plates [U: [#1194]].

WT-2 says names and units don't prove comparability, but gives the user nothing to record that would. Options: the equipment used per activity; the existing `setting` text; or a note.

### 8. Which "last time", and what a change carries to

Touches WT-2, WT-V01, WT-V02, WT-V11. Affects: **history lookup, prefill**.

- Hevy lets users choose last time in any workout, or only in the same routine [D: [Hevy][h-previous]].
- A changed load should carry to the next sets [U: [#2400]], but never over a set with its own planned load [U: [#1629], [#1166], [#2156]]. The baseline doesn't mention carrying.
- The same exercise twice in a workout got mixed up [U: [#1455]].
- A workout entered for last Tuesday must use history as of last Tuesday [C: [backfill.js][c-backfill]].
- Some notes should return next time ("seat 4"), which WT-5's notes don't cover [D: [Hevy][h-notes]; U: [#2139]]. One wrongly followed a replacement [U: [#2093]].

### 9. Keeping a change for next time

Touches WT-P05, WT-2, WT-7, WT-10. Affects: **interaction, Routines**.

WT-P05 rightly protects the routine. But users often do want it changed, and without an offer must edit it from memory.

- Hevy asks at the end: update the routine, or keep the original [D: [Hevy][h-update]]. New loads and reps update it by default, unless switched off [D: [Hevy][h-previous]]. Strong asks too [D: [Strong][s-update]].
- It was a well-supported openGym request, as was keeping a swapped exercise [U: [#1705], [#2013]].

Options: an explicit, itemized offer at finish; a link to the editor; or nothing. An offer must handle a routine changed meanwhile, and Wellkin's own routines, which a user can't edit.

### 10. Taking back a confirmation, a skip or a start

Touches WT-4, WT-7, WT-8a, WT-V10, WT-V17. Affects: **state transitions, timers**.

WT-4 allows corrections but doesn't say what happens to what the confirmation set off.

- Unconfirming a set should cancel its recovery [U: [#2325]]. Confirming again mid-round started the round's recovery early [U: [#1623]].
- There was no way back from an accidental skip [U: [#1564]], and an accidental start is hard to cancel [U: [#2070]].
- openGym questions a likely slip, such as 300 for 30 [U: [#811]].

### 11. Breaks that aren't "recovery after a set"

Touches WT-8a, WT-V01, WT-V02. Affects: **Routines, estimates, timers**.

Wellkin has no recovery after the last set, so nothing times the walk to the next station unless the author added a Rest step.

- Users want a longer break between exercises, or time to change plates [U: [#1020], [#2160]], and a break inside a superset round [U: [#1656]].
- Strong, Hevy and Jefit can start a default rest when nothing is prescribed [D: [Strong][s-rest], [Hevy][h-rest], [FAQ][jefit]]. The baseline covers only a count-up.
- Some want overtime counted after expiry, others want it hidden [U: [#1979], [#2063]].

### 12. Getting into and out of a timed hold

Touches WT-8b, WT-8c, WT-V03, WT-V06. Affects: **timers, sound**.

- A get-ready count before the hold starts [U: [#1386], [#1994]]. The baseline has none.
- Time held past the target must be kept [U: [#2094]].
- Removing an exercise must stop its countdown, or it runs against another set [U: [#2446]].
- A timer or stopwatch that belongs to no set [U: [#1078], [#2324]]. Section 6 defers a generic timer.

## Baseline requirements the evidence contradicts or leaves unsupported

| Requirement | Finding |
|---|---|
| WT-P03, WT-4: one current task | Hevy, Jefit and Strong are built around an editable list; Garmin and openGym's guided layout around a step. No evidence says one suits all. Lists are good for filling in and looking ahead, steps for timed work. |
| WT-P05: never change the routine | Hevy updates loads and reps by default; Strong asks. An explicit offer doesn't break the principle. |
| WT-P06, WT-6: prefilled and confirmed values distinct | Systems use one tick for "done with these values". None read has "completion only" as its own kind of confirmation. |
| WT-1: several unfinished workouts | openGym holds one. None was confirmed to support several; Garmin's Resume Later is the nearest. This adds cost without evidence of demand. |
| WT-5: pace, heart rate, power and others | Not in the eight fields. |
| WT-6: three levels of detail | No system read has three named levels. They use separate switches (effort, timer) or layouts. |
| WT-7, WT-V13: removed, skipped and unrecorded distinct | Not found anywhere. openGym saves only confirmed work. Wellkin would have to teach it. |
| WT-8a: cue at both ends of a recovery range | Not found anywhere. The systems read use one length. |
| WT-8c: pause | Jefit can't pause at all [D: [FAQ][jefit]]. openGym can, and a late finish after a pause broke the times [U: [#1785]]. Garmin's "elapsed" runs until **saved**, not stopped [D, *(excerpt)*: [Garmin][g-time]]. |
| WT-7, WT-8c: reasons for changes or pauses | Optional in the baseline. None found in any system. |

## Not confirmed

- Garmin's time definitions: its support site refused access. The wording above is from a search excerpt.
- Anything by using it: sounds, tap counts and screens are as sources describe them.
- Hevy's request board and community forums, its offline behavior, and what it does with a forgotten workout.
- Jefit's "automatic progression through timed activities". Its FAQ documents only a HIIT countdown and a hold stopwatch.
- Skipping or discarding a set inside a Garmin structured workout.
- Whether a web app can sound a cue on a locked iPhone. This needs a device test before WT-8b is designed.
- Dedicated mobility and interval-timer apps weren't studied.

[bevel]: https://feedback.bevel.health/feature-requests/p/improve-single-vs-double-arm-exercise-logging
[c-backfill]: https://github.com/DuarteSantos8/openGym/blob/1160bc003c7f568482331a089dcba18e6a472036/frontend/src/lib/backfill.js
[c-circuit]: https://github.com/DuarteSantos8/openGym/blob/1160bc003c7f568482331a089dcba18e6a472036/frontend/src/lib/circuit.js
[c-combine]: https://github.com/DuarteSantos8/openGym/blob/1160bc003c7f568482331a089dcba18e6a472036/docs/dev/COMBINE_ROUTINES.md
[c-finish]: https://github.com/DuarteSantos8/openGym/blob/1160bc003c7f568482331a089dcba18e6a472036/frontend/src/lib/finish-workout.ts
[c-forgot]: https://github.com/DuarteSantos8/openGym/blob/1160bc003c7f568482331a089dcba18e6a472036/frontend/src/lib/forgotten-workout.js
[c-model]: https://github.com/DuarteSantos8/openGym/blob/1160bc003c7f568482331a089dcba18e6a472036/frontend/src/types/model.ts
[c-types]: https://github.com/DuarteSantos8/openGym/blob/1160bc003c7f568482331a089dcba18e6a472036/docs/dev/SET_TYPES.md
[g-side]: https://forums.garmin.com/apps-software/mobile-apps-web/f/garmin-connect-mobile-andriod/398638/strength-training-exercises-need-left-right-only-option
[g-stop]: https://www8.garmin.com/manuals/webhelp/GUID-EECCAC99-90D6-4AB1-9A3A-EC433D3365E2/EN-US/GUID-996CC115-E86F-4FA9-8C13-1405A9A7485F.html
[g-time]: https://support.garmin.com/en-US/?faq=k5TPjwyAWi5f4hnObUAVf7
[h-copy]: https://help.hevyapp.com/hc/en-us/articles/35361530647959
[h-duration]: https://help.hevyapp.com/hc/en-us/articles/34513981310615
[h-machine]: https://help.hevyapp.com/hc/en-us/articles/43651329105687
[h-notes]: https://help.hevyapp.com/hc/en-us/articles/36011779117591
[h-previous]: https://help.hevyapp.com/hc/en-us/articles/34105442929943
[h-rest]: https://help.hevyapp.com/hc/en-us/articles/35385404949143
[h-rpe]: https://help.hevyapp.com/hc/en-us/articles/35687721776663
[h-types]: https://help.hevyapp.com/hc/en-us/articles/34896293707927
[h-units]: https://help.hevyapp.com/hc/en-us/articles/34953292892823
[h-update]: https://help.hevyapp.com/hc/en-us/articles/38387296276375
[jefit]: https://www.jefit.com/support/faq
[s-rest]: https://help.strongapp.io/article/231-rest-timer
[s-update]: https://help.strongapp.io/article/177-update-template
[trainerize]: https://ideas.abcfitness.com/forums/940789-client-gym-members-abc-trainerize/suggestions/11275323-allow-for-tracking-of-weights-reps-for-unilatera
[#507]: https://github.com/DuarteSantos8/openGym/issues/507
[#560]: https://github.com/DuarteSantos8/openGym/issues/560
[#657]: https://github.com/DuarteSantos8/openGym/issues/657
[#725]: https://github.com/DuarteSantos8/openGym/issues/725
[#765]: https://github.com/DuarteSantos8/openGym/issues/765
[#811]: https://github.com/DuarteSantos8/openGym/issues/811
[#985]: https://github.com/DuarteSantos8/openGym/issues/985
[#988]: https://github.com/DuarteSantos8/openGym/issues/988
[#1020]: https://github.com/DuarteSantos8/openGym/issues/1020
[#1021]: https://github.com/DuarteSantos8/openGym/issues/1021
[#1078]: https://github.com/DuarteSantos8/openGym/issues/1078
[#1093]: https://github.com/DuarteSantos8/openGym/issues/1093
[#1140]: https://github.com/DuarteSantos8/openGym/issues/1140
[#1166]: https://github.com/DuarteSantos8/openGym/issues/1166
[#1194]: https://github.com/DuarteSantos8/openGym/issues/1194
[#1252]: https://github.com/DuarteSantos8/openGym/issues/1252
[#1345]: https://github.com/DuarteSantos8/openGym/issues/1345
[#1374]: https://github.com/DuarteSantos8/openGym/issues/1374
[#1386]: https://github.com/DuarteSantos8/openGym/issues/1386
[#1449]: https://github.com/DuarteSantos8/openGym/issues/1449
[#1455]: https://github.com/DuarteSantos8/openGym/issues/1455
[#1538]: https://github.com/DuarteSantos8/openGym/issues/1538
[#1564]: https://github.com/DuarteSantos8/openGym/issues/1564
[#1623]: https://github.com/DuarteSantos8/openGym/issues/1623
[#1629]: https://github.com/DuarteSantos8/openGym/issues/1629
[#1648]: https://github.com/DuarteSantos8/openGym/issues/1648
[#1656]: https://github.com/DuarteSantos8/openGym/issues/1656
[#1705]: https://github.com/DuarteSantos8/openGym/issues/1705
[#1785]: https://github.com/DuarteSantos8/openGym/issues/1785
[#1847]: https://github.com/DuarteSantos8/openGym/issues/1847
[#1854]: https://github.com/DuarteSantos8/openGym/issues/1854
[#1855]: https://github.com/DuarteSantos8/openGym/issues/1855
[#1859]: https://github.com/DuarteSantos8/openGym/issues/1859
[#1922]: https://github.com/DuarteSantos8/openGym/issues/1922
[#1979]: https://github.com/DuarteSantos8/openGym/issues/1979
[#1994]: https://github.com/DuarteSantos8/openGym/issues/1994
[#2013]: https://github.com/DuarteSantos8/openGym/issues/2013
[#2014]: https://github.com/DuarteSantos8/openGym/issues/2014
[#2063]: https://github.com/DuarteSantos8/openGym/issues/2063
[#2070]: https://github.com/DuarteSantos8/openGym/issues/2070
[#2093]: https://github.com/DuarteSantos8/openGym/issues/2093
[#2094]: https://github.com/DuarteSantos8/openGym/issues/2094
[#2129]: https://github.com/DuarteSantos8/openGym/issues/2129
[#2139]: https://github.com/DuarteSantos8/openGym/issues/2139
[#2156]: https://github.com/DuarteSantos8/openGym/issues/2156
[#2160]: https://github.com/DuarteSantos8/openGym/issues/2160
[#2207]: https://github.com/DuarteSantos8/openGym/issues/2207
[#2324]: https://github.com/DuarteSantos8/openGym/issues/2324
[#2325]: https://github.com/DuarteSantos8/openGym/issues/2325
[#2332]: https://github.com/DuarteSantos8/openGym/issues/2332
[#2400]: https://github.com/DuarteSantos8/openGym/issues/2400
[#2446]: https://github.com/DuarteSantos8/openGym/issues/2446
