# Baseline catalogue: upper-body strength provenance

Provenance for the upper-body strength entries of the [remaining entries](remaining.md) ([#276](https://github.com/drewcgross/Wellkin/issues/276)), approved and imported. The entries are in `modules/training/src/baseline/`: `strength-push.ts`, `strength-pull.ts` and `strength-core.ts` (the neck entries). The drafts as reviewed: [1](https://github.com/drewcgross/Wellkin/blob/97a5bb3/docs/training/baseline-catalogue/strength-upper-body-and-core-draft-1.md), [2](https://github.com/drewcgross/Wellkin/blob/97a5bb3/docs/training/baseline-catalogue/strength-upper-body-and-core-draft-2.md).

One row per entry. The source is where the entry's text came from; references are fact references, consulted for classification only.

References checked are the sources read on 2026-12-22: ExRx, MuscleWiki, NASM and ACE exercise library pages, the reads confirmed in the [dip sample](strength-dip-sample-entries.md), and peer-reviewed papers read as PubMed abstracts (cited by first author and year). ACE tags are read from its muscle category pages, which name the muscle (erector spinae, rhomboids, lats), so no entry here relies on a bare _Back_ tag.

## Provenance

| Key                                   | Source    | Muscle basis                                                                                                                                                            | References checked                                 |
| ------------------------------------- | --------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------- |
| `barbell-bench-press`                 | `wellkin` | Primary agreed (chest: ExRx, MuscleWiki, NASM, ACE; triceps: NASM, ACE); secondary judged                                                                               | ExRx, MuscleWiki, NASM, ACE                        |
| `dumbbell-bench-press`                | `wellkin` | Primary agreed (ExRx, MuscleWiki, ACE); secondary judged (triceps: ACE only)                                                                                            | ExRx, MuscleWiki, ACE                              |
| `incline-dumbbell-bench-press`        | `wellkin` | Primary agreed (ExRx, MuscleWiki, NASM, ACE); secondary judged (shoulders: ACE only; triceps: NASM only)                                                                | ExRx, MuscleWiki, NASM, ACE                        |
| `diamond-push-up`                     | `wellkin` | Primary agreed (ExRx, MuscleWiki); secondary judged                                                                                                                     | ExRx, MuscleWiki                                   |
| `decline-push-up`                     | `wellkin` | Primary agreed (ExRx, MuscleWiki, NASM); secondary judged (shoulders: NASM only)                                                                                        | ExRx, MuscleWiki, NASM                             |
| `bench-dip`                           | `wellkin` | Primary agreed (ExRx, MuscleWiki); secondary judged                                                                                                                     | ExRx, MuscleWiki                                   |
| `parallel-bar-dip`                    | `wellkin` | Primary agreed (ExRx chest dip, MuscleWiki); secondary judged (triceps: ExRx triceps dip only; shoulders: MuscleWiki weighted dip only)                                 | ExRx, MuscleWiki                                   |
| `barbell-overhead-press`              | `wellkin` | Primary agreed (ExRx, MuscleWiki, ACE); secondary judged (triceps: ACE only; Kohler 2010 and Coratella 2022 measure it but name no target)                              | ExRx, MuscleWiki, ACE, Kohler 2010, Coratella 2022 |
| `dumbbell-shoulder-press`             | `wellkin` | Primary agreed (ExRx, MuscleWiki, ACE); secondary judged (triceps: ACE only)                                                                                            | ExRx, MuscleWiki, ACE                              |
| `dumbbell-reverse-fly`                | `wellkin` | Primary agreed (shoulders: ExRx, MuscleWiki, ACE; upper back: ACE rhomboids, Ekstrom 2003 middle trapezius); secondary judged                                           | ExRx, MuscleWiki, ACE, Ekstrom 2003                |
| `dumbbell-upright-row`                | `wellkin` | Primary agreed (shoulders: ExRx, MuscleWiki; traps: McAllister 2013, Andersen 2008)                                                                                     | ExRx, MuscleWiki, McAllister 2013, Andersen 2008   |
| `face-pull`                           | `wellkin` | Primary agreed (NASM, MuscleWiki, ExRx rope rear delt row); secondary judged (upper back: NASM only; Zhu 2026 models the rear delts only)                               | NASM, MuscleWiki, ExRx, Zhu 2026                   |
| `chin-up`                             | `wellkin` | Primary agreed (ExRx, MuscleWiki, ACE); secondary judged (biceps: ACE primary, Youdas 2010 ranks it below the lats; the human confirmed lats primary, biceps secondary) | ExRx, MuscleWiki, ACE, Youdas 2010                 |
| `machine-assisted-pull-up`            | `wellkin` | Primary agreed (ExRx, MuscleWiki); secondary judged                                                                                                                     | ExRx, MuscleWiki                                   |
| `lat-pulldown`                        | `wellkin` | Primary agreed (ExRx, MuscleWiki, ACE); secondary judged                                                                                                                | ExRx, MuscleWiki, ACE                              |
| `barbell-bent-over-row`               | `wellkin` | Primary agreed (upper back: ExRx back target, ACE; lats: MuscleWiki, ACE); secondary judged                                                                             | ExRx, MuscleWiki, ACE                              |
| `single-arm-dumbbell-row`             | `wellkin` | Primary agreed (upper back: MuscleWiki, ExRx back target, ACE; lats: MuscleWiki, ACE); secondary judged                                                                 | ExRx, MuscleWiki, ACE                              |
| `barbell-curl`                        | `wellkin` | Primary agreed (ExRx, NASM, MuscleWiki); secondary judged                                                                                                               | ExRx, NASM, MuscleWiki                             |
| `triceps-pushdown`                    | `wellkin` | Primary agreed (ExRx, MuscleWiki, ACE)                                                                                                                                  | ExRx, MuscleWiki, ACE                              |
| `overhead-dumbbell-triceps-extension` | `wellkin` | Primary agreed (ExRx, MuscleWiki, ACE)                                                                                                                                  | ExRx, MuscleWiki, ACE                              |
| `dumbbell-triceps-kickback`           | `wellkin` | Primary agreed (ExRx, MuscleWiki, ACE)                                                                                                                                  | ExRx, MuscleWiki, ACE                              |
| `barbell-shrug`                       | `wellkin` | Primary agreed (ExRx, MuscleWiki, ACE); secondary judged                                                                                                                | ExRx, MuscleWiki, ACE                              |
| `dumbbell-shrug`                      | `wellkin` | Primary agreed (ExRx, MuscleWiki, ACE); secondary judged                                                                                                                | ExRx, MuscleWiki, ACE                              |
| `neck-flexion`                        | `wellkin` | Primary agreed (ExRx, ACE, MuscleWiki)                                                                                                                                  | ExRx, ACE, MuscleWiki                              |
| `neck-extension`                      | `wellkin` | Primary agreed (ExRx, ACE, MuscleWiki); secondary judged                                                                                                                | ExRx, ACE, MuscleWiki                              |

## New equipment and families

Equipment (all Wellkin-authored): `dip-station` Dip station, `cable-station` Cable station, `lat-pulldown-machine` Lat pulldown machine, `assisted-pull-up-machine` Assisted pull-up machine, `adjustable-squat-stand` Adjustable squat stand.

Families: `bench-presses` Bench presses (3), `dips` Dips (2), `overhead-presses` Overhead presses (2), `rows` Rows (2), `triceps-extensions` Triceps extensions (3), `shrugs` Shrugs (2), `crunches` Crunches (2), `leg-raises` Leg raises (2).

## Changes from the approved list

- **Primaries moved to secondary** (fewer than 2 counting references name them):
  - triceps: dumbbell bench press, parallel bar dip, barbell overhead press, dumbbell shoulder press
  - shoulders: incline dumbbell bench press, decline push-up
  - chest: diamond push-up
  - upper back: face pull
  - biceps: chin-up (the human confirmed it secondary)
  - abdominals: lying leg raise, banded Pallof press
  - obliques: banded Pallof press
  - hip flexors: hanging knee raise
  - glutes: bird dog, banded lateral walk
  - quadriceps: wall sit
- **Kept primary after a second read** with peer-reviewed papers: traps on upright row, upper back on reverse fly, adductors on Copenhagen plank, abdominals on hanging knee raise and V-up, hip flexors on lying leg raise, forearms on dead hang. Each lists its papers.
- **Primaries added**: abdominals on bird dog (NASM, MuscleWiki, ACE). Chest, glutes and quadriceps on burpee (NASM, MuscleWiki), so the burpee now includes the push-up both of them describe.
- **Coverage**, against the approved list: triceps 11 → 7, shoulders 11 → 9, chest 8 → 8, upper back 5 → 4, traps 3 → 3, biceps 3 → 3 (chin-up out, concentration curl in), forearms 3 → 3, adductors 3 in the dip sample's count plus side-lying hip adduction (1 fewer if `sumo-squat` is also demoted), abdominals 8 → 7, hip flexors 6 → 5, obliques 6 → 5, glutes 19 → 18, quadriceps 13 → 13. Abductors 2 in the dip sample's count, after mobility, plus clamshell = 3.
- **Equipment**:
  - Barbell bench press needs Barbell + Bench or Adjustable bench + Adjustable squat stand, a new item: a fixed-height squat rack can't be set low enough to bench from. Its steps take the bar off the stand's hooks again.
  - Barbell overhead press accepts Squat rack or Adjustable squat stand.
  - Lat pulldown accepts Lat pulldown machine or Cable station.
  - Single-arm dumbbell row accepts Bench or Adjustable bench or Elevated surface.
- **Entries added**, list changes approved at the first review to close the biceps, abductor and adductor gaps: `clamshell`, `side-lying-hip-adduction` and `concentration-curl`, in draft 3.
- **Primary order** made head to foot on single-arm dumbbell row (upper back, lats).
- **Alternate names added**, real synonyms that insert-only import can't add later: Triangle push-up, Feet-elevated push-up, Barbell row, Triceps pressdown, Wall squat.
