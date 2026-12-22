# Baseline catalogue: pilot batch

Status: **draft, awaiting dip sample and human review** ([#262](https://github.com/drewcgross/Wellkin/issues/262)). Part of the [baseline catalogue](../baseline-catalogue.md).

The pilot sets the voice for the rest of the catalogue: 27 entries spanning every activity category, plus the equipment and families they use. The entries are in two files:

- [Strength](pilot-strength.md): 16 entries
- [Cardio, mobility, balance, sport and martial arts](pilot-other.md): 11 entries

## How the entries are written

- Every entry is written fresh by Wellkin from general knowledge, so its source is `wellkin`. No entry adapts text from wger CC0 records or ATP 7-22.02. Ruled-out sources were not opened.
- **Description**: 1–2 sentences, always a noun phrase naming what the exercise is ("A squat with…", "A run on…"). Domain knowledge only: never how to record it. No benefit, medical or injury claims.
- **Reps in reserve**: every strength entry that records Repetitions also records Reps in reserve.
- **Unilateral distance and duration**: like repetitions and holds, they count per side. A unilateral carry records one side's distance.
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
| `mma-gloves`       | MMA gloves       |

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
| `curls`               | Curls               | Dumbbell curl, Hammer curl                           |
| `shoulder-raises`     | Shoulder raises     | Dumbbell lateral raise, Dumbbell front raise         |
| `running`             | Running             | Running, Treadmill running                           |
| `swimming`            | Swimming            | Freestyle swimming, Breaststroke                     |
| `hamstring-stretches` | Hamstring stretches | Standing hamstring stretch, Seated hamstring stretch |
| `single-leg-balances` | Single-leg balances | Single-leg stand, Balance pad single-leg stand       |

## Changes from the approved list

- `heavy-bag` is named **Heavy bag work**, so the exercise doesn't share its name with the Heavy bag equipment item. The key is unchanged.
- **MMA gloves** joins the equipment, as an alternative to boxing gloves for heavy bag work (and pad work in batch 2).
- **Dumbbell walking lunge** needs dumbbells only: its name says dumbbell, so it doesn't accept kettlebells. The same applies to Dumbbell Bulgarian split squat in batch 1.

- **Arm and shoulder entries** join the pilot at review: Dumbbell curl, Hammer curl, Dumbbell lateral raise and Dumbbell front raise, with the Curls and Shoulder raises families. Dumbbell front raise is new to the list.

## Dip sample

[Findings](pilot-dip-sample.md). Revisions made for them: triceps moved to secondary on both push-ups; descriptions rewritten as noun phrases with no recording guidance; the rules above for reps in reserve and unilateral distance; MMA gloves; dumbbells only on the walking lunge; Hands-elevated push-up as an alternate name; Run dropped as an alternate name of Running; squat depth to "about parallel, or as deep as you can control"; muscle lists head to foot; repeated phrasing varied; and the tennis, boxing, heavy bag and standing hamstring stretch fixes. Noted, not changed: farmer's handles and trap bars aren't accepted for carries (dumbbells and kettlebells only), and a balance pad means a purpose-made pad.
