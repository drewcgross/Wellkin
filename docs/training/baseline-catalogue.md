# Baseline catalogue

Status: list and coverage matrix **approved** ([#262 comment](https://github.com/drewcgross/Wellkin/issues/262#issuecomment-7960116716)). The [pilot batch](baseline-catalogue/pilot.md) and the [remaining entries](baseline-catalogue/remaining.md) are approved and imported: 140 entries. The [starter routines](starter-routines.md) added 12 more.

The baseline catalogue is the system data Training ships: activity categories, families, equipment and exercises, imported on every migrate (`modules/training/src/baseline/catalogue.ts`). The rules come from [Wellkin licence and catalogue source reuse](https://github.com/drewcgross/Wellkin/issues/245) and [Baseline catalogue scope and authoring rules](https://github.com/drewcgross/Wellkin/issues/247).

## Proposed list

One file per authoring batch from #247:

- Strength: [lower body](baseline-catalogue/strength-lower-body.md), [upper body and core](baseline-catalogue/strength-upper-body-and-core.md)
- [Cardio, sport and martial arts](baseline-catalogue/cardio-sport-martial-arts.md)
- [Mobility and balance](baseline-catalogue/mobility-balance.md)

## How the list was built

1. **Coverage first.** Every performance field, laterality, load basis, distance scale and equipment state appears at least 2×. Every muscle group is primary at least 3×, and every family has at least 2 members. The matrix below is counted from the list, not by hand.
2. **Common exercises within it.** Frequency signals are the user's training (P90X, the same exercise list as their logs) and ATP 7-22.02, both marked per entry, plus general prevalence.
3. **Pilot.** The ★ entries are the pilot batch: 27 entries in every category. Every family they use has 2 pilot members, so the pilot import passes the validation test by itself.

Muscles in the list files are provisional; the shipped entries keep a primary only when 2+ references agree, so they differ from the lists (see each batch's provenance).

## Decisions at list review

1. **Path**: `docs/training/baseline-catalogue.md`. The lists, and later the drafts, go in `docs/training/baseline-catalogue/`, one file per batch, because of the repo's 5,000-token file limit.
2. **Frequency signal**: P90X stands in for the training logs. Its staples the first list lacked were added: decline push-up, triceps kickback, reverse fly, upright row, V-up, Russian twist, wall sit, Warrior II and Triangle pose. Leg curl, seated cable row and band pull-apart were dropped.
3. **Sparring**: not all sparring needs equipment. _Sparring_ needs none (Shotokan kumite, for example), and _Boxing sparring_ needs boxing gloves.
4. **Activity families** keep their names: _Running_, _Walking_, _Cycling_, _Swimming_ (not "Swimming strokes", so lap or open-water swimming fits later).
5. **Count**: ~130 entries is fine.
6. **Equipment edges**: _Pool_ is equipment. Walls, floors and doorways are not, so entries that only need those state _none_. _Bench_ and _Adjustable bench_ are separate items: flat-bench entries accept either one, and incline entries need the adjustable bench.
7. **Chin-up** is its own exercise in the _Pull-ups_ family, not an alternate name for Pull-up.
8. **Sparring** is a family (Sparring, Boxing sparring). Martial-arts styles still have none: the Martial arts activity already filters to them.
9. **Carries** accept dumbbells and kettlebells only; **Balance pad** covers cushions and discs.
10. **No unknown equipment**: sports and martial-arts styles state _none_ rather than _unknown_, which reads as missing information. #247 allowed unknown for them; this replaces that.

## Coverage matrix

Counted from the shipped baseline (`modules/training/src/baseline/`), 152 entries; the pilot column counts the 27 pilot entries. Every minimum is met.

### Activity categories

| Category     | Target               | Entries | Pilot |
| ------------ | -------------------- | ------- | ----- |
| Strength     | ~60                  | 80      | 16    |
| Cardio       | ~15                  | 18      | 4     |
| Mobility     | ~20                  | 26      | 2     |
| Balance      | ~6                   | 6       | 2     |
| Sport        | ~10                  | 10      | 1     |
| Martial arts | 6 styles + ~5 drills | 12      | 2     |

### Performance fields (min 2)

| Field           | Entries | Pilot |
| --------------- | ------- | ----- |
| Repetitions     | 87      | 12    |
| Load            | 45      | 10    |
| Assistance      | 2       | 1     |
| Setting         | 7       | 2     |
| Hold            | 32      | 6     |
| Duration        | 43      | 9     |
| Distance        | 16      | 6     |
| Reps in reserve | 72      | 12    |

### Laterality (min 2)

| Laterality  | Entries | Pilot |
| ----------- | ------- | ----- |
| Bilateral   | 110     | 21    |
| Unilateral  | 32      | 4     |
| Alternating | 10      | 2     |

### Load basis (min 2, entries with Load)

| Load basis    | Entries | Pilot |
| ------------- | ------- | ----- |
| Total         | 28      | 4     |
| Per implement | 17      | 6     |

### Distance scale (min 2, entries with Distance)

| Scale        | Entries | Pilot |
| ------------ | ------- | ----- |
| Short (m/yd) | 8       | 4     |
| Long (km/mi) | 8       | 2     |

### Equipment requirement (min 2)

| State                        | Entries | Pilot |
| ---------------------------- | ------- | ----- |
| None                         | 81      | 10    |
| Needs listed                 | 71      | 17    |
| …with alternatives in a need | 25      | 6     |
| …with 2+ needs together      | 12      | 3     |

### Muscle groups as primary (min 3)

| Muscle group | Primary | Pilot |
| ------------ | ------- | ----- |
| neck         | 3       | 0     |
| traps        | 3       | 0     |
| shoulders    | 9       | 2     |
| chest        | 11      | 2     |
| biceps       | 3       | 1     |
| triceps      | 7       | 0     |
| forearms     | 3       | 2     |
| abdominals   | 8       | 1     |
| obliques     | 4       | 2     |
| upper-back   | 5       | 0     |
| lats         | 9       | 2     |
| lower-back   | 6       | 0     |
| glutes       | 22      | 4     |
| hip-flexors  | 6       | 0     |
| abductors    | 3       | 0     |
| adductors    | 3       | 0     |
| quadriceps   | 15      | 4     |
| hamstrings   | 9       | 2     |
| calves       | 4       | 0     |

### Families (min 2 members)

| Key                    | Family               | Members | Pilot |
| ---------------------- | -------------------- | ------- | ----- |
| `squats`               | Squats               | 5       | 2     |
| `lunges`               | Lunges               | 4       | 2     |
| `push-ups`             | Push-ups             | 5       | 2     |
| `pull-ups`             | Pull-ups             | 4       | 2     |
| `planks`               | Planks               | 3       | 2     |
| `carries`              | Carries              | 2       | 2     |
| `curls`                | Curls                | 4       | 2     |
| `shoulder-raises`      | Shoulder raises      | 2       | 2     |
| `running`              | Running              | 2       | 2     |
| `swimming`             | Swimming             | 3       | 2     |
| `hamstring-stretches`  | Hamstring stretches  | 2       | 2     |
| `single-leg-balances`  | Single-leg balances  | 3       | 2     |
| `walking`              | Walking              | 3       | 0     |
| `cycling`              | Cycling              | 2       | 0     |
| `sparring`             | Sparring             | 2       | 0     |
| `quadriceps-stretches` | Quadriceps stretches | 2       | 0     |
| `leg-swings`           | Leg swings           | 2       | 0     |
| `deadlifts`            | Deadlifts            | 4       | 0     |
| `bridges`              | Bridges              | 2       | 0     |
| `back-extensions`      | Back extensions      | 2       | 0     |
| `calf-raises`          | Calf raises          | 2       | 0     |
| `bench-presses`        | Bench presses        | 3       | 0     |
| `dips`                 | Dips                 | 2       | 0     |
| `overhead-presses`     | Overhead presses     | 2       | 0     |
| `rows`                 | Rows                 | 3       | 0     |
| `triceps-extensions`   | Triceps extensions   | 3       | 0     |
| `shrugs`               | Shrugs               | 2       | 0     |
| `crunches`             | Crunches             | 2       | 0     |
| `leg-raises`           | Leg raises           | 2       | 0     |

### Equipment items

| Key                        | Item                     | Entries | Pilot |
| -------------------------- | ------------------------ | ------- | ----- |
| `barbell`                  | Barbell                  | 9       | 1     |
| `squat-rack`               | Squat rack               | 2       | 1     |
| `adjustable-squat-stand`   | Adjustable squat stand   | 3       | 1     |
| `dumbbells`                | Dumbbells                | 24      | 8     |
| `kettlebells`              | Kettlebells              | 6       | 3     |
| `bench`                    | Bench                    | 14      | 1     |
| `adjustable-bench`         | Adjustable bench         | 15      | 1     |
| `elevated-surface`         | Elevated surface         | 10      | 1     |
| `pull-up-bar`              | Pull-up bar              | 5       | 2     |
| `resistance-band`          | Resistance band          | 3       | 1     |
| `treadmill`                | Treadmill                | 1       | 1     |
| `pool`                     | Pool                     | 3       | 2     |
| `balance-pad`              | Balance pad              | 2       | 1     |
| `heavy-bag`                | Heavy bag                | 1       | 1     |
| `boxing-gloves`            | Boxing gloves            | 3       | 1     |
| `mma-gloves`               | MMA gloves               | 2       | 1     |
| `weighted-backpack`        | Weighted backpack        | 1       | 0     |
| `bicycle`                  | Bicycle                  | 1       | 0     |
| `stationary-bike`          | Stationary bike          | 1       | 0     |
| `bike-trainer`             | Bike trainer             | 1       | 0     |
| `rowing-machine`           | Rowing machine           | 1       | 0     |
| `elliptical-trainer`       | Elliptical trainer       | 1       | 0     |
| `jump-rope`                | Jump rope                | 1       | 0     |
| `focus-mitts`              | Focus mitts              | 1       | 0     |
| `thai-pads`                | Thai pads                | 1       | 0     |
| `back-extension-bench`     | Back extension bench     | 1       | 0     |
| `leg-press-machine`        | Leg press machine        | 1       | 0     |
| `dip-station`              | Dip station              | 1       | 0     |
| `cable-station`            | Cable station            | 3       | 0     |
| `assisted-pull-up-machine` | Assisted pull-up machine | 1       | 0     |
| `lat-pulldown-machine`     | Lat pulldown machine     | 1       | 0     |

Dropped from the approved list, as no entry needs them: `leg-curl-machine`, `leg-extension-machine` and `stair-climber` (with the stairs coverage). Added at drafting: `adjustable-squat-stand`, `bike-trainer` and `thai-pads`.
