# Baseline catalogue: lower-body strength provenance

Provenance for the lower-body strength entries of the [remaining entries](remaining.md) ([#276](https://github.com/drewcgross/Wellkin/issues/276)), approved and imported. The entries are in `modules/training/src/baseline/`: `strength-legs.ts` and `strength-hips.ts`. The drafts as reviewed: [draft](https://github.com/drewcgross/Wellkin/blob/97a5bb3/docs/training/baseline-catalogue/strength-lower-body-draft.md).

One row per entry. The source is where the entry's text came from; references are fact references, consulted for classification only.

Revised for the [strength dip sample](strength-dip-sample.md) and the reference rules in [pilot.md](pilot.md). **References checked** names only what was read, on 2026-12-22: ACE and NASM library pages live; ExRx and MuscleWiki only as the dip sample read them (both refuse automated fetches); and these, by tag:

- HK-KB: Hartle, _Kettlebell Strength Training Anatomy_ (Human Kinetics excerpt). HK-Tri: Klion and Cane, _Triathlon Anatomy_ (Human Kinetics excerpt).
- P-squat: IJERPH 2021, squat variations (PMC7831128). P-bss: Sci Rep 2025, Bulgarian split squat (PMC12819420). P-gmax: JSSM 2020, gluteus maximus review (PMC7039033). P-sldl: IJES 2021, single-leg vs bilateral deadlift (PMC8136577). P-swing: IJSPT 2015, kettlebell swing (PMC4637916). P-ext: JSSM 2021, hip extension exercises (PMC8057707). P-low: JOSPT 2008, low back muscles (PMID 19195137). P-calf: Front Physiol 2026, triceps surae (PMC13033542).

A page on the same movement with a different implement counts (ACE's barbell Romanian deadlift for the dumbbell one, P-bss's bodyweight split squat); a different body position doesn't (NASM's leg press calf raise). A secondary group needs a reference read that names it; groups only the mechanics suggest are left out.

## Provenance

| Key                              | Source    | Muscle basis                                                                                                                                             | References checked                                       |
| -------------------------------- | --------- | -------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------- |
| `bodyweight-squat`               | `wellkin` | Primary agreed (NASM prisoner squat; ACE Butt/Hips, Thighs); secondary judged (ACE, NASM)                                                                | ACE, NASM                                                |
| `sumo-squat`                     | `wellkin` | Primary agreed (MuscleWiki, ACE); adductors judged (P-squat only; MuscleWiki and ACE don't name them); quadriceps judged (MuscleWiki secondary, P-squat) | ACE, P-squat; dip sample: MuscleWiki                     |
| `dumbbell-bulgarian-split-squat` | `wellkin` | Primary agreed (glutes NASM, ACE; quadriceps NASM, P-bss); secondary judged (NASM)                                                                       | NASM, ACE, P-bss                                         |
| `step-up`                        | `wellkin` | Primary agreed (ACE, P-gmax); quadriceps judged (ACE Thighs only)                                                                                        | ACE, P-gmax                                              |
| `barbell-deadlift`               | `wellkin` | Primary agreed (lower back ExRx, MuscleWiki; glutes and hamstrings NASM, MuscleWiki); secondary judged (NASM; quadriceps NASM primary only)              | NASM, ACE (full body only); dip sample: ExRx, MuscleWiki |
| `barbell-romanian-deadlift`      | `wellkin` | Primary agreed (NASM; ACE Butt/Hips, Thighs); secondary judged (NASM)                                                                                    | NASM, ACE                                                |
| `dumbbell-romanian-deadlift`     | `wellkin` | Primary agreed (NASM; ACE barbell Romanian deadlift); secondary judged (NASM)                                                                            | NASM, ACE                                                |
| `single-leg-romanian-deadlift`   | `wellkin` | Primary agreed (HK-Tri, P-sldl); secondary judged (glutes: ACE, while P-sldl favours gluteus medius; P-sldl, HK-Tri)                                     | ACE, HK-Tri, P-sldl                                      |
| `kettlebell-swing`               | `wellkin` | Primary agreed (HK-KB, P-swing); secondary judged (HK-KB; ACE says full body only)                                                                       | ACE, HK-KB, P-swing                                      |
| `glute-bridge`                   | `wellkin` | Primary agreed (NASM floor bridge, ACE); secondary judged (ACE Abs; NASM, lower back NASM primary only)                                                  | NASM, ACE                                                |
| `barbell-hip-thrust`             | `wellkin` | Primary agreed (ExRx, MuscleWiki, ACE)                                                                                                                   | ACE; dip sample: ExRx, MuscleWiki                        |
| `back-extension`                 | `wellkin` | Primary agreed (ExRx, P-ext); secondary judged (P-ext)                                                                                                   | P-ext; dip sample: ExRx                                  |
| `superman`                       | `wellkin` | Primary agreed (ExRx, P-low; ACE's "Back" isn't placed at the erectors, so not counted); secondary judged (ACE Shoulders, Butt/Hips)                     | ACE, P-low; dip sample: ExRx                             |
| `leg-press`                      | `wellkin` | Primary agreed (NASM, MuscleWiki, ACE; ExRx glutes); secondary judged (NASM)                                                                             | NASM, ACE; dip sample: ExRx, MuscleWiki                  |
| `standing-calf-raise`            | `wellkin` | None agreed; secondary judged (ACE; P-calf uses the exercise as a fatigue protocol, not a classification)                                                | ACE, P-calf                                              |
| `single-leg-calf-raise`          | `wellkin` | Primary agreed (ExRx, MuscleWiki)                                                                                                                        | dip sample: ExRx, MuscleWiki                             |

## New equipment and families

Equipment these entries added to `modules/training/src/baseline/vocabulary.ts`:

| Key                    | Name                 |
| ---------------------- | -------------------- |
| `leg-press-machine`    | Leg press machine    |
| `back-extension-bench` | Back extension bench |

Families they added, each with 2+ members in this batch:

| Key               | Name            | Members here |
| ----------------- | --------------- | ------------ |
| `deadlifts`       | Deadlifts       | 4            |
| `bridges`         | Bridges         | 2            |
| `back-extensions` | Back extensions | 2            |
| `calf-raises`     | Calf raises     | 2            |

## Changes from the approved list

- **Barbell hip thrust** also accepts Elevated surface (dip sample S4): the brace is any sturdy knee-height edge, as for Bulgarian split squat and step-up, and insert-only imports can't add it later.
- **Primary muscles moved to secondary** (no 2 agreeing references read), each −1 to that group's primary count:
  - `sumo-squat`: Adductors (only P-squat names them; MuscleWiki and ACE don't) and Quadriceps (MuscleWiki secondary).
  - `step-up`: Quadriceps (ACE Thighs only).
- **Restored** after the first revision demoted them, now on 2 references each: Bulgarian split squat quadriceps; step-up glutes; single-leg Romanian deadlift glutes and hamstrings; kettlebell swing glutes and hamstrings; back extension lower back; standing calf raise calves.
- **Coverage effect from this file**: adductors −1, quadriceps −2. Quadriceps stays well above 3 (13 in the matrix). Adductors falls short (dip sample S2); no second reference was found naming them primary in a sumo squat.
- Primary muscles are listed head to foot, so Barbell deadlift reads Lower back, Glutes, Hamstrings.
