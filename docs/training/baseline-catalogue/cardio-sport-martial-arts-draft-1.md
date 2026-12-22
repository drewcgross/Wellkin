# Batch 2 drafts: cardio, sport and martial arts (1 of 2)

Drafts, part of the [baseline catalogue](../baseline-catalogue.md), issue [#276](https://github.com/drewcgross/Wellkin/issues/276). Source for every entry: `wellkin` unless stated. "References checked" lists only references actually opened; "none opened" means the entry still needs its references checked.

## Cardio

### `shuttle-run`: Shuttle run

- **Activity**: Cardio · **Family**: none
- **Equipment**: None
- **Records**: Repetitions, Duration, Distance · **Movement**: Bilateral · **Distance**: short (m, yd)
- **Muscles**: none
- **Muscle basis**: None: no consensus target
- **Source**: `wellkin` · **References checked**: ATP 7-22.02 (300 m shuttle run)
- **Description**: Repeated sprints between two lines a set distance apart, turning sharply at each line to head back.

### `walking`: Walking

- **Activity**: Cardio · **Family**: Walking
- **Equipment**: None
- **Records**: Duration, Distance · **Movement**: Bilateral · **Distance**: long (km, mi)
- **Muscles**: none
- **Muscle basis**: None: no consensus target
- **Source**: `wellkin` · **References checked**: none opened
- **Description**: A walk at an everyday pace, anywhere from an easy stroll to a brisk stride.

### `hiking`: Hiking

- **Activity**: Cardio · **Family**: Walking
- **Equipment**: None
- **Records**: Duration, Distance · **Movement**: Bilateral · **Distance**: long (km, mi)
- **Muscles**: none
- **Muscle basis**: None: no consensus target
- **Source**: `wellkin` · **References checked**: none opened
- **Description**: A walk through hills or countryside, over rough ground where the route climbs and descends.

### `rucking`: Rucking

- **Also called**: Ruck march, Foot march
- **Activity**: Cardio · **Family**: Walking
- **Equipment**: Weighted backpack
- **Records**: Load, Duration, Distance · **Movement**: Bilateral · **Load recorded**: Total · **Distance**: long (km, mi)
- **Muscles**: none
- **Muscle basis**: None: no consensus target
- **Source**: `wellkin` · **References checked**: none opened
- **Description**: A steady march with a loaded pack carried on your back.

### `cycling`: Cycling

- **Activity**: Cardio · **Family**: Cycling
- **Equipment**: Bicycle
- **Records**: Duration, Distance · **Movement**: Bilateral · **Distance**: long (km, mi)
- **Muscles**: none
- **Muscle basis**: None: no consensus target
- **Source**: `wellkin` · **References checked**: none opened
- **Description**: An outdoor ride on a bicycle, whether on the road or off it.

### `indoor-cycling`: Indoor cycling

- **Also called**: Stationary cycling
- **Activity**: Cardio · **Family**: Cycling
- **Equipment**: Stationary bike or Bike trainer
- **Records**: Setting, Duration, Distance · **Movement**: Bilateral · **Distance**: long (km, mi)
- **Muscles**: none
- **Muscle basis**: None: no consensus target
- **Source**: `wellkin` · **References checked**: none opened
- **Description**: A ride indoors on a bike that stays in place, either a stationary bike or a bicycle mounted on a trainer, against adjustable resistance.

### `backstroke`: Backstroke

- **Activity**: Cardio · **Family**: Swimming
- **Equipment**: Pool
- **Records**: Duration, Distance · **Movement**: Bilateral · **Distance**: short (m, yd)
- **Muscles**: none
- **Muscle basis**: None: no consensus target
- **Source**: `wellkin` · **References checked**: World Aquatics Competition Regulations SW 6, USA Swimming rulebook (101.4.2)
- **Description**: A stroke swum face up, with the arms windmilling overhead one after the other and a flutter kick, so your face stays clear of the water.

### `indoor-rowing`: Indoor rowing

- **Also called**: Erg
- **Activity**: Cardio · **Family**: none
- **Equipment**: Rowing machine
- **Records**: Setting, Duration, Distance · **Movement**: Bilateral · **Distance**: short (m, yd)
- **Muscles**: none
- **Muscle basis**: None: no consensus target
- **Source**: `wellkin` · **References checked**: World Rowing indoor rowing rules
- **Description**: A row on a machine with a sliding seat and a handle on a chain or strap, each stroke driven by the legs and finished with a pull of the arms.

### `elliptical`: Elliptical

- **Activity**: Cardio · **Family**: none
- **Equipment**: Elliptical trainer
- **Records**: Setting, Duration · **Movement**: Bilateral
- **Muscles**: none
- **Muscle basis**: None: no consensus target
- **Source**: `wellkin` · **References checked**: none opened
- **Description**: A striding motion on an elliptical trainer, whose footplates travel in a smooth oval without your feet leaving them, often with handles that move with the legs.

### `jump-rope`: Rope jumping

- **Also called**: Skipping
- **Activity**: Cardio · **Family**: none
- **Equipment**: Jump rope
- **Records**: Repetitions, Duration · **Movement**: Bilateral
- **Primary**: Calves · **Secondary**: none
- **Muscle basis**: Primary agreed (ACE articles, MuscleWiki)
- **Source**: `wellkin` · **References checked**: ACE articles, MuscleWiki
- **Description**: Continuous small jumps over a rope you turn from the wrists, passing it under your feet and back over your head, with feet together or in a light running step.

### `jumping-jack`: Jumping jack

- **Also called**: Star jump
- **Activity**: Cardio · **Family**: none
- **Equipment**: None
- **Records**: Repetitions, Duration · **Movement**: Bilateral
- **Muscles**: none
- **Muscle basis**: None: one reference only (NASM: quadriceps, glutes)
- **Source**: `wellkin` · **References checked**: NASM
- **Description**: A jump from feet together to feet wide and back again, with the arms sweeping up overhead and down in time.
- **Steps**:
  1. Stand tall with your feet together and arms by your sides.
  2. Jump your feet out past hip width as your arms swing up to meet overhead.
  3. Jump your feet back together as your arms come down to your sides.

### `mountain-climber`: Mountain climber

- **Activity**: Cardio · **Family**: none
- **Equipment**: None
- **Records**: Repetitions, Duration · **Movement**: Alternating
- **Primary**: none · **Secondary**: Abdominals, Hip flexors
- **Muscle basis**: No primary: no 2 references agree; secondary judged (Abdominals: MuscleWiki; Hip flexors: ExRx)
- **Source**: `wellkin` · **References checked**: MuscleWiki, ExRx, ACE (lists hips, full body and thighs only), ATP 7-22.02
- **Description**: A drill from a high plank, drawing one knee and then the other toward your chest in quick succession.
- **Steps**:
  1. Set up in a high plank, hands below your shoulders and legs extended behind you.
  2. Bring one knee in toward your chest without letting your hips rise.
  3. Send that foot back as the other knee comes in.
  4. Keep trading legs at a steady rhythm.

## New equipment and families

Equipment and families these drafts need that `modules/training/src/baseline/vocabulary.ts` doesn't have yet. All Wellkin-authored.

| Kind      | Key                  | Name               | Used by                        |
| --------- | -------------------- | ------------------ | ------------------------------ |
| Equipment | `weighted-backpack`  | Weighted backpack  | `rucking`                      |
| Equipment | `bicycle`            | Bicycle            | `cycling`                      |
| Equipment | `stationary-bike`    | Stationary bike    | `indoor-cycling`               |
| Equipment | `bike-trainer`       | Bike trainer       | `indoor-cycling` (alternative) |
| Equipment | `rowing-machine`     | Rowing machine     | `indoor-rowing`                |
| Equipment | `elliptical-trainer` | Elliptical trainer | `elliptical`                   |
| Equipment | `jump-rope`          | Jump rope          | `jump-rope`                    |
| Equipment | `focus-mitts`        | Focus mitts        | `pad-work`                     |
| Equipment | `thai-pads`          | Thai pads          | `pad-work` (alternative)       |
| Family    | `walking`            | Walking            | `walking`, `hiking`, `rucking` |
| Family    | `cycling`            | Cycling            | `cycling`, `indoor-cycling`    |
| Family    | `sparring`           | Sparring           | `boxing-sparring`, `sparring`  |

## Changes from the approved list

- **Bike trainer** joins the equipment as an alternative for `indoor-cycling`: riding your own bicycle on a trainer is as common as a stationary bike, and an insert-only import can't add the alternative later. A requirement can't say "Stationary bike, or Bike trainer + Bicycle", so the trainer is accepted alone, on the assumption that nobody has a trainer without a bicycle to put on it.
- **Thai pads** joins the equipment as an alternative to focus mitts for `pad-work`: the name is generic, and kicking pad work (MMA, kickboxing) is common. Same reasoning as MMA gloves for heavy bag work.
- **`stair-climber`** is dropped from the equipment, since no entry uses it. With it goes the stairs coverage #247 lists under Cardio.
- **`jump-rope`** is named **Rope jumping**, so the exercise doesn't share its name with the Jump rope equipment item (as with Heavy bag work). The key is unchanged; Skipping stays an alternate name.
- **Muscles on `mountain-climber`**: the list had none. No primary, as no 2 references agree; Abdominals and Hip flexors are secondary (judged).
- **Rope jumping** keeps Calves primary: ACE articles and MuscleWiki agree.
- **Jumping jack** keeps no muscles: only NASM names primaries.
- **`kata` fields** are Repetitions, Duration (catalogue order), not the list's "D R".
