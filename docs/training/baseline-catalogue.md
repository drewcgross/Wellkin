# Baseline catalogue

Status: **proposal, awaiting approval** ([#262](https://github.com/drewcgross/Wellkin/issues/262)). This is the proposed entry list and coverage matrix. Nothing is drafted until they are approved.

The baseline catalogue is the system data Training ships: activity categories, families, equipment and exercises, imported on every migrate (`modules/training/src/baseline/catalogue.ts`). The rules come from [Wellkin licence and catalogue source reuse](https://github.com/drewcgross/Wellkin/issues/245) and [Baseline catalogue scope and authoring rules](https://github.com/drewcgross/Wellkin/issues/247).

## Proposed list

One file per authoring batch from #247:

- [Strength](baseline-catalogue/strength.md)
- [Cardio, sport and martial arts](baseline-catalogue/cardio-sport-martial-arts.md)
- [Mobility and balance](baseline-catalogue/mobility-balance.md)

## How the list was built

1. **Coverage first.** Every performance field, laterality, load basis, distance scale and equipment state appears at least 2×. Every muscle group is primary at least 3×, and every family has at least 2 members. The matrix below is counted from the list, not by hand.
2. **Common exercises within it.** Frequency signals are ATP 7-22.02 (marked per entry) and general prevalence. The user's training logs aren't in the repo, so they haven't been used yet.
3. **Pilot.** The ★ entries are the pilot batch: 23 entries in every category. Every family they use has 2 pilot members, so the pilot import passes the validation test by itself.

Muscles here are provisional. Drafting keeps a primary only when 2+ references agree.

## Questions before approval

1. **Path**: is `docs/training/baseline-catalogue.md` right? The repo's 5,000-token file limit means the lists, and later the drafts, go in `docs/training/baseline-catalogue/`, one file per batch.
2. **Training logs**: where are they? They would reorder or swap common entries, not change coverage.
3. **Sparring**: drills must state real equipment. As proposed, _Sparring_ needs boxing gloves, which makes it striking sparring. Judo randori and BJJ rolling are recorded at style level.
4. **Mass-noun families**: _Running_, _Walking_ and _Cycling_ break the "family names plural" rule, but "Runs" and "Rides" read badly. Keep them?
5. **Count**: 129 entries (strength 66) against ~120. Each one fills the matrix or is a common staple. Trim further?
6. **Equipment edges**: _Pool_ is equipment. Walls, floors and doorways are not, so entries that only need those state _none_. _Bench_ and _Adjustable bench_ are separate items: flat-bench entries accept either one, and incline entries need the adjustable bench.
7. **Chin-up** is its own exercise in the _Pull-ups_ family, not an alternate name for Pull-up as in the dev seed, because the grip changes the movement.

## Coverage matrix

Counted over all 129 proposed entries; the pilot column counts the 23 pilot entries. ✗ marks a gap.

### Activity categories

| Category     | Target               | Entries | Pilot |
| ------------ | -------------------- | ------- | ----- |
| Strength     | ~60                  | 66      | 12    |
| Cardio       | ~15                  | 16      | 4     |
| Mobility     | ~20                  | 20      | 2     |
| Balance      | ~6                   | 6       | 2     |
| Sport        | ~10                  | 10      | 1     |
| Martial arts | 6 styles + ~5 drills | 11      | 2     |

### Performance fields (min 2)

| Field           | Entries | Pilot |
| --------------- | ------- | ----- |
| Repetitions     | 73      | 8     |
| Load            | 41      | 6     |
| Assistance      | 2       | 1     |
| Setting         | 8       | 2     |
| Hold            | 24      | 6     |
| Duration        | 40      | 9     |
| Distance        | 16      | 6     |
| Reps in reserve | 39      | 6     |

### Laterality (min 2)

| Laterality  | Entries | Pilot |
| ----------- | ------- | ----- |
| Bilateral   | 98      | 17    |
| Unilateral  | 25      | 4     |
| Alternating | 6       | 2     |

### Load basis (min 2, entries with Load)

| Load basis    | Entries | Pilot |
| ------------- | ------- | ----- |
| Total         | 30      | 4     |
| Per implement | 11      | 2     |

### Distance scale (min 2, entries with Distance)

| Scale        | Entries | Pilot |
| ------------ | ------- | ----- |
| Short (m/yd) | 8       | 4     |
| Long (km/mi) | 8       | 2     |

### Equipment requirement (min 2)

| State                                        | Entries | Pilot |
| -------------------------------------------- | ------- | ----- |
| None                                         | 47      | 8     |
| Needs listed                                 | 66      | 13    |
| …with alternatives in a need                 | 18      | 5     |
| …with 2+ needs together                      | 11      | 3     |
| Unknown (sport and martial-arts styles only) | 16      | 2     |

### Muscle groups as primary (min 3)

| Muscle group | Primary | Pilot |
| ------------ | ------- | ----- |
| neck         | 3       | 0     |
| traps        | 3       | 1     |
| shoulders    | 8       | 0     |
| chest        | 7       | 2     |
| biceps       | 4       | 0     |
| triceps      | 12      | 2     |
| forearms     | 4       | 2     |
| abdominals   | 7       | 1     |
| obliques     | 4       | 2     |
| upper-back   | 6       | 0     |
| lats         | 9       | 2     |
| lower-back   | 6       | 0     |
| glutes       | 19      | 4     |
| hip-flexors  | 6       | 0     |
| abductors    | 3       | 0     |
| adductors    | 4       | 0     |
| quadriceps   | 11      | 4     |
| hamstrings   | 11      | 2     |
| calves       | 5       | 0     |

### Families (min 2 members)

| Key                    | Family               | Members | Pilot |
| ---------------------- | -------------------- | ------- | ----- |
| `squats`               | Squats               | 4       | 2     |
| `lunges`               | Lunges               | 3       | 2     |
| `deadlifts`            | Deadlifts            | 4       | 0     |
| `bridges`              | Bridges              | 2       | 0     |
| `back-extensions`      | Back extensions      | 2       | 0     |
| `calf-raises`          | Calf raises          | 2       | 0     |
| `bench-presses`        | Bench presses        | 3       | 0     |
| `push-ups`             | Push-ups             | 3       | 2     |
| `dips`                 | Dips                 | 2       | 0     |
| `overhead-presses`     | Overhead presses     | 2       | 0     |
| `pull-ups`             | Pull-ups             | 4       | 2     |
| `rows`                 | Rows                 | 3       | 0     |
| `curls`                | Curls                | 3       | 0     |
| `triceps-extensions`   | Triceps extensions   | 2       | 0     |
| `shrugs`               | Shrugs               | 2       | 0     |
| `planks`               | Planks               | 3       | 2     |
| `crunches`             | Crunches             | 2       | 0     |
| `leg-raises`           | Leg raises           | 2       | 0     |
| `carries`              | Carries              | 2       | 2     |
| `running`              | Running              | 2       | 2     |
| `walking`              | Walking              | 3       | 0     |
| `cycling`              | Cycling              | 2       | 0     |
| `swimming-strokes`     | Swimming strokes     | 3       | 2     |
| `hamstring-stretches`  | Hamstring stretches  | 2       | 2     |
| `quadriceps-stretches` | Quadriceps stretches | 2       | 0     |
| `leg-swings`           | Leg swings           | 2       | 0     |
| `single-leg-balances`  | Single-leg balances  | 3       | 2     |

### Equipment items

| Key                        | Item                     | Entries | Pilot |
| -------------------------- | ------------------------ | ------- | ----- |
| `barbell`                  | Barbell                  | 9       | 1     |
| `dumbbells`                | Dumbbells                | 17      | 4     |
| `kettlebells`              | Kettlebells              | 8       | 4     |
| `squat-rack`               | Squat rack               | 2       | 1     |
| `bench`                    | Bench                    | 12      | 1     |
| `adjustable-bench`         | Adjustable bench         | 7       | 0     |
| `pull-up-bar`              | Pull-up bar              | 5       | 2     |
| `dip-station`              | Dip station              | 1       | 0     |
| `cable-station`            | Cable station            | 3       | 0     |
| `lat-pulldown-machine`     | Lat pulldown machine     | 1       | 0     |
| `leg-press-machine`        | Leg press machine        | 1       | 0     |
| `leg-curl-machine`         | Leg curl machine         | 1       | 0     |
| `leg-extension-machine`    | Leg extension machine    | 0       | 0     |
| `assisted-pull-up-machine` | Assisted pull-up machine | 1       | 0     |
| `back-extension-bench`     | Back extension bench     | 1       | 0     |
| `resistance-band`          | Resistance band          | 4       | 1     |
| `elevated-surface`         | Elevated surface         | 6       | 1     |
| `weighted-backpack`        | Weighted backpack        | 1       | 0     |
| `jump-rope`                | Jump rope                | 1       | 0     |
| `treadmill`                | Treadmill                | 1       | 1     |
| `bicycle`                  | Bicycle                  | 1       | 0     |
| `stationary-bike`          | Stationary bike          | 1       | 0     |
| `rowing-machine`           | Rowing machine           | 1       | 0     |
| `elliptical-trainer`       | Elliptical trainer       | 1       | 0     |
| `stair-climber`            | Stair climber            | 0       | 0     |
| `pool`                     | Pool                     | 3       | 2     |
| `balance-pad`              | Balance pad              | 2       | 1     |
| `heavy-bag`                | Heavy bag                | 1       | 1     |
| `boxing-gloves`            | Boxing gloves            | 3       | 1     |
| `focus-mitts`              | Focus mitts              | 1       | 0     |
