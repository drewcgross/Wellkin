# Baseline catalogue: pilot batch

Status: **draft, awaiting dip sample and human review** ([#262](https://github.com/drewcgross/Wellkin/issues/262)). Part of the [baseline catalogue](../baseline-catalogue.md).

The pilot sets the voice for the rest of the catalogue: 23 entries spanning every activity category, plus the equipment and families they use. The entries are in two files:

- [Strength](pilot-strength.md): 12 entries
- [Cardio, mobility, balance, sport and martial arts](pilot-other.md): 11 entries

## How the entries are written

- Every entry is written fresh by Wellkin from general knowledge, so its source is `wellkin`. No entry adapts text from wger CC0 records or ATP 7-22.02. Ruled-out sources were not opened.
- **Description**: 1–2 sentences, second person where it speaks to the user, no benefit, medical or injury claims.
- **Steps**: 2–6, only for discrete movements. Runs, swims, sports, styles and continuous drills have none.
- **Muscles**: each entry records its basis. _Agreed_ means 2+ references name the group primary. _Judged_ means 1 credible reference supports it and it fits the mechanics. Running, swimming, balance holds, sports and martial arts have none.
- **References checked** lists the fact references consulted for classification, never as text sources.

## Seed equipment

| Key                | Name             |
| ------------------ | ---------------- |
| `barbell`          | Barbell          |
| `squat-rack`       | Squat rack       |
| `dumbbells`        | Dumbbells        |
| `kettlebells`      | Kettlebells      |
| `bench`            | Bench            |
| `adjustable-bench` | Adjustable bench |
| `elevated-surface` | Elevated surface |
| `pull-up-bar`      | Pull-up bar      |
| `resistance-band`  | Resistance band  |
| `treadmill`        | Treadmill        |
| `pool`             | Pool             |
| `balance-pad`      | Balance pad      |
| `heavy-bag`        | Heavy bag        |
| `boxing-gloves`    | Boxing gloves    |

Imports are insert-only: an entry already stored is never updated. So every alternative an entry will ever accept is in the pilot now, even when no pilot entry needs it alone (Adjustable bench, for Incline push-up).

## Seed families

| Key                   | Name                | Pilot members                                        |
| --------------------- | ------------------- | ---------------------------------------------------- |
| `squats`              | Squats              | Barbell back squat, Goblet squat                     |
| `lunges`              | Lunges              | Dumbbell walking lunge, Reverse lunge                |
| `push-ups`            | Push-ups            | Push-up, Incline push-up                             |
| `pull-ups`            | Pull-ups            | Pull-up, Band-assisted pull-up                       |
| `planks`              | Planks              | Plank, Side plank                                    |
| `carries`             | Carries             | Farmer's carry, Suitcase carry                       |
| `running`             | Running             | Running, Treadmill running                           |
| `swimming-strokes`    | Swimming strokes    | Freestyle swimming, Breaststroke                     |
| `hamstring-stretches` | Hamstring stretches | Standing hamstring stretch, Seated hamstring stretch |
| `single-leg-balances` | Single-leg balances | Single-leg stand, Balance pad single-leg stand       |

## Changes from the approved list

- `heavy-bag` is named **Heavy bag work**, so the exercise doesn't share its name with the Heavy bag equipment item. The key is unchanged.
