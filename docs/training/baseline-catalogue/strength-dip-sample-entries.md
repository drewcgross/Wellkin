# Strength: dip sample entry findings

Part of the [dip sample findings](strength-dip-sample.md). Checks: 1 verbatim, 2 description and steps, 3 muscles and basis, 4 equipment, 5 naming and copy, 6 fields (#238).

## Reference check

Primaries read live, 2026-12-22. MW is MuscleWiki. "Unverified" means the claimed reference couldn't be read before the search budget ran out.

| Entry                     | Primary claimed    | Read live                                          | Holds          |
| ------------------------- | ------------------ | -------------------------------------------------- | -------------- |
| `sumo-squat`              | Glutes             | MW, ACE (Butt)                                     | Yes            |
| `sumo-squat`              | Adductors          | MW: no; ACE: no; ExRx: no page                     | No (S1)        |
| `sumo-squat`              | Quadriceps         | MW secondary; ACE, ExRx unverified                 | Unverified     |
| `barbell-deadlift`        | Lower back         | ExRx target, MW                                    | Yes            |
| `barbell-deadlift`        | Glutes, Hamstrings | NASM, MW (ExRx: hamstrings synergist)              | Yes            |
| `barbell-hip-thrust`      | Glutes             | ExRx target, MW                                    | Yes            |
| `back-extension`          | Lower back         | ExRx target; ACE, MW unverified                    | Unverified     |
| `superman`                | Lower back         | ExRx target, ACE (Back)                            | Yes            |
| `leg-press`               | Glutes, Quadriceps | NASM, MW; ExRx glutes target                       | Yes            |
| `single-leg-calf-raise`   | Calves             | ExRx target, MW                                    | Yes            |
| `barbell-bench-press`     | Chest              | ExRx target, MW                                    | Yes            |
| `diamond-push-up`         | Triceps            | ExRx target, MW                                    | Yes            |
| `dumbbell-upright-row`    | Shoulders          | ExRx target, MW                                    | Yes            |
| `dumbbell-upright-row`    | Traps              | ExRx stabiliser, MW secondary; no ACE or NASM page | No (S1)        |
| `face-pull`               | Shoulders          | NASM, MW, ExRx (rope rear delt row)                | Yes            |
| `face-pull`               | Upper back         | NASM only                                          | No (S1)        |
| `chin-up`                 | Lats               | ExRx target, MW                                    | Yes            |
| `chin-up`                 | Biceps             | ACE only; ExRx stabiliser, MW secondary            | No (S1)        |
| `lat-pulldown`            | Lats               | ExRx target, MW, ACE                               | Yes            |
| `single-arm-dumbbell-row` | Upper back, Lats   | MW; ExRx "Back, General" target, lats synergist    | Yes            |
| `barbell-curl`            | Biceps             | ExRx target, NASM, MW                              | Yes            |
| `barbell-shrug`           | Traps              | ExRx target, MW, ACE (Back)                        | Yes            |
| `neck-flexion`            | Neck               | ExRx target (SCM), ACE (Neck)                      | Yes            |
| `neck-extension`          | Neck               | ExRx target (splenius), ACE (Neck)                 | Yes            |
| `copenhagen-plank`        | Adductors          | NSCA, MW unreachable                               | Unverified     |
| `hanging-knee-raise`      | Abdominals         | MW; ExRx stabiliser; ACE, NASM unverified          | Unverified     |
| `hanging-knee-raise`      | Hip flexors        | ExRx target; ACE unverified                        | Unverified     |
| `bird-dog`                | Lower back         | NASM, ExRx target                                  | Yes            |
| `dead-hang`               | Forearms           | MW; no ExRx dead hang page found                   | Unverified, S2 |
| `banded-lateral-walk`     | Abductors          | ACE, NASM unverified                               | Unverified, S2 |
| `side-lying-leg-raise`    | Abductors          | ExRx target, ACE                                   | Yes            |

## Findings

| Key                       | Check | Finding                                                                               | Severity   | Suggested fix                                                    |
| ------------------------- | ----- | ------------------------------------------------------------------------------------- | ---------- | ---------------------------------------------------------------- |
| `dumbbell-upright-row`    | 3     | Traps primary fails; note names ACE and NASM, which have no page (S1). Traps 3 → 2.   | must fix   | Traps to secondary; add a traps entry (S2).                      |
| `chin-up`                 | 3     | Biceps primary on ACE only; note's "ExRx synergist" is wrong (S1). Biceps 3 → 2.      | must fix   | Biceps to secondary; add a biceps entry (S2).                    |
| `sumo-squat`              | 3     | Adductors primary not supported by any reference read (S1). Adductors 3 → 2.          | must fix   | Find 2 references or demote; add an adductor entry (S2).         |
| `banded-lateral-walk`     | 3     | 1 of only 2 abductor primaries; neither cited reference read.                         | must fix   | Verify; add an abductor entry (S2).                              |
| `face-pull`               | 3     | Upper back primary on NASM only (S1). Upper back 5 → 4, still clear.                  | should fix | Upper back to secondary, judged.                                 |
| `dead-hang`               | 3     | Forearms on MW only so far; forearms at 3.                                            | should fix | Find a second reference before import.                           |
| `hanging-knee-raise`      | 3     | ACE and NASM claims unverified; ExRx names abdominals stabiliser only.                | should fix | Re-read ACE and NASM; demote if they don't agree.                |
| `barbell-bench-press`     | 2, 4  | Steps use uprights the Bench need doesn't guarantee (S4).                             | should fix | Add Squat rack need, or reword steps.                            |
| `lat-pulldown`            | 4     | Machine only; cable station with high pulley excluded (S4).                           | should fix | Add Cable station alternative; thigh-pad step "if there is one". |
| `single-arm-dumbbell-row` | 4     | No Elevated surface alternative (S4).                                                 | should fix | Bench or Adjustable bench or Elevated surface.                   |
| `banded-lateral-walk`     | 4, 6  | Needs a loop band, shares one Resistance band item (S4). One repetition is undefined. | should fix | Loop band item; say a repetition is one step each way.           |
| `diamond-push-up`         | 1, 2  | Description and step 3 track MuscleWiki wording (S5).                                 | should fix | Reword both.                                                     |
| `side-lying-leg-raise`    | 2     | "As high as it goes" invites the over-raise ACE warns against (S6).                   | should fix | "Lift it until your hip starts to tip back."                     |
| `neck-extension`          | 2     | "Or a little beyond" adds loaded hyperextension (S6).                                 | should fix | End at "lines up with your back".                                |
| `barbell-hip-thrust`      | 1, 4  | Step 1 follows ExRx's setup order (S5); no Elevated surface alternative (S4).         | note       | Reword lightly; add Elevated surface.                            |
| `superman`                | 3     | ExRx supports the primary but isn't in References checked.                            | note       | Add ExRx.                                                        |
| `bird-dog`                | 3     | Abdominals primary on NASM and MW, listed secondary (S7).                             | note       | Optional: promote.                                               |
| Others                    | 1–6   | No findings beyond the systemic ones (list below).                                    | –          | –                                                                |

Others: `barbell-deadlift`, `back-extension`, `leg-press`, `single-leg-calf-raise`, `barbell-curl`, `barbell-shrug`, `neck-flexion`, `copenhagen-plank`.

Checks passed across the sample: fields in catalogue order. Every entry recording Repetitions also records RIR. Load basis is total for one-implement entries (`sumo-squat`, `single-arm-dumbbell-row`) and per implement for two. Unilateral and alternating entries match #238 (`copenhagen-plank` hold per side; `bird-dog` alternating). Descriptions are 1–2 sentence noun phrases with no recording guidance; steps 3–6. Muscles head to foot. Names sentence case; alternate names are real synonyms. New equipment items (leg press machine, back extension bench, dip station, cable station, lat pulldown machine, assisted pull-up machine) are named, not unknown (decision 10).
