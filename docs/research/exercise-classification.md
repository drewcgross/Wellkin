# Exercise classification and catalogue licensing research

Research for issue #232 (map #230, Training module v1.0). Facts and comparison only; no Wellkin design decisions. Sources were read on 2026-12-21. Vocabulary lists below are short factual enumerations of other tools' field values, quoted so they can be compared; no third-party exercise names, descriptions, instructions or artwork are reproduced.

Confidence key: **[P]** read from a primary source (source code, schema, official API docs or licence file). **[S]** primary page blocked to automated reading; taken from search-engine excerpts of the official page, so verify before relying on it. **[?]** inference or open question.

This is not legal advice. The licence notes describe what each licence text says, not whether a given Wellkin use is permitted.

## 1. Sources consulted

| Source | What it is | Link |
|---|---|---|
| OpenGym repo, `NOTICE.md`, `CLA.md`, `catalogue/README.md`, `scripts/catalogue/validate.mjs` | AGPL gym tracker; its catalogue schema is enforced by the validator | https://github.com/DuarteSantos8/openGym |
| OpenGym docs | Feature documentation | https://opengym.ch/docs |
| hasaneyldrm/exercises-dataset (`LICENSE`, `NOTICE.md`) | Upstream of OpenGym's original 1,322 text entries | https://github.com/hasaneyldrm/exercises-dataset |
| ExerciseDB / AscendAPI | Origin of that text ("ExerciseDB v1") | https://exercisedb.dev, https://github.com/ExerciseDB/exercisedb-api |
| wger (code, live API at wger.de/api/v2) | AGPL self-hosted tracker with a community exercise database | https://github.com/wger-project/wger |
| free-exercise-db (`schema.json`, README, issues #2, #13) | Unlicense JSON dataset | https://github.com/yuhonas/free-exercise-db |
| wrkout/exercises.json (README, issue #305) | Upstream of free-exercise-db | https://github.com/wrkout/exercises.json |
| exercemus/exercises | MIT-badged merge of wger + exercises.json | https://github.com/exercemus/exercises |
| everkinetic/data | CC-BY-SA-4.0 exercise data | https://github.com/everkinetic/data |
| Hevy public API OpenAPI (mirrored at apis.io, refined from Hevy's own spec) | Exercise templates and workout sets | https://artifacts.apis.io/hevy/openapi/hevy-exercisetemplates-api-openapi.yml, https://artifacts.apis.io/hevy/openapi/hevy-workouts-api-openapi.yml |
| Hevy help centre and use-case page (EL-8) | Exercise types, bodyweight handling | https://www.hevyapp.com/use-cases/workout-logger/ (blocked, see [S]) |
| TrainingPeaks help centre (Zendesk API) | Structured Workout Builder (EL-8), Strength Builder, swim FAQ | https://help.trainingpeaks.com/hc/en-us/articles/235164967-Structured-Workout-Builder |
| TrainingPeaks Partners API wiki | Workout, Workout Structure and Strength Workout objects | https://github.com/TrainingPeaks/PartnersAPI/wiki |
| Garmin FIT SDK `profile.js` | Sport, sub-sport, exercise category, set message | https://github.com/garmin/fit-javascript-sdk |
| Strava API `SportType` | Activity types | https://developers.strava.com/swagger/sport_type.json |
| Apple HealthKit `HKWorkoutActivityType` | Activity types, grouped | https://developer.apple.com/documentation/healthkit/hkworkoutactivitytype |
| Android Health Connect `ExerciseSegment` | Within-session exercise segments | https://developer.android.com/reference/kotlin/androidx/health/connect/client/records/ExerciseSegment |
| 2024 Adult Compendium of Physical Activities | Research taxonomy of activities with MET values | https://pacompendium.com/adult-compendium/, doi:10.1016/j.jshs.2023.10.010 |

## 2. Activity categories

Two different things are called "category" across sources: a **training modality** label on a single exercise (strength, stretching, plyometrics) and a **sport or activity type** on a whole session (run, swim, tennis). Exercise-catalogue tools use the first; device and health platforms use the second; TrainingPeaks and Garmin use both.

| Source | Level | Values |
|---|---|---|
| OpenGym `category` [P] | Exercise | strength, stretching, mobility, plyometrics, cardio, olympic, calisthenics, pilates, yoga, combat, isometric, rehab (12). Separately, `bodyPart` (11 regions incl. "cardio", "full body") is the main browse axis. |
| free-exercise-db `category` [P] | Exercise | powerlifting, strength, stretching, cardio, olympic weightlifting, strongman, plyometrics (7) |
| wger `exercisecategory` [P] | Exercise | Abs, Arms, Back, Calves, Cardio, Chest, Legs, Shoulders (8). These are body regions, not modalities. |
| Hevy [P] | Exercise | No modality category; the primary muscle group list includes `cardio`, `full_body`, `other`, so muscle group doubles as category. |
| TrainingPeaks `WorkoutType` [P] | Session | swim, bike, run, walk, mtb, xc-ski, rowing, brick, x-train, race, day off, strength, custom, other. A newer "Sport Subtypes" dropdown refines these; the subtype list is not published in the help article. |
| Garmin FIT `sport` / `subSport` [P] | Session | ~80 sports including running, cycling, swimming, training, walking, hiking, boxing, mixedMartialArts, racket, teamSport, mobility, dance; sub-sports such as treadmill, trail, street. |
| Strava `SportType` [P] | Session | 57 values, e.g. Run, TrailRun, Walk, Hike, Ride, GravelRide, Swim, WeightTraining, Workout, Yoga, Pilates, Crossfit, HIIT, Soccer, Tennis, Padel, Pickleball, PhysicalTherapy. No martial-arts type. |
| Apple HealthKit [P] | Session | Grouped: individual sports, team sports, exercise and fitness (incl. traditional vs functional strength training, flexibility, core training), studio, racket sports, outdoor, snow and ice, water, **martial arts** (boxing, kickboxing, martialArts, taiChi, wrestling), multisport, other. |
| Health Connect `ExerciseSegment` [P] | Within session | 68 segment types mixing movements (squat, plank, punch, lunge), modalities (yoga, pilates, stretching, HIIT) and cardio modes (running, treadmill, swimming by stroke and by pool/open water), plus rest and pause. A compatibility function restricts which segments fit which session type. |
| 2024 Adult Compendium [P] | Activity | 22 major headings (e.g. bicycling, conditioning exercises, dancing, running, sports, walking, water activities, winter activities) covering 1,114 activities with MET values. |

Observations:
- Catalogue datasets mix body region, modality and muscle into "category" (wger categories are body regions; OpenGym has both `bodyPart` and `category`; Hevy uses muscle group). [P]
- Martial arts are represented only as session/activity types (Apple, Garmin `boxing` and `mixedMartialArts`) or a single segment (`PUNCH`); OpenGym's `combat` category has 36 entries. No source found records technique-level martial-arts performance (rounds, strikes, belts). [P/?]
- Recreational sport is session-level everywhere (Strava, Apple, Garmin, Compendium). No catalogue tool models a "game of tennis" as an exercise with set-level fields. [P]

## 3. Families and variations

| Source | Mechanism | Notes |
|---|---|---|
| wger [P] | `variation_group` (UUID) on each exercise | 988 exercises; 614 belong to one of 76 variation groups (live API count). One group per exercise. |
| exercemus [P] | `variation_on: list` | Multi-parent: a variation can belong to two parents (e.g. both a grip variant and an incline variant). Also `aliases`. |
| Garmin FIT [P] | `exercise_category` + `category_subtype` | 50-odd categories act as families (benchPress, squat, plank, pullUp, row, lunge, carry, sled, run, bike, pose, move...); each has its own enum of named sub-exercises. Fixed by Garmin, not user-extensible. |
| Health Connect [P] | Flat list | Some segments encode side/arm (`DUMBBELL_CURL_LEFT_ARM`), no grouping. |
| OpenGym [P] | None for movement families | `femaleVariant`/`variantOf` link the same exercise drawn on another figure only. Equipment is in the name ("equipment first"); `machineKind` groups machines (e.g. lever and 45° sled leg press are both `leg-press`). |
| Hevy [P/S] | None exposed | Title convention puts equipment in parentheses (API example "Bench Press (Barbell)"). |
| free-exercise-db [P] | None | Has `force` (push/pull/static), `mechanic` (compound/isolation), `level` (beginner/intermediate/expert) instead. |

Movement characteristics found: unilateral/per side (OpenGym `side`, TrainingPeaks `RepsPerSide`, `WeightPerSide*`, Health Connect left/right arm segments), hold-only (OpenGym `hold`), force direction and mechanic (free-exercise-db), tempo (exercemus `tempo` string; TrainingPeaks tells coaches to put tempo in notes). [P]

## 4. Muscle groups and granularity

| Source | Count | Granularity and quirks |
|---|---|---|
| free-exercise-db [P] | 17 | Common groups: abdominals, abductors, adductors, biceps, calves, chest, forearms, glutes, hamstrings, lats, lower back, middle back, neck, quadriceps, shoulders, traps, triceps. Same list for primary and secondary. |
| Hevy [P] | 20 | Same level as above plus `upper_back`, and non-muscle values `cardio`, `full_body`, `other`. One primary, many secondary. |
| wger [P] | 15 | Anatomical name with optional common name and front/back flag (e.g. pectoralis major / chest, front). Some have no common name (brachialis, serratus anterior, soleus, trapezius, obliquus externus). Primary and secondary lists. |
| OpenGym [P] | 25 targets / 46 secondary / 22 body-map muscles / 11 body parts | Four different vocabularies. One `target`, list of `secondaryMuscles`. Deltoid split into front/side/rear since v1.4.5, with plain "delts" kept for undecided entries. Secondary vocabulary mixes muscles, regions and joints (core, ankles, wrists, grip muscles). Optional `muscleMap` with weights 0-1; docs say secondary credit defaults to 0.4. |
| TrainingPeaks [P] | Unpublished | Custom strength exercises require "Muscle Group"; the list is not documented in the help articles read. |
| Garmin FIT, Health Connect, Strava, Apple [P] | None | No muscle classification at all. |

Observations: the common-group level (roughly 15-20 groups) is the norm. Finer splits appear only where a body map needs them (OpenGym deltoid heads). Every source that offers muscles distinguishes primary from secondary; only OpenGym adds weights. [P]

## 5. Equipment and alternatives

| Source | Cardinality | Values / notes |
|---|---|---|
| Hevy [P] | One per exercise | none, barbell, dumbbell, kettlebell, machine, plate, resistance_band, suspension, other |
| free-exercise-db [P] | One | 12 incl. "body only", bands, machine, cable, foam roll, "other" |
| wger [P] | List | 12 incl. bench, incline bench, pull-up bar, gym mat, Swiss ball, "none (bodyweight exercise)". Whether a list means "all needed" or "any of" is not documented. [?] |
| exercemus [P] | List | Semantics not documented. [?] |
| OpenGym [P] | One `equipment` (35 values) + `needs` (bench, pull-up bar) + `machineKind` (28 kinds) | `needs` is additive ("also needs"). `machineKind` lets an equipment profile say "leg press yes, leg extension no"; one kind covers mechanically different machines doing the same job. Users keep an owned-equipment profile that hides exercises they cannot do. Mixes functional and brand-like items (e.g. "olympic barbell" vs "barbell", "band" vs "resistance band"). |
| TrainingPeaks [P] | Pool length as "equipment" for swims | Swim workouts need a pool with a length set in account equipment. |

Observations: no source found models equipment **alternatives** explicitly (e.g. "bench or step"); OpenGym's `needs` and wger lists are the only multi-item models, and only OpenGym's is documented as "needed together". "No equipment" is an explicit value in Hevy (`none`), wger (`none (bodyweight exercise)`), free-exercise-db (`body only`), OpenGym (`body weight`); none distinguishes "none" from "unknown". [P]

## 6. Performance fields and units

### 6.1 How each tool shapes recordable values

| Source | Model | Fields and units |
|---|---|---|
| Hevy [P] | Fixed **exercise type** per exercise, chosen at creation and not editable afterwards [S] | Types: weight_reps, reps_only, bodyweight_reps, bodyweight_assisted_reps, duration, weight_duration, distance_duration, short_distance_weight. Set fields: `weight_kg`, `reps`, `distance_meters`, `duration_seconds`, `rpe` (6-10 in 0.5 steps from 7), `custom_metric` (only steps or floors on stair machines). Set type: normal, warmup, dropset, failure. Supersets by id. All stored in SI units. |
| TrainingPeaks strength [P] | Per-exercise **parameters** chosen from a list | WeightLb, WeightKg, WeightPerSideLb, WeightPerSideKg, WeightPercentage, Reps, RepsPerSide, Duration, DistanceMeters, DistanceKm, DistanceFt, DistanceYd, DistanceMiles, HeightIn/Ft/Cm/M, RPE, Cals, VelocityMetersPerSec, Watts; plus RIR in the builder. Each parameter carries both `PrescribedValue` and `ExecutedValue` (strings). Units are part of the parameter name, not a separate preference. Blocks: WarmUp, SingleExercise, Superset, Circuit, CoolDown. |
| TrainingPeaks endurance [P] | Structured steps | Step length in meter or second (integer), with "open duration"/lap-button steps. Intensity class WarmUp, Active, Rest, CoolDown. Targets: %FTP, %max HR, %threshold HR, %threshold speed (pace), RPE (integer 0-10, no threshold). Target or min/max range. Cadence target (rpm) for bike, MTB, run, walk. Planned distance/duration/TSS computed from steps. Workout-level actuals: distance (m), time, elevation gain/loss (m), power (W), HR (bpm), cadence (rpm/spm), speed (m/s), energy (kJ), calories, RPE 1-10, "feeling" 0-10. |
| TrainingPeaks swim [P] | Structured steps | Pool or lap swim only; open water not supported; drills not supported (rename steps instead); rest = duration block with zero pace marked Recover; pool length taken from equipment. |
| wger [P] | Every log has two generic slots | `repetitions` + `repetitions_unit` (Repetitions, Max Reps, Until Failure, Seconds, Minutes, Meters, Kilometers, Miles) and `weight` + `weight_unit` (kg, lb, Plates, Body Weight, km/h, mph); `rir`, `rest`, notes; each with a `_target` twin. Time, distance and speed are carried in the reps and weight slots. |
| OpenGym [P] | Flags on the exercise set the starting log mode | Default weight × reps; `hold` = timed (may carry weight); `track: distance` = metres per set with load (carries, sleds, sprints); `side` = per side (user logs total, app shows split); `assisted` = logged weight is help, "less is harder"; bodyweight entries flagged as carrying no load; bar exercises add bar weight; cardio = time and speed. Units kg/lb with an option to convert history or only relabel. Set markers: warm-up, drop set, rest-pause. |
| Garmin FIT `set` [P] | Device-recorded sets | duration (s), repetitions, weight (kg) + display unit, set type active/rest, category + subtype. Swim stroke enum: freestyle, backstroke, breaststroke, butterfly, drill, mixed, IM. |
| Health Connect `ExerciseSegment` [P] | Segment per set | repetitions, weight (mass), setIndex, RPE on Borg CR10 0-10. |

### 6.2 Coverage by activity area

| Area | What sources record |
|---|---|
| Strength | Load + reps everywhere; per-side load and reps (TrainingPeaks); %1RM (`WeightPercentage`); RPE/RIR; set type (warm-up, drop, failure). |
| Assisted (band/machine) | Hevy: separate `bodyweight_assisted_reps` type; help pages say assisted tracks only reps and has no weight PRs, and custom bodyweight types do not add body weight to volume [S]. OpenGym: `assisted` flag reverses progression; `machineKind: none` for band/partner assistance. wger/Health Connect/FIT: no distinction. No source records band resistance without a mass value except by name. |
| Isometric / timed hold | Hevy `duration`, `weight_duration`; OpenGym `hold` (time, optional weight); TrainingPeaks `Duration`; wger Seconds unit in reps slot; FIT duration. |
| Distance (run/walk/hike) | Distance + duration (Hevy `distance_duration`); pace/speed derived or targeted; elevation gain (TrainingPeaks); cadence; HR zones. Short loaded distances (carries, sleds) are a separate shape: Hevy `short_distance_weight`, OpenGym `track: distance`. |
| Swimming | Pool length, stroke (FIT), pool vs open water (Health Connect segments, TrainingPeaks limits), distance in m/yd, rest intervals, drills awkward in TrainingPeaks. |
| Cycling | Power (W, %FTP), cadence (rpm), speed, distance, HR, TSS; indoor vs outdoor as sub-sport. |
| Mobility | Stretching/mobility/yoga categories; hold time; per side; OpenGym `rehab` category. Typically time only. |
| Martial arts | Session type plus duration/HR/RPE only. Health Connect `PUNCH` segment allows reps. [P/?] |
| Recreational sport | Session type plus duration, HR, calories, distance where GPS applies. |

## 7. Licences and provenance of reusable catalogue data

| Dataset | Code licence | Data/text licence | Media | Provenance concerns |
|---|---|---|---|---|
| **OpenGym** catalogue | AGPL-3.0 (+ app-store exception for the author's own builds only) [P] | Two layers: 1,322 entries marked `textSource: "exercisedb"` keep names, muscles and instructions under **MIT** (via hasaneyldrm/exercises-dataset); all other text (4,310 newer entries, every description, muscle-map corrections, translations) is **AGPL-3.0**. [P] | Stills/animations © Gym visual, licensed to OpenGym only; not AGPL; no reuse, no hotlinking, no AI use; commercial forks need own licence. [P] | Contributors sign a CLA granting the maintainer rights to relicense under any terms, including proprietary. pt-BR text is AI-assisted translation. Body-map geometry is from MuscleMap (MIT). EL-5 already rules out OpenGym diagrams and animations. [P] |
| **hasaneyldrm/exercises-dataset** | MIT | MIT for "dataset structure and instruction text/translations" [P] | © Gym visual, 180×180, attribution required, written permission to that repo only [P] | Text originates from ExerciseDB v1 (AscendAPI), a commercial API whose site offers the v1 data as a "free version" without a visible open licence. Whether the dataset author could grant MIT over AscendAPI's text is not established by any document found. [?] |
| **wger** | AGPL-3.0-or-later [P] | Per entry Creative Commons: of 988 exercises, 830 CC-BY-SA 4.0, 132 CC-BY-SA 3.0, 26 CC0; images mostly CC-BY-SA 4.0/3.0, 6 CC0; 178 videos CC-BY-SA 4.0. Each entry carries `license_author` and author history. [P] | Per-image licence and author | Community-submitted with recorded authors; best-documented provenance of the sets reviewed. [P] |
| **free-exercise-db** | Unlicense | Unlicense (public domain dedication) for the JSON, adapted from wrkout/exercises.json [P] | Images explicitly **not** cleared; maintainer says he does not know their source [P] | Upstream contributing notes say images were scraped; a reverse image search in wrkout issue #305 points to bodybuilding.com, whose terms forbid reuse. Text: one commenter found no copying from ExRx, but no one has documented where the instruction text came from. [P/?] |
| **wrkout/exercises.json** | Unlicense | Unlicense [P] | Scraped images (own admission) [P] | Same as above; maintainer now sells a commercial dataset. |
| **exercemus/exercises** | MIT (repo badge) [P] | Mixed: includes wger entries that still carry their CC-BY-SA licence fields, so the MIT badge does not cover those entries. [P/?] | Image and video URLs | Inherits both wger and exercises.json provenance. |
| **everkinetic/data** | — | CC-BY-SA-4.0 [P] | Not reviewed | Not examined in depth. |
| **Garmin FIT SDK** profile | Garmin FIT Protocol License Agreement (click-through, not OSI) [P] | Exercise category names live in the SDK | — | Using the names to interoperate with FIT files is the intended use; reusing them as a catalogue is outside that purpose. [?] |
| **2024 Adult Compendium** | — | Article CC BY-NC-ND (Europe PMC metadata) [P]; the companion website states no terms [P] | — | Non-commercial, no-derivatives: citation of the taxonomy and MET values is fine; redistributing an adapted list is restricted. [?] |
| **Hevy, TrainingPeaks** | Proprietary | Proprietary libraries (TrainingPeaks: 1,000+ exercises with videos) | Proprietary | Reference only; no reuse rights. |

### 7.1 What each licence text permits, in Wellkin terms

Wellkin's GitHub repository currently declares no licence, which affects every "share-alike" row below. [P]

- **MIT / Unlicense data** (free-exercise-db JSON, the 1,322 ExerciseDB-origin OpenGym entries): the licence text permits copying, modifying and relicensing, with the MIT notice kept for MIT material. The risk is upstream provenance, not the licence text. [P/?]
- **CC-BY-SA (wger, everkinetic)**: reuse and adaptation allowed, including commercially, with attribution (wger supplies author per entry) and share-alike: adapted entries must be offered under the same or a compatible licence. Facts such as "this exercise uses a barbell" are generally not protected by copyright; descriptions and instructions are. [P/?]
- **AGPL-3.0 (OpenGym's newer text, wger code, OpenGym code)**: copying the text or code into Wellkin would bring AGPL obligations, including offering source to network users. OpenGym's README asks contributors not to copy text from other datasets, and its own text is AGPL. [P]
- **CC0 (26 wger exercises)**: no conditions. [P]
- **Media from any of these sources**: not reusable without separate licences (Gym visual, unknown scraped origin). Already excluded by EL-5 and EL-8. [P]
- **Classification vocabularies** (lists of category, muscle and equipment names): short functional lists such as "biceps, triceps, chest" are generally not original expression, but no source above makes a separate statement about them. [?]

## 8. Gaps and uncertainties

1. Hevy help-centre and use-case pages, and the Hevy developer docs app, blocked automated fetching. Exercise types and set fields come from Hevy's OpenAPI spec as mirrored by apis.io; the "type is fixed after creation", "assisted has no weight PRs" and "custom bodyweight not added to volume" claims come from search excerpts of Hevy help pages. [S]
2. TrainingPeaks does not publish its muscle-group list or sport-subtype list in the articles read.
3. ExerciseDB v1 text licence before the MIT grant in hasaneyldrm/exercises-dataset is unverified.
4. Origin of free-exercise-db / exercises.json instruction text is undocumented.
5. wger's multi-equipment semantics (all-of vs any-of) are undocumented; the same for exercemus.
6. No source found records martial-arts technique, rounds, or band resistance level as structured fields.
7. OpenGym docs say 5,632 exercises; the repository holds 6,554 files because 922 are alternate-figure drawings of existing entries. The 4,310/1,322 text split is counted from `textSource` in the repository at the time of reading.
8. Counts from live APIs (wger 988 exercises, licence split) change over time.
