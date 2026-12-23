# Baseline catalogue: pilot batch

Status: **approved and imported** ([#262](https://github.com/drewcgross/Wellkin/issues/262)). Part of the [baseline catalogue](../baseline-catalogue.md).

The pilot sets the voice for the rest of the catalogue: 27 entries spanning every activity category, plus the 15 equipment items and 12 families they use. The entries, equipment and families live in Training's code (`modules/training/src/baseline/`); this doc keeps how they were written and where each came from.

## How the entries are written

- Every entry is written fresh by Wellkin from general knowledge, so its source is `wellkin`. No entry adapts text from wger CC0 records or ATP 7-22.02. Ruled-out sources were not opened.
- **Description**: 1–2 sentences, always a noun phrase naming what the exercise is ("A squat with…", "A run on…"). Domain knowledge only: never how to record it. No benefit, medical or injury claims.
- **Reps in reserve**: every strength entry that records Repetitions also records Reps in reserve.
- **Unilateral distance and duration**: like repetitions and holds, they count per side. A unilateral carry records one side's distance.
- **Equipment**: every entry states none or what it needs, never unknown. Sports and martial-arts styles state none.
- **Steps**: 2–6, only for discrete movements. Runs, swims, sports, styles and continuous drills have none.
- **Muscles**: each entry records its basis. _Agreed_ means 2+ references name the group primary. _Judged_ means 1 credible reference supports it and it fits the mechanics. Running, swimming, balance holds, sports and martial arts have none.
- **Movements in Balance and Mobility** (a balance pad squat, a hinge reach) carry muscles when 2+ references agree, like any other entry. Holds with no consensus target still have none.
- **References checked** lists the fact references actually read for classification, never as text sources. A reference counts when it is in #247's set (ExRx, NASM, ACE, NSCA, MuscleWiki, ATP 7-22.02, governing bodies) or is another credible source: an exercise-science or anatomy publisher (Human Kinetics, for example), a professional or certifying body (ACSM, NCSF), peer-reviewed research, a university or hospital page, or an established publication for its own discipline (Yoga Journal for yoga poses). General fitness or health sites, app blogs and ruled-out sources don't count.
- **ACE body-part tags**: _Butt/Hips_ counts as glutes. _Back_ counts as lower back only when the page places it there (the spinal erectors); otherwise it means the whole back and counts for nothing. _Legs - Thighs_ counts only alongside another reference that names the muscle.

## Seed equipment and families

All Wellkin-authored. Imports are insert-only: an entry already stored is never updated. So every alternative an entry will ever accept is in the pilot now, even when no pilot entry needs it alone (Adjustable bench, for Incline push-up).

## Changes from the approved list

- `heavy-bag` is named **Heavy bag work**, so the exercise doesn't share its name with the Heavy bag equipment item. The key is unchanged.
- **MMA gloves** joins the equipment, as an alternative to boxing gloves for heavy bag work (and pad work in batch 2).
- **Dumbbell walking lunge** needs dumbbells only: its name says dumbbell, so it doesn't accept kettlebells. The same applies to Dumbbell Bulgarian split squat in batch 1.
- **Barbell back squat** accepts a Squat rack or an Adjustable squat stand, decided at the review of the remaining entries ([#276](https://github.com/drewcgross/Wellkin/issues/276)). Changed in code after the pilot import, so a database imported before it keeps the rack-only need; dev and test databases are reseeded.
- **Arm and shoulder entries** join the pilot at review: Dumbbell curl, Hammer curl, Dumbbell lateral raise and Dumbbell front raise, with the Curls and Shoulder raises families. Dumbbell front raise is new to the list.

## Provenance

One row per entry. The source is where the entry's text came from; references are fact references, consulted for classification only.

| Key                            | Source    | Muscle basis                                                             | References checked                                                                  |
| ------------------------------ | --------- | ------------------------------------------------------------------------ | ----------------------------------------------------------------------------------- |
| `barbell-back-squat`           | `wellkin` | Primary agreed; secondary judged                                         | ExRx, NASM, ACE                                                                     |
| `goblet-squat`                 | `wellkin` | Primary agreed; secondary judged                                         | NASM, ExRx, ACE                                                                     |
| `dumbbell-walking-lunge`       | `wellkin` | Primary agreed; secondary judged                                         | ExRx, NSCA, ACE                                                                     |
| `reverse-lunge`                | `wellkin` | Primary agreed; secondary judged                                         | ExRx, ACE                                                                           |
| `push-up`                      | `wellkin` | Primary agreed; secondary judged (triceps: NASM primary, ExRx synergist) | NASM, ExRx, ACE                                                                     |
| `incline-push-up`              | `wellkin` | Primary agreed; secondary judged (triceps: NASM primary, ExRx synergist) | NASM, ExRx                                                                          |
| `pull-up`                      | `wellkin` | Primary agreed; secondary judged                                         | ExRx, NASM                                                                          |
| `band-assisted-pull-up`        | `wellkin` | Primary agreed; secondary judged                                         | ExRx, NASM                                                                          |
| `plank`                        | `wellkin` | Primary agreed; secondary judged                                         | NASM, ExRx                                                                          |
| `side-plank`                   | `wellkin` | Primary agreed; secondary judged                                         | NASM, ExRx                                                                          |
| `farmers-carry`                | `wellkin` | Primary agreed; secondary judged                                         | ExRx, NSCA, NASM, ACE                                                               |
| `suitcase-carry`               | `wellkin` | Primary agreed; secondary judged                                         | NSCA, NASM, ACE                                                                     |
| `dumbbell-curl`                | `wellkin` | Primary agreed; secondary judged                                         | ExRx, NASM, ACE                                                                     |
| `hammer-curl`                  | `wellkin` | Primary agreed; secondary judged                                         | ExRx, NASM, ACE                                                                     |
| `dumbbell-lateral-raise`       | `wellkin` | Primary agreed; secondary judged                                         | ExRx, ACE, NSCA                                                                     |
| `dumbbell-front-raise`         | `wellkin` | Primary agreed; secondary judged                                         | ExRx, ACE                                                                           |
| `running`                      | `wellkin` | None: no consensus target                                                | ACE, NSCA                                                                           |
| `treadmill-running`            | `wellkin` | None: no consensus target                                                | ACE, NSCA                                                                           |
| `freestyle-swimming`           | `wellkin` | None: no consensus target                                                | World Aquatics Competition Regulations SW 5, USA Swimming rulebook                  |
| `breaststroke`                 | `wellkin` | None: no consensus target                                                | World Aquatics Competition Regulations SW 7, World Aquatics swimming reference card |
| `standing-hamstring-stretch`   | `wellkin` | Primary agreed; secondary judged                                         | ExRx, ACE                                                                           |
| `seated-hamstring-stretch`     | `wellkin` | Primary agreed; secondary judged                                         | ExRx, ACE                                                                           |
| `single-leg-stand`             | `wellkin` | None: one reference only                                                 | NASM                                                                                |
| `balance-pad-single-leg-stand` | `wellkin` | None: one reference only                                                 | NASM                                                                                |
| `tennis`                       | `wellkin` | None: sport                                                              | ACE, NASM, NSCA, ITF (searched; none gives muscle targets)                          |
| `boxing`                       | `wellkin` | None: style                                                              | ACE, NASM, NSCA, USA Boxing (searched; none gives muscle targets)                   |
| `heavy-bag`                    | `wellkin` | None: drill                                                              | ACE, NASM, NSCA, USA Boxing (searched; none gives muscle targets)                   |

## Sources and licences

Sources the catalogue may adapt text from, credited here as a courtesy:

- **wger** exercise records released as CC0 (public domain dedication), cited as `wger-cc0:<id>`. None used in the pilot.
- **US Army ATP 7-22.02**, _Holistic Health and Fitness Drills and Exercises_: a US government work in the public domain, cited as `us-army-atp-7-22.02:<section>`. Used as a frequency signal for the list, not as text.
- **Wikidata**: CC0. Not used in the pilot.

Fact references, consulted for muscles and classification but never as text: NASM, ACE, ExRx, MuscleWiki, NSCA, ATP 7-22.02 and sports' governing bodies.

Ruled out, never opened: Bodybuilding.com, ExerciseDB, OpenGym, wger records under CC-BY-SA, and free-exercise-db / open-exercise-db.

## Dip sample

[Findings](pilot-dip-sample.md). Revisions made for them: triceps moved to secondary on both push-ups; descriptions rewritten as noun phrases with no recording guidance; the rules above for reps in reserve and unilateral distance; MMA gloves; dumbbells only on the walking lunge; Hands-elevated push-up as an alternate name; Run dropped as an alternate name of Running; squat depth to "about parallel, or as deep as you can control"; muscle lists head to foot; repeated phrasing varied; and the tennis, boxing, heavy bag and standing hamstring stretch fixes. Noted, not changed: farmer's handles and trap bars aren't accepted for carries (dumbbells and kettlebells only), and a balance pad means a purpose-made pad.
