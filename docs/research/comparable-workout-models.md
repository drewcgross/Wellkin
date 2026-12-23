# How comparable apps model reusable workouts

Research for issue #291 (map #230, Training module v1.0). Feeds #290 (Routine composition model) and #293 (Routine target semantics). Facts and comparison only; no Wellkin design decisions. Sources read on 2026-12-23.

Confidence key: **[P]** primary source read directly (official help article, API schema, file-format docs). **[S]** official page blocked to automated reading; taken from search-engine excerpts of the official page. **[F]** user forum report, not official. **[?]** not confirmed.

## 1. Sources

| Source | Link |
|---|---|
| Hevy public API OpenAPI spec (Routine, Workout, Set schemas) | https://developers.hevy.com/openapi.json |
| Hevy help centre (routines, warm-up sets, rest timer, update routine) | https://help.hevyapp.com/hc/en-us/articles/38387296276375-Update-Routine-vs-Keep-Original-Routine , https://help.hevyapp.com/hc/en-us/articles/34953606698903 |
| Strong help centre | https://help.strongapp.io/article/105-about-templates , /177-update-template , /231-rest-timer , /98-supersets-and-circuits , /166-set-tags , /106-edit-template |
| TrainingPeaks Structured Workout Builder (help) | https://help.trainingpeaks.com/hc/en-us/articles/235164967 |
| TrainingPeaks Strength Workout Builder (help) | https://help.trainingpeaks.com/hc/en-us/articles/21397126893581 |
| TrainingPeaks Edit/Update/Copy a Training Plan (help) | https://help.trainingpeaks.com/hc/en-us/articles/204715504 |
| TrainingPeaks Partners API, Workout Structure Object | https://github.com/TrainingPeaks/PartnersAPI/wiki/Workout-Structure-Object |
| Garmin FIT SDK, Workout file type | https://developer.garmin.com/fit/articles/file-types/workout.html |
| FIT profile type table (community mirror of Profile.xlsx enums) | https://docs.rs/crate/fit_file/0.2.1/source/tests/Types-Table.csv |
| Garmin watch manuals, strength activity | https://www8.garmin.com/manuals/webhelp/forerunner945/EN-US/GUID-CF2D7922-A1AC-4510-9480-E7CE8119EAF2.html |
| Intervals.icu workout builder syntax guide (official forum, by the developer) | https://forum.intervals.icu/t/workout-builder-syntax-quick-guide/123701 |
| Intervals.icu "how to duplicate a workout" (developer reply) | https://forum.intervals.icu/t/how-to-duplicate-a-workout/37903 |

TrainingPeaks help pages were read through the Zendesk article API (same text as the web page). No sixth app was added: the five already span the two families (strength loggers vs endurance step builders), and TrainingPeaks' strength builder covers the "coach prescription" angle that JEFIT or Fitbod would add.

## 2. Hevy

**Shape** [P, API]: `Routine { title, folder_id, notes, exercises[] }`. Each routine exercise: `exercise_template_id`, `superset_id` (nullable integer), `rest_seconds` (nullable), `pinned_notes[]` (ordered notes for this exercise in this routine; replaces a deprecated single `notes`), `sets[]`. There is no rest, warm-up or instruction item in the sequence; the sequence is only exercises.

**Sets** [P]: each set has `type` ∈ {`warmup`, `normal`, `failure`, `dropset`}, plus nullable `weight_kg`, `reps`, `rep_range {start, end}`, `distance_meters`, `duration_seconds`, `custom_metric` (steps/floors). Every set is its own row, so per-set variation (pyramids, warm-up ramps) is native. Units are stored metric; display units are a user preference [?].

**Targets**: fixed reps, rep range, or time in routine creation [S]. "To failure" is a set *type*, not a rep target [P]. RPE exists on logged workout sets; on routine sets it is not in the request schema [P]. Absent values are `null`, i.e. open.

**Supersets/circuits**: an integer `superset_id` shared by adjacent exercises [P]; a circuit is documented as a separate help topic but the API exposes only `superset_id` [S][?]. No round count: the number of rounds is implied by each member's own set count.

**Rest** [P/S]: one `rest_seconds` per exercise, started when a set is completed; a global default exists; the timer does not start if the next set is a drop set [S]. No per-set rest; no warm-up-specific rest [?].

**Warm-up**: warm-up *sets* only, marked per set ("W") [S]; an optional warm-up calculator generates them from percentages of the working weight [S]. No generic warm-up/cooldown step.

**Copy/edit semantics**: a logged `Workout` stores its own exercises and sets and a nullable `routine_id` back-pointer [P], so history is a copy and is not changed by routine edits [?, implied by schema]. When a routine-based workout added/removed/reordered exercises or sets, finishing it prompts **Update Routine** vs **Keep Original Routine** [S]. A "routine settings" option can also write logged values back; it does not update rep-range exercises [S]. Previous-workout values are shown alongside the prescription [S].

## 3. Strong

**Shape** [P]: a template is "a starting point for a workout", built from exercises and sets exactly like a workout; it has no date or completion time. Templates can be organised in folders, archived, shared, and created from a past workout. Notes exist at workout and exercise level (article 134) [?: not read].

**Sets** [P]: per-set rows with tags **Warm-up**, **Drop Set**, **Failure**. Warm-up sets are excluded from charts and metrics. "Failure" records that an extra rep was attempted and failed (5 reps + Failure = 6th rep failed), so it is a recorded outcome, not a prescribed target. Whether tags are kept in templates is not stated [?].

**Targets** [?]: help pages do not say whether templates store weights/reps as targets or as last values, or support rep ranges. The update prompt's "values" option implies templates carry weight/reps values.

**Supersets/circuits** [P]: a group of exercises performed alternately (A1, B1, A2, B2…); 3+ exercises is called a circuit. No round count stated.

**Rest** [P]: per-exercise rest timer (default 2:00), with **separate durations for warm-up sets and working sets**. Rest timer is unavailable while editing a template; whether it is saved in the template is not stated [?].

**Copy/edit semantics** [P]: on finishing a changed template-based workout: **Update Template** (replace whole template; flagged destructive if exercises were removed), **Update Values Only** (weights/reps), **Update Template and Values**, or **Keep Original Template**; the prompt can be disabled. Effect on past workouts is not stated [?]; past workouts are separately editable (article 249).

## 4. TrainingPeaks

**Endurance structure** [P, API + help]: `Structure[]` of `Step` and `Repetition` items; a Repetition has child Steps and a `Length` in unit `Repetition` (e.g. 3). Every step has a required `Length` in `Second` or `Meter`, optional `OpenDuration: true` (device lap button), `IntensityClass` ∈ {`WarmUp`, `Active`, `Rest`, `CoolDown`}, optional name/notes. Builder blocks: Warm up, Active, Recovery, Cool down, Two/Three Step Repeats, Ramp Up/Down. Help advises one warm-up first and one cool-down last for device compatibility. Nesting rules are not documented [?].

**Endurance targets** [P]: workout-wide metric: %FTP, %max HR, %threshold HR, %threshold pace, or RPE 0–10. Each step is a single **Target** or a **Range** (`MinValue`/`MaxValue`, `Value` = midpoint), toggleable per step; zone dropdown fills ranges; optional cadence target/range. Targets are relative to athlete thresholds and are recalculated when placed on an athlete's calendar [S]. Planned duration/distance/TSS are computed from the structure and override manual values [P].

**Rest**: its own step (`Rest`/Recovery block) [P].

**Strength builder** [P]: blocks are **Single Exercise**, **Superset**, **Circuit**, **Warm Up**, **Cool Down**. Exercises carry adjustable parameters (reps, weight, RPE, RIR and others from a dropdown) and coach notes; workout-level instructions. Behavioural difference: athletes **may edit a superset** during the workout but **cannot edit a circuit**, which must be completed as a whole. Blocks can be combined, unlinked and converted (superset ↔ circuit). "Apply Last Prescribed / Apply Last Completed" autofills parameters from history. Per-set variation and rest placement in the strength builder are not described [?].

**Copy/edit semantics**: workouts are built on a calendar day or in a Workout Library; dragging a library workout onto the calendar places it [P]. Changing intensity type "will update the current workout", so help advises copying first [P]. Editing an existing **training plan** "automatically applies those changes to all athletes who have already purchased or applied it"; help advises copying the plan before major changes [P]. Whether editing a *library* workout changes calendar instances is not stated [?].

## 5. Garmin Connect workouts (FIT workout file)

**Shape** [P, FIT]: `workout { wkt_name, sport, num_valid_steps }` + flat ordered `workout_step[]`. Each step: `message_index`, `wkt_step_name`, `notes`, `duration_type`/`duration_value`, `target_type`/`target_value`, `custom_target_value_low/high`, `intensity` ∈ {Active, Rest, Warmup, Cooldown, Recovery, Interval, Other}, `equipment`. Intensity does not change targets; it labels time.

**Repeats** [P]: a repeat is a *step placed after the block*, `duration_type = repeat_until_steps_cmplt`, `duration_value` = index to jump back to, `target_value` = count. Also repeat-until time/distance/calories/HR/power. Nesting rules are not documented on the page [?].

**Durations** [P]: time, distance, calories, HR/power thresholds, `open` (lap button), and for strength `reps` (29) and `repetition_time` (28) [P, profile enum].

**Targets** [P]: speed, heart rate, cadence, power, grade, resistance, open. Zone number, or 0 = custom range via low/high. HR 0–100 = %max, power 0–1000 = %FTP, larger values absolute. **Targets are ranges or zones, never a single value**; strength steps carry `exercise_category`, `exercise_name`, `exercise_weight` (kg ×100) — a single weight, no rep range or failure concept [P, profile; field list via community mirror].

**Strength in practice**: a "set" is a step of one exercise ended with Lap; the watch then shows a rest timer [P, manual]. Supersets/circuits are expressed only as a repeat block containing several exercise steps (and rest steps) [?: Connect UI not read].

**Copy/edit semantics** [F]: users report that editing or removing a scheduled workout affects *every* calendar instance, i.e. calendar entries reference the library workout. No official statement found.

## 6. Intervals.icu

**Shape** [P]: workouts are written as text, one step per line: optional cue text, then duration or distance, then target, then optional cadence. Step type comes from `intensity=` (active, interval, recovery, rest, warmup, cooldown) or is inferred. Repeats: a header line like `Main Set 5x` or `5x`, blank lines around the block; **nested repeats not supported**. Ramps (`ramp 50-75%`), `freeride` (ERG off). Markdown allowed as free notes.

**Targets** [P]: %FTP, watts, power zones, %MMP over a duration, custom zones; %max HR, %LTHR, HR zones; %threshold pace, pace zones, absolute pace. Hyphenated **ranges** for most kinds (`Z2-Z3 HR`, `95-105%`). Durations `1h2m30s`; distance `mtr`, `km`, `mi` (`m` = minutes). Timed text prompts inside a step (`seconds^prompt … <!>`). `press lap` makes a Garmin step open-ended while keeping a planned duration for load.

**Rest**: no rest token; a low-intensity or `intensity=rest/recovery` step [P].

**Strength**: no syntax for exercises, reps, sets or weight [P].

**Copy/edit semantics**: dragging from the library copies onto the calendar ("Copy when dragging" option; Alt-drag copies) [P, developer reply]. Whether library edits propagate is not stated [?].

## 7. Comparison

| | Hevy | Strong | TrainingPeaks | Garmin (FIT) | Intervals.icu |
|---|---|---|---|---|---|
| Sequence items | exercises only | exercises only | steps + repeat groups; strength: single / superset / circuit / warm-up / cool-down blocks | flat steps + repeat-marker steps | text steps + repeat headers |
| Grouping | `superset_id` on exercises; no round count | grouped exercises, alternate sets | Repetition with count; strength superset vs circuit differ in editability | repeat step with count | `Nx` block, no nesting |
| Per-set rows | yes | yes | strength: [?] | each set = step | n/a |
| Warm-up | set type `warmup` | Warm-up tag (excluded from metrics) | WarmUp step / Warm Up block | `intensity=Warmup` | `intensity=warmup` |
| Target kinds | fixed, rep range, time; failure = set type | values [?]; Failure = outcome tag | single or range per step; % thresholds, RPE; strength reps/weight/RPE/RIR | zone or low/high range; open | fixed, range, zone, ramp; open via `press lap` |
| Rest | per exercise | per exercise, warm-up vs working | own step | own step (`Rest`) | own step |
| Notes | routine + pinned per-exercise | workout + exercise | per step/block, coach notes, instructions | per step | cue text, timed prompts |
| Template edit → history | history is copy; end-of-workout Update/Keep prompt | Update template / values / both / keep | plan edits propagate to applied athletes | calendar references workout [F] | library copied to calendar |

## 8. Implications for Wellkin (observations, not decisions)

- **Two families, one gap.** Strength loggers (Hevy, Strong) model *exercise → sets* with rest as an exercise attribute and no standalone rest, warm-up or instruction items. Endurance builders (TrainingPeaks, Garmin, Intervals.icu) model *steps* where rest, warm-up and cooldown are steps tagged by an intensity class. R-2's mix (exercise occurrences plus generic warm-up/cooldown, Rest and instruction steps) sits between them; TrainingPeaks' strength builder (with Warm Up/Cool Down blocks) is the closest precedent.
- **Warm-up has two meanings everywhere.** A set-level flag (Hevy/Strong) and a step-level role (endurance). That matches R-2/R-3's split between generic warm-up steps and warm-up sets; Strong excludes warm-up sets from metrics, which is a downstream reason to keep the flag explicit.
- **"Failure" is ambiguous in the market.** Hevy treats it as a set type usable in routines; Strong treats it as a recorded outcome. R-4's "To failure" as a rep-target alternative is a third reading; #293 may want to state which one Wellkin means.
- **Ranges are normal; open is usually just null.** Every app supports ranges (Hevy rep range; endurance tools for every intensity). Garmin cannot express a single value, only zones or ranges. "Open" is a null field in strength apps and an explicit `open` type in FIT.
- **Rest placement option set.** Per-exercise rest (Hevy), per-exercise split by warm-up/working (Strong), or rest as a step (endurance). R-5 asks for both between-set recovery and independent Rest steps, so Wellkin would combine the two families; no surveyed app documents "not after the last repetition" semantics.
- **Round count vs set count.** Hevy and Strong have no round count for supersets (rounds = members' set counts); endurance tools have an explicit repeat count. R-3's "positive repeat count" follows the endurance model; TrainingPeaks shows superset vs circuit can carry a behavioural difference (editability during a workout), which is the kind of evidence R-3 asks for before differentiating labels.
- **Copy vs reference.** Strength apps copy the template into the workout and offer an explicit write-back prompt; Intervals.icu copies onto the calendar; Garmin (per users) and TrainingPeaks plans propagate edits. R-1/R-6/R-9 (copies independent, no silent change, no automatic write-back) align with the copy model; an opt-in "update routine from this workout" action is a common affordance that R-6 leaves to Workout Logging.
