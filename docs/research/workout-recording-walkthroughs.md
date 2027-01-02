# Workout recording: walkthroughs, problems and fields

Second half of the research for #361. The findings are in [workout-recording-systems.md](workout-recording-systems.md), which also explains the marks: **[D]** documented, **[C]** read in openGym's source, **[U]** reported by users, *(excerpt)* seen only in a search result.

No app was used. Where a system isn't named for a scenario, its sources don't say.

## The basic loop

| System | Confirm a set | What follows |
|---|---|---|
| Garmin watch | START begins the set; the lap button ends it | The watch counts and shows the reps, then a rest timer after several seconds. Reps and load are edited during the rest. The lap button starts the next set [D: [manual][g-strength]] |
| openGym | Tap the set's check, or Done on a watch | Rest counts down with −15 s, Skip and +15 s, and "Up next" shows the next set's numbers [D: [GARMIN.md][c-garmin]] |
| Hevy | Tap the set's check, in the app or on the lock screen | A sound, then the exercise's rest counts down with ±15 s [D: [rest][h-rest], [live activity][h-live]] |
| Jefit | Log the set | Rest counts down by itself, and the app moves on through a superset [D: [FAQ][jefit]] |
| TrainingPeaks | Check off each set, or type the values | Rest is only a coach's note [D: [use][tp-use], [build][tp-build]] |

Garmin's order differs in kind: it times the set itself, and the user corrects values **during the rest**. The others record only the moment of confirmation, so they don't know how long a set took.

## Scenarios

**V01 Strength.** All five support it, as above. Warm-up sets exist in openGym, Hevy and Jefit. Hevy shows last time in a column of its own, beside the routine's values [D: [Hevy][h-previous]]. In Hevy, "failure" means the final rep failed [D: [Hevy][h-types]]; Wellkin's "to failure" is a target. The same word, two meanings.

**V02 Superset.** Hevy scrolls to the next member on each check, and back to the first after the last; each member may have its own rest [D: [Hevy][h-superset]]. Jefit moves on too [D: [FAQ][jefit]]. openGym starts the round's rest after the last member; optional rest between members was a request [U: [#1656]]. Targets that vary by round weren't found documented outside openGym's per-set plans.

**V03 HIIT.** Hevy has no interval mode: it suggests a superset with a rest after the last exercise [D: [Hevy][h-circuit]]. Jefit has a separate HIIT countdown [D: [FAQ][jefit]]. openGym plays a circuit by itself, with a get-ready count [C: [circuit.js][c-circuit]]. Nothing found says a manual skip is recorded as such.

**V04 Run and walk.** openGym's interval mode covers a run/walk ladder that gets harder over several workouts [C: [circuit.js][c-circuit]]. TrainingPeaks sends steps to a device. A step may end on the lap button; its planned length stays as an estimate [D: [TrainingPeaks][tp-open]]. That is the baseline's "manual boundary", chosen **per step**.

**V05 Distance.** Garmin measures it. Hevy and openGym take typed distance and time. None read completes a typed distance by itself.

**V06 Mobility.** openGym starts a hold after a count, signals the switch of sides and times the second side [D: [changelog][c-log]]. Hevy's timer on an exercise is only a stopwatch. A countdown is a separate tool, and its result is typed in by hand [D: [Hevy][h-inline]].

**V07 Mixed conditioning.** Fields follow the exercise in Hevy, Jefit and openGym. A result for the whole block exists only in openGym [C: [circuit.js][c-circuit]].

**V08 Prepare and modify.** A Garmin watch lists the steps before the start and can show an exercise's animation [D: [manual][g-strength]]. openGym swaps an exercise in place, and can hold planned backups [U: [#978]]. Jefit suggests alternatives in its paid version [D: [FAQ][jefit]]. Equipment warnings weren't found elsewhere.

**V09 No routine.** All support it: Garmin "Free", Hevy "Start Empty Workout" [D: [manual][g-strength], [Hevy][h-copy]].

**V10 Deviate.** openGym replaces an exercise in place if nothing is logged. Otherwise it asks, keeps the logged sets under the old exercise and adds the new one beside it. In a superset it also asks whether the new one joins [C: [swap][c-swap]]. The baseline says the replacement takes the original's position, and doesn't say what happens when some sets are done.

**V11 Retrospective.** Three shapes:

- openGym opens the ordinary workout screen with a date, a start and a length, using history as of that date [C: [backfill.js][c-backfill]]. It can also read typed notes, such as "Squat 100kg 5x5" [D: [changelog][c-log]].
- Strong has the user start a past workout, turn off automatic timing and set the times [D: [Strong][s-date]].
- Hevy's API requires a start and an end time [D: [API][h-api]]. openGym fills in 18:00 and 60 minutes when none is given [C: [backfill.js][c-backfill]]. Both conflict with WT-1's "unknown time or duration", which Wellkin should keep.

**V12 Pause.** Garmin: STOP, then resume, or Resume Later [D: [manual][g-stop]]. Hevy: tap the duration, then Pause Workout Timer; phone only [D: [Hevy][h-duration]]. openGym: stops the clock, the rest, a hold and its count-in [C: [workout-pause.js][c-pause]]. Jefit: can't [D: [FAQ][jefit]].

**V13 Partial finish.** openGym saves the confirmed sets and may offer the rest next time [C: [leftovers.js][c-left]]. None was found to keep "skipped" apart from "not recorded".

**V14 Several unfinished.** openGym holds one live workout [C]. Garmin's Resume Later keeps a stopped one.

**V15 Change detail.** Hevy has separate settings for RPE and the stopwatch [D: [Hevy][h-settings]]. No named levels were found.

**V16 Locked screen.** Hevy and Jefit show the countdown on the lock screen [D: [Hevy][h-live], [FAQ][jefit]]. A web app can't. openGym's locked iPhone stayed silent [U: [#1832]].

**V17 Correct.** Hevy, Jefit and openGym edit sets during and after the workout. On a watch, openGym keeps the rest running while a set is corrected [D: [GARMIN.md][c-garmin]].

**V18 Changed definition.** Nothing found in any system about what a past record meant at the time.

**V19 Connection lost.** openGym works offline and syncs [D: [README][c-readme]]. Jefit uploads later [D: [FAQ][jefit]]. Both are native apps with their own storage.

**V20 Controls and authorization.** Not comparable from outside. One useful detail: openGym's watch ignores its rest controls for a second after Done, because the thumb is still there [D: [GARMIN.md][c-garmin]].

## Patterns that work

- One tap confirms values already filled in. Typing is the exception.
- The rest screen shows the **next set's** load and reps, so the user can prepare.
- Values are corrected during the rest, when hands are free.
- −15 s, Skip and +15 s are the usual rest controls.
- Last time stands beside the input, apart from the target.
- The app questions a doubtful finish or value, and doesn't block it.

## Smaller missed cases

- Sport beside training. openGym keeps a match or a run as its own short record, with sport, minutes and optional distance, apart from workouts [C: [activities.js][c-activities]]. Users then expected it to count on the home screen and in statistics [U: [#1013], [#1942]]. This supports WT-1's single model with summary-only records.
- Warm-up sets only, or warm-ups inside a superset [U: [#1343], [#2051]]. A series has no warm-up sets today.
- Body weight on the day, which Hevy uses for the volume of bodyweight exercises [D: [Hevy][h-volume]].
- Moving to the next exercise by itself [U: [#1360]], a wish some lists of exercises create and WT-4 already meets.
- A screen kept awake for 50 minutes after the last set [U: [#1456]]. Keep-awake needs an end.

## What goes wrong

Patterns across fixed bugs and complaints in openGym, all [U]:

1. **Duration is wrong** after a forgotten finish, a long break or a pause: [#1021], [#1449], [#1785].
2. **Timers outlive their cause**, such as an undone set, a removed exercise or a finished workout: [#2325], [#2446], [#1280].
3. **Two devices disagree**: [#882], [#1007], [#1409]. Browser tabs and phones can meet the same problem.
4. **A helpful carry-over overwrites a plan**: [#1629], [#2156].
5. **Sound fails when the phone is locked**: [#1832].

Garmin users report the screen jumping at rest steps ([forum][g-jump]), rests using up the limit on steps ([forum][g-limit]), and timed rest only inside a structured workout ([forum][g-rest]) [U, *(excerpt)*].

**Baseline choices these support:** explicit zero (Hevy can't record 0 reps, so a failed first rep is lost [D: [Hevy][h-types]]); a replacement linked to its original (openGym keeps logged sets under the old exercise [C: [swap][c-swap]]); protection from duplicates across devices (a hold logged twice, deleted workouts returning [U: [#1409], [#1783]]).

### On the web

- Background timers are throttled [D: [MDN][mdn-vis]].
- Vibration has limited browser support [D: [MDN][mdn-vib]].
- Keep-awake can be refused, for example on low battery [D: [MDN][mdn-wake]]. In iPhone home-screen apps it works only from iOS 18.4 [D: [WebKit][webkit]].
- A lock-screen countdown needs a native app. WT-8d's caution is right.

## Recorded fields against Wellkin's eight

Wellkin's fields: repetitions, load, assistance, setting, hold, duration, distance, reps in reserve. Each holds one value per set.

| Activity | Wellkin covers | Others also record |
|---|---|---|
| Strength | Repetitions, load, assistance, setting, RIR | A value per side; set kinds (drop, failure, rest-pause); RPE with half steps; number of plates; tempo and partial range (requested) |
| Bodyweight | Repetitions, load, assistance, RIR | Body weight on the day |
| Holds, mobility | Hold, RIR | Each side's time; RPE for a hold |
| Run, walk, cycle | Distance, duration | Pace, speed, heart rate, elevation, cadence, power, calories: mostly measured by a device, which section 6 defers. Typed by hand: perceived effort, incline |
| Machines for cardio | Distance, duration, setting | Calories; steps and floors (Hevy's "custom metric" [D: [API][h-api]]); incline and level, which `setting` can hold only as text |
| Conditioning blocks | Each movement's fields | Rounds plus reps, time taken, intervals missed |
| Sport, general | Duration, distance | Session effort, and how it felt |
| Whole workout | (none; the eight are per exercise) | Effort, feel, body weight, place |

Three facts follow:

- Pace can be a target in Routines but is never recorded: it is derived. WT-5 agrees.
- Every intensity measure except RIR is missing, so WT-5's "where supported" currently supports nothing else.
- No field belongs to a block or a whole workout. Both need a home if findings 3 and 6 are accepted.

[c-activities]: https://github.com/DuarteSantos8/openGym/blob/1160bc003c7f568482331a089dcba18e6a472036/frontend/src/lib/activities.js
[c-backfill]: https://github.com/DuarteSantos8/openGym/blob/1160bc003c7f568482331a089dcba18e6a472036/frontend/src/lib/backfill.js
[c-circuit]: https://github.com/DuarteSantos8/openGym/blob/1160bc003c7f568482331a089dcba18e6a472036/frontend/src/lib/circuit.js
[c-garmin]: https://github.com/DuarteSantos8/openGym/blob/1160bc003c7f568482331a089dcba18e6a472036/docs/GARMIN.md
[c-left]: https://github.com/DuarteSantos8/openGym/blob/1160bc003c7f568482331a089dcba18e6a472036/frontend/src/lib/leftovers.js
[c-log]: https://github.com/DuarteSantos8/openGym/blob/1160bc003c7f568482331a089dcba18e6a472036/CHANGELOG.md
[c-pause]: https://github.com/DuarteSantos8/openGym/blob/1160bc003c7f568482331a089dcba18e6a472036/frontend/src/lib/workout-pause.js
[c-readme]: https://github.com/DuarteSantos8/openGym/blob/1160bc003c7f568482331a089dcba18e6a472036/README.md
[c-swap]: https://github.com/DuarteSantos8/openGym/blob/1160bc003c7f568482331a089dcba18e6a472036/frontend/src/lib/active-exercise-swap.js
[g-jump]: https://forums.garmin.com/outdoor-recreation/outdoor-recreation/f/fenix-7-series/417120/strength-training-auto-screen-change-during-rest-step----any-fix
[g-limit]: https://forums.garmin.com/apps-software/mobile-apps-web/f/garmin-connect-mobile-andriod/316707/how-to-setup-a-strength-training-workout-with-more-than-50-steps-adding-a-rest-between-sets-uses-50-of-the-steps-so-you-only-have-25-steps-including-warmup-and-cooldown
[g-rest]: https://forums.garmin.com/outdoor-recreation/outdoor-recreation/f/fenix-6-series/206467/interval-timer-for-strength-training
[g-stop]: https://www8.garmin.com/manuals/webhelp/GUID-EECCAC99-90D6-4AB1-9A3A-EC433D3365E2/EN-US/GUID-996CC115-E86F-4FA9-8C13-1405A9A7485F.html
[g-strength]: https://www8.garmin.com/manuals/webhelp/GUID-9D99A9D4-467A-4F1A-A0EA-023184FEA3DD/EN-US/GUID-CF2D7922-A1AC-4510-9480-E7CE8119EAF2.html
[h-api]: https://developers.hevy.com/openapi.json
[h-circuit]: https://help.hevyapp.com/hc/en-us/articles/36954623739415
[h-copy]: https://help.hevyapp.com/hc/en-us/articles/35361530647959
[h-duration]: https://help.hevyapp.com/hc/en-us/articles/34513981310615
[h-inline]: https://help.hevyapp.com/hc/en-us/articles/35379662997783
[h-live]: https://help.hevyapp.com/hc/en-us/articles/35649846517399
[h-previous]: https://help.hevyapp.com/hc/en-us/articles/34105442929943
[h-rest]: https://help.hevyapp.com/hc/en-us/articles/35385404949143
[h-settings]: https://help.hevyapp.com/hc/en-us/articles/33882110558743
[h-superset]: https://help.hevyapp.com/hc/en-us/articles/35650286563095
[h-types]: https://help.hevyapp.com/hc/en-us/articles/34896293707927
[h-volume]: https://help.hevyapp.com/hc/en-us/articles/44098622782487
[jefit]: https://www.jefit.com/support/faq
[mdn-vib]: https://developer.mozilla.org/en-US/docs/Web/API/Navigator/vibrate
[mdn-vis]: https://developer.mozilla.org/en-US/docs/Web/API/Page_Visibility_API
[mdn-wake]: https://developer.mozilla.org/en-US/docs/Web/API/WakeLock
[s-date]: https://help.strongapp.io/article/167-adjust-workout-date
[tp-build]: https://help.trainingpeaks.com/hc/en-us/articles/27889930846861
[tp-open]: https://help.trainingpeaks.com/hc/en-us/articles/115003385172
[tp-use]: https://help.trainingpeaks.com/hc/en-us/articles/23969404961421
[webkit]: https://bugs.webkit.org/show_bug.cgi?id=254545
[#882]: https://github.com/DuarteSantos8/openGym/issues/882
[#978]: https://github.com/DuarteSantos8/openGym/issues/978
[#1007]: https://github.com/DuarteSantos8/openGym/issues/1007
[#1013]: https://github.com/DuarteSantos8/openGym/issues/1013
[#1021]: https://github.com/DuarteSantos8/openGym/issues/1021
[#1280]: https://github.com/DuarteSantos8/openGym/issues/1280
[#1343]: https://github.com/DuarteSantos8/openGym/issues/1343
[#1360]: https://github.com/DuarteSantos8/openGym/issues/1360
[#1409]: https://github.com/DuarteSantos8/openGym/issues/1409
[#1449]: https://github.com/DuarteSantos8/openGym/issues/1449
[#1456]: https://github.com/DuarteSantos8/openGym/issues/1456
[#1629]: https://github.com/DuarteSantos8/openGym/issues/1629
[#1656]: https://github.com/DuarteSantos8/openGym/issues/1656
[#1783]: https://github.com/DuarteSantos8/openGym/issues/1783
[#1785]: https://github.com/DuarteSantos8/openGym/issues/1785
[#1832]: https://github.com/DuarteSantos8/openGym/issues/1832
[#1942]: https://github.com/DuarteSantos8/openGym/issues/1942
[#2051]: https://github.com/DuarteSantos8/openGym/issues/2051
[#2156]: https://github.com/DuarteSantos8/openGym/issues/2156
[#2325]: https://github.com/DuarteSantos8/openGym/issues/2325
[#2446]: https://github.com/DuarteSantos8/openGym/issues/2446
