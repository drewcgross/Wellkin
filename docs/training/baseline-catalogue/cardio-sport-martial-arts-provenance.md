# Baseline catalogue: cardio, sport and martial arts provenance

Provenance for the cardio, sport and martial arts entries of the [remaining entries](remaining.md) ([#276](https://github.com/drewcgross/Wellkin/issues/276)), approved and imported. The entries are in `modules/training/src/baseline/`: `cardio.ts`, `sport.ts` and `martial-arts.ts`. The drafts as reviewed: [1](https://github.com/drewcgross/Wellkin/blob/97a5bb3/docs/training/baseline-catalogue/cardio-sport-martial-arts-draft-1.md), [2](https://github.com/drewcgross/Wellkin/blob/97a5bb3/docs/training/baseline-catalogue/cardio-sport-martial-arts-draft-2.md).

One row per entry. The source is where the entry's text came from; references are fact references, consulted for classification only. "None opened" marks an entry whose references were flagged at review and left for a later check (decision 3 in [remaining.md](remaining.md)).

## Provenance

| Key                   | Source    | Muscle basis                                                                                    | References checked                                                                    |
| --------------------- | --------- | ----------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------- |
| `shuttle-run`         | `wellkin` | None: no consensus target                                                                       | ATP 7-22.02 (300 m shuttle run)                                                       |
| `walking`             | `wellkin` | None: no consensus target                                                                       | none opened                                                                           |
| `hiking`              | `wellkin` | None: no consensus target                                                                       | none opened                                                                           |
| `rucking`             | `wellkin` | None: no consensus target                                                                       | none opened                                                                           |
| `cycling`             | `wellkin` | None: no consensus target                                                                       | none opened                                                                           |
| `indoor-cycling`      | `wellkin` | None: no consensus target                                                                       | none opened                                                                           |
| `backstroke`          | `wellkin` | None: no consensus target                                                                       | World Aquatics Competition Regulations SW 6, USA Swimming rulebook (101.4.2)          |
| `indoor-rowing`       | `wellkin` | None: no consensus target                                                                       | World Rowing indoor rowing rules                                                      |
| `elliptical`          | `wellkin` | None: no consensus target                                                                       | none opened                                                                           |
| `jump-rope`           | `wellkin` | Primary agreed (ACE articles, MuscleWiki)                                                       | ACE articles, MuscleWiki                                                              |
| `jumping-jack`        | `wellkin` | None: one reference only (NASM: quadriceps, glutes)                                             | NASM                                                                                  |
| `mountain-climber`    | `wellkin` | No primary: no 2 references agree; secondary judged (Abdominals: MuscleWiki; Hip flexors: ExRx) | MuscleWiki, ExRx, ACE (lists hips, full body and thighs only), ATP 7-22.02            |
| `pickleball`          | `wellkin` | None: sport                                                                                     | USA Pickleball rules summary                                                          |
| `badminton`           | `wellkin` | None: sport                                                                                     | BWF Laws of Badminton                                                                 |
| `basketball`          | `wellkin` | None: sport                                                                                     | FIBA Official Basketball Rules                                                        |
| `soccer`              | `wellkin` | None: sport                                                                                     | IFAB Laws of the Game (The FA's copy)                                                 |
| `volleyball`          | `wellkin` | None: sport                                                                                     | FIVB Official Volleyball Rules                                                        |
| `golf`                | `wellkin` | None: sport                                                                                     | R&A and USGA Rules of Golf                                                            |
| `bouldering`          | `wellkin` | None: sport                                                                                     | IFSC rules                                                                            |
| `downhill-skiing`     | `wellkin` | None: sport                                                                                     | ISO 9462 (ANSI summary), FIS equipment specifications (searched; no definition found) |
| `kayaking`            | `wellkin` | None: sport                                                                                     | none opened                                                                           |
| `mixed-martial-arts`  | `wellkin` | None: style                                                                                     | ABC Unified Rules of MMA judging criteria, IMMAF amateur rules                        |
| `shotokan-karate`     | `wellkin` | None: style                                                                                     | JKA                                                                                   |
| `judo`                | `wellkin` | None: style                                                                                     | IJF Kodokan classification of judo techniques                                         |
| `brazilian-jiu-jitsu` | `wellkin` | None: style                                                                                     | IBJJF rules                                                                           |
| `kendo`               | `wellkin` | None: style                                                                                     | FIK Regulations of Kendo Shiai and Shinpan                                            |
| `shadowboxing`        | `wellkin` | None: drill                                                                                     | none opened                                                                           |
| `pad-work`            | `wellkin` | None: drill                                                                                     | none opened                                                                           |
| `boxing-sparring`     | `wellkin` | None: drill                                                                                     | none opened                                                                           |
| `sparring`            | `wellkin` | None: drill                                                                                     | WKF Kumite Competition Rules                                                          |
| `kata`                | `wellkin` | None: drill                                                                                     | WKF Kata Competition Rules                                                            |

## New equipment and families

Equipment and families these entries added to `modules/training/src/baseline/vocabulary.ts`. All Wellkin-authored.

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
