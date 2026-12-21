# Public-domain exercise dataset options

Research for issue #246 (map #230, Training module v1.0; feeds #245, Wellkin licence and catalogue source reuse). It builds on `docs/research/exercise-classification.md` on branch `research/exercise-classification` and does not repeat it. Facts and comparison only; no Wellkin decision. Sources were read on 2026-12-21. No third-party instruction text is reproduced beyond short fragments needed to show a match.

Confidence key: **[P]** read from a primary source (repository files, git history, live API, archived original page, official publication). **[S]** primary page blocked to automated reading; taken from search-engine excerpts, so verify before relying on it. **[?]** inference or open question.

This is not legal advice. Licence notes describe what each licence text and provenance record say, not whether a given Wellkin use is permitted.

## 1. Summary

1. **free-exercise-db's instruction text is copied from Bodybuilding.com.** Of 18 entries sampled at random from the original set, 17 have every instruction step verbatim on Bodybuilding.com's own exercise pages as archived in 2019; the one miss is unexplained. Names, type, main muscle, equipment and level also match the Bodybuilding.com page fields. The prior research had only the images traced there. [P]
2. **open-exercise-db (Cawlumm), the one other CC0-labelled general catalogue found, is free-exercise-db re-imported**: all 873 entries carry `source_url` free-exercise-db, and its 1,746 images are labelled "Unlicense" even though free-exercise-db says the images are not cleared. Its CC0 label adds no clean provenance. [P]
3. **Other GitHub, Hugging Face and Kaggle datasets found are not public domain or trace to the same or other commercial sources** (RepDB attribution licence, MoveKit CC-BY-4.0, ExerciseDB-derived MIT sets, a Bodybuilding.com-named set relabelled Apache-2.0, MegaGym with Bodybuilding.com rating fields). [P/S]
4. **Cleanly public-domain material exists but is small or not a dataset:** wger's 26 CC0 exercises (20 with CC0 English text), about 25 entries added to free-exercise-db by contributors in 2026, US Army FM 7-22 / ATP 7-22.02 (about 140 described exercises and drill variants, plus running, foot-march and obstacle activities, all US government work), NIA exercise booklets (tens of older-adult exercises), and Wikidata (CC0 names and multilingual labels; almost no muscle or equipment data). [P]
5. **No public-domain source models measurement type** (reps, timed hold, distance, assisted load). Coverage of mobility exists; martial arts, cycling and swimming are thin everywhere. [P]

## 2. Sources consulted

| Source | Link |
|---|---|
| free-exercise-db repo: `LICENSE`, `README.md`, `TODO.md`, `schema.json`, `kaggle/dataset-metadata.json`, git history, issues #2, #13, #31 | https://github.com/yuhonas/free-exercise-db |
| wrkout/exercises.json: `LICENSE.md`, `CONTRIBUTING.md`, issue #305 | https://github.com/wrkout/exercises.json |
| Bodybuilding.com exercise pages, Internet Archive snapshots 2019-2020 (via the Wayback availability API, e.g. `bodybuilding.com/exercises/34-sit-up` captured 2019-12-13) | https://web.archive.org/web/20191213204310/https://www.bodybuilding.com/exercises/34-sit-up |
| open-exercise-db: `README.md`, `DATA_LICENSE`, `taxonomy.json`, `exercises/*.json`, git history | https://github.com/Cawlumm/open-exercise-db |
| wger live API `exerciseinfo` (988 exercises) and `license` endpoints | https://wger.de/api/v2/ |
| Wikidata Query Service (SPARQL) | https://query.wikidata.org/ |
| FM 7-22 Army Physical Readiness Training (Oct 2012, with Change 1), Internet Archive copy, OCR text | https://archive.org/details/fm-7-22-army-physical-readiness-training-2012 |
| ATP 7-22.02 Holistic Health and Fitness Drills and Exercises (Oct 2020) | Army Publishing Directorate; official PDF blocked to automated fetch [S] |
| NIA "Workout to Go" and "Get Fit for Life" booklets (govinfo.gov) | https://www.govinfo.gov/content/pkg/GOVPUB-HE20-PURL-gpo62941/pdf/GOVPUB-HE20-PURL-gpo62941.pdf, https://www.govinfo.gov/content/pkg/GOVPUB-HE20-PURL-gpo155954/pdf/GOVPUB-HE20-PURL-gpo155954.pdf |
| 17 U.S.C. § 105 (US government works) | https://www.law.cornell.edu/uscode/text/17/105 |
| GitHub repo metadata (licence, last push) for RepDB, MoveKit, j4ngx, everkinetic, exercemus, mohamedatef90 | GitHub REST API |
| Hugging Face dataset metadata (licence tags) | https://huggingface.co/api/datasets/ |

## 3. free-exercise-db in depth

### 3.1 Shape and activity [P]

- 897 exercises (`dist/exercises.json`, 2026-12-20). 873 come from wrkout/exercises.json; the rest were added or renamed since.
- Required fields: `id`, `name`, `force` (push/pull/static), `level` (beginner/intermediate/expert), `mechanic` (compound/isolation), `equipment` (one of 12 values), `primaryMuscles`, `secondaryMuscles` (17 coarse groups), `instructions` (array of steps), `category` (7 values), `images`.
- Category counts: strength 584, stretching 121, plyometrics 63, powerlifting 38, cardio 35, olympic weightlifting 35, strongman 21.
- Equipment counts: body only 191, barbell 170, other 137, dumbbell 123, cable 81, machine 69, kettlebells 56, bands 20, medicine ball 17, exercise ball 13, foam roll 11, e-z curl bar 9.
- One equipment value per exercise; no aliases, no measurement type, no unilateral flag. `force` is required, so cardio entries such as swimming are forced into push or pull.
- Maintenance: dormant 2023-2025, very active since mid-2026 (41 of the last 50 commits are in 2026, mostly data corrections and new cardio entries). 2,279 stars, 552 forks. A roadmap (`TODO.md`) plans CC0 replacement images, movement-pattern and progression fields, and translations; none done yet.
- Kaggle mirror metadata declares CC0-1.0; the repository declares the Unlicense. Both are public-domain dedications.

### 3.2 Provenance of the text and fields [P]

The README says the JSON is "adapted and re-worked" from wrkout/exercises.json and that images are not cleared. wrkout's `CONTRIBUTING.md` says the images were "scrapped off the internet"; its issue #305 traces them to Bodybuilding.com by reverse image search and quotes that site's terms, which forbid reuse of any content. In free-exercise-db issue #13 a commenter compared some entries with ExRx and found no copying; nobody had checked Bodybuilding.com.

Check made for this research: for random samples of free-exercise-db's original entries, the archived 2019 Bodybuilding.com page for the same name was fetched and each instruction step searched for verbatim.

| Sample | Entries with a 2019 snapshot | All steps verbatim |
|---|---|---|
| Hand-picked: 3/4 Sit-Up, Ab Roller, Alternate Incline Dumbbell Curl | 3 | 3 |
| Random seed 7 (10 drawn) | 7 | 7 |
| Random seed 42 (10 drawn) | 9 | 8 (Front Barbell Squat 0 of 6; cause not investigated) |

The Ab Roller page also shows Type "Strength", Main Muscle Worked "Abdominals", Equipment "Other", Level "Intermediate", which are free-exercise-db's `category`, `primaryMuscles`, `equipment` and `level` values; the exercise names and the category, equipment and muscle vocabularies match the site's filters. The archived pages carry "© 2019 Bodybuilding.com. All rights reserved." [P]

So the Unlicense dedication was made by people who did not own the text. A dedication only covers what the dedicator holds, so it does not clear the copied instructions. [?]

### 3.3 What part might be clean [P/?]

- **Entries added by contributors in 2026** (about 25, in a visibly different writing style): running and walking (PR #34), water cardio and four swimming strokes (#33), generic fitness such as burpees, jumping jacks, shadow boxing (#32), kettlebell halo variants (#28). They have no images. Their text was submitted to an Unlicense repo by named contributors, but where they drafted it is not recorded (one swimming entry includes a calorie claim). [P/?]
- **Facts only** (exercise name, one equipment value, muscle groups, compound/isolation, push/pull): single facts are generally not protected by copyright (US: *Feist v. Rural*, 1991). Two caveats: a whole selection and arrangement copied from one site can itself be protected as a compilation, and the EU database right protects substantial extraction from a database built with substantial investment, subject to who made it and where. Whether lifting all 870 records' fields wholesale is a compilation copy, as opposed to using individual facts, is a legal question this research cannot settle. [?]

## 4. Other candidates

### 4.1 Comparison table

| Source | Licence (data / text / images) | Provenance | Size and coverage | Fields | Maintenance |
|---|---|---|---|---|---|
| **free-exercise-db** | Unlicense / Unlicense but text copied (3.2) / not cleared | Bodybuilding.com, verbatim | 897; strength-heavy, 121 stretches, ~35 cardio incl. running, walking, swimming, rowing | See 3.1 | Active 2026 |
| **open-exercise-db** (Cawlumm) | CC0 / CC0 label / "Unlicense" label | 873 of 873 imported from free-exercise-db with `source_url`; Spanish text LLM-drafted | 873; same categories, cardio 14 | UUID, slug, single `muscle_group`, secondary muscles, category, equipment (13), mechanic, force, level, per-entry and per-image `license`, `translations` (en, es) with aliases | Started 2026-07; hosted API retired 2026-12; repo is the database |
| **wger CC0 subset** | CC0 exercise records; text licence per translation | Community-authored with author history | 26 exercises: 20 have CC0 English text, 6 have CC-BY-SA-4.0 English text. Includes cycling, two swim drills, wall squat and deep-squat holds, a stretch | wger schema (category, muscles, equipment list, description) | Active |
| **wger, all** (for scale) | CC-BY-SA 3/4 for 962 of 988 | Community | 988; categories Abs, Arms, Back, Calves, Cardio (53), Chest, Legs, Shoulders. 85 of 3,992 translations are CC0 | — | Active |
| **Wikidata** | CC0 (data); linked Commons images have their own licences | Community, sourced per statement | ~400 items under weight-training or bodyweight exercise; 259 asanas, 38 pranayama; running event and discipline classes | Labels in many languages, `subclass of`, `image` (222 of ~400), Commons category; muscle or equipment statements are rare (none in the top 20 properties used) | Active |
| **US Army FM 7-22 (2012) / ATP 7-22.02 (2020)** | US government work, no US copyright; "Approved for public release; distribution is unlimited" | US Army authored; photos are Army photos, no third-party credits found in the OCR text [P/?] | FM 7-22 contents list ~140 exercise entries (base exercises plus modified variants, some repeated across chapters): preparation, recovery, 4-for-the-core, hip and shoulder stability, strength-machine, conditioning, climbing, guerrilla drills; running types (speed, shuttle, ability-group, terrain), foot marches, obstacle course | Per exercise: Purpose, Starting Position, Commands, Cadence, Check Points, Precautions; figures per phase | ATP 7-22.02 (Oct 2020) supersedes the exercise chapters of FM 7-22 (2012) [S] |
| **NIA (US National Institute on Aging)** | Text public domain as US government work; stock photos may be third-party [S] | NIA authored | "Workout to Go": 13 exercises (strength, balance, flexibility); "Get Fit for Life" guide covers endurance, strength, balance, flexibility, with a sample exercise section | Prose with steps and tips; aimed at older adults | Periodic re-editions |
| **VA MOVE! handouts** | US government work [S] | VA authored | Strength and activity handouts; not inventoried | Prose handouts | Not verified [S] |
| **RepDB / exercise-dataset** | Custom: free in apps with attribution; no republishing as a dataset [S] | Commercial vendor's free tier | 708 | Muscles, equipment, en/de/es | Active |
| **MoveKit / exercise-database** | CC-BY-4.0 data; commercial animations | Commercial vendor | Not counted | Muscles, equipment, aliases | Active |
| **hasaneyldrm/exercises-dataset** and forks | MIT, ExerciseDB-origin text (prior research) | ExerciseDB / AscendAPI | 1,324 | — | — |
| **sirnino/bodybuilding-exercises** (Hugging Face) | Tagged Apache-2.0 | Name and fields match free-exercise-db / Bodybuilding.com; no provenance stated | n < 1K | free-exercise-db schema [S] | — |
| **MegaGym** (Kaggle, mirrored on Hugging Face) | Not shown; one HF mirror tagged "llama2" | Has `rating` and `ratingdesc` columns, the Bodybuilding.com page rating [?] | 2,918 rows | title, type, bodypart, equipment, level, rating | — |
| **j4ngx/exercises-dataset** | No licence declared | Not stated | 433 | Name, category, muscle, equipment, instructions, media | — |
| **everkinetic/data**, **exercemus** | CC-BY-SA-4.0; MIT badge over mixed licences | Prior research | — | — | — |

### 4.2 Notes per candidate

- **wger CC0 subset.** The exercise record's `license` is CC0 for 26 records, but each translation has its own `license`. For 6 of the 26 (glute-ham raise, the two swim drills, shoulder flexion wall stretch, feet-assisted straight-bar support, supported deep squat hold) the only English text is CC-BY-SA-4.0. Images are separate again (prior research: 6 CC0 images in all of wger). [P]
- **Wikidata.** Useful as a CC0 spine of names, multilingual labels and stable IDs, especially for yoga asanas and running disciplines; it has no instructions and little structure. Item classes are inconsistent (exercises appear both as classes and instances). [P]
- **US Army publications.** The most complete public-domain exercise text found, with uniform structure and its own figures. Text is written for formation drill ("Starting Position, MOVE", cadence counts) and would need rewriting for a personal app. 17 U.S.C. § 105 removes US copyright; protection of US government works abroad is not settled by that section. [P/?]
- **NIA.** Good-quality plain-language text for older adults; small. Archived NIA policies say publications are public domain but stock photos may not be reused. [S]
- **Academic datasets** surfaced in searches were video or pose-estimation corpora, not exercise catalogues; not examined further. [?]

## 5. Coverage against Wellkin's activity range

| Kind | free-exercise-db (orig.) | free-exercise-db 2026 additions | wger CC0 | Army FM 7-22 / ATP | NIA | Wikidata |
|---|---|---|---|---|---|---|
| Strength, gym equipment | Strong | Some (kettlebell) | Some | Machine drill only | Bands, light weights | Names |
| Bodyweight | Yes | Yes | Yes | Strong | Yes | Names |
| Assisted | No field | No | 1 (feet-assisted support) | Modified variants | Chair-supported | No |
| Isometric or timed | Not marked (force "static" only) | Not marked | Holds by name | Not marked; not checked | Balance holds | No |
| Running and walking | Treadmill only | Outdoor, hills, sprints, shuttle, rucking, hiking | No | Several running types, foot marches | Brisk walking | Running classes and events |
| Cycling | Stationary bike | Fan bike, assault runner | Cycling | No | Mentioned | Names |
| Swimming | No | Four strokes, kickboard, aqua jogging | Two drills (English text BY-SA) | No | Mentioned | Names |
| Mobility and stretching | 121 stretches | Some | 1-2 | Recovery drill stretches | Flexibility section | Asanas |
| Martial arts | No | Shadow boxing | No | Not checked | No | Not checked |
| Recreational | No | Rowing on water, hiking | No | Obstacle course | Yard work, dancing as examples | Some sports |

## 6. Gaps and uncertainties

1. The verbatim check covered 20 sampled entries (17 matched in full, 1 did not, 2 had no snapshot); the remaining ~850 original entries were not checked individually.
2. The text origin of the 2026 contributor-added free-exercise-db entries is not recorded.
3. Whether the structured fields of free-exercise-db can be reused apart from the prose depends on compilation and database-right law, not settled here.
4. ATP 7-22.02 (2020) could not be fetched; its exercise count and figure credits are from FM 7-22 (2012) and search excerpts.
5. NIA and VA licence statements are from archived or excerpted pages, not the current sites.
6. Kaggle and Hugging Face listings were judged from metadata and column names, not full downloads.
7. Live counts (wger, Wikidata, repo sizes) change over time.
