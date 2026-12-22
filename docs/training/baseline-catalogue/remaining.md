# Baseline catalogue: remaining entries

Status: **drafted and dip-sampled, awaiting human review** ([#276](https://github.com/drewcgross/Wellkin/issues/276)). Part of the [baseline catalogue](../baseline-catalogue.md).

The 110 entries after the [pilot](pilot.md), written to the pilot's rules ("How the entries are written"). Every source is `wellkin`; no entry adapts text, and no ruled-out source was opened. Nothing is imported yet.

## Drafts

| Group                       | Entries | Drafts                                                                                                                                                                                                   | Dip sample                                                                                                                                                                                    |
| --------------------------- | ------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Strength                    | 55      | [lower body](strength-lower-body-draft.md); upper body and core [1](strength-upper-body-and-core-draft-1.md), [2](strength-upper-body-and-core-draft-2.md), [3](strength-upper-body-and-core-draft-3.md) | [findings](strength-dip-sample.md), [entries](strength-dip-sample-entries.md), [search log](strength-dip-sample-search-log.md): 24 sampled                                                    |
| Cardio, sport, martial arts | 31      | [1](cardio-sport-martial-arts-draft-1.md), [2](cardio-sport-martial-arts-draft-2.md)                                                                                                                     | [findings](cardio-sport-martial-arts-dip-sample.md), [entries](cardio-sport-martial-arts-dip-sample-entries.md), [search log](cardio-sport-martial-arts-dip-sample-search-log.md): 22 sampled |
| Mobility, balance           | 24      | [1](mobility-balance-draft-1.md), [2](mobility-balance-draft-2.md)                                                                                                                                       | [findings](mobility-balance-dip-sample.md), [entries](mobility-balance-dip-sample-entries.md), [search log](mobility-balance-dip-sample-search-log.md): all 24 sampled                        |

Each draft's first file ends with its new equipment and families, and its changes from the approved list.

## Dip sample: what was revised

No verbatim or close-tracking match in any group (121 exact-phrase searches). Systemic findings, all applied to every entry, not only the sampled ones:

- **References checked named references nobody read** (must fix, all three groups). Each entry now lists only references actually read. Only #247's set (ExRx, NASM, ACE, NSCA, MuscleWiki, ATP 7-22.02, governing bodies) counts toward _agreed_; other sources are marked "also consulted, not counted". Every primary without 2 agreeing references moved to secondary (judged) or was left out.
- **Descriptions**: gerunds rewritten as noun phrases; text that followed a reference's wording rewritten (diamond push-up, tree pose, burpee).
- **Repeated phrasing** varied across groups and against the pilot.
- **Names**: `jump-rope` is _Rope jumping_ (it shared the equipment's name); `single-leg-reach` is `single-leg-hinge-reach`.
- **Equipment widened** while insert-only import still allows it: hip thrust and single-arm row accept Elevated surface; lat pulldown accepts Cable station; indoor cycling accepts a Bike trainer; pad work accepts Thai pads.
- **Safety wording**: side-lying leg raise stops when the hip tips; neck extension doesn't go past neutral.

## Coverage after revision

Primary muscles recounted over all 137 entries (pilot code plus drafts). The revision changed no field, laterality, load basis, distance scale or family, so those minimums hold as approved. Muscle groups primary fewer than 3 times:

| Group     | Primary | Approved list |
| --------- | ------- | ------------- |
| adductors | 1       | 4             |
| abductors | 2       | 3             |
| biceps    | 2       | 3             |
| forearms  | 2       | 3             |
| traps     | 2       | 3             |

Neck, upper back and hip flexors sit at exactly 3.

## For the human

1. **Coverage gap** (blocks "the coverage matrix is fully met"). Many demotions come from references that couldn't be read, not from references that disagree: ExRx and MuscleWiki refuse automated fetches, and the shared web-search budget ran out. The upper-body drafter read them with curl; the lower-body drafter couldn't. Options:
   - read ExRx and MuscleWiki in a browser for the demoted entries (step-up, single-leg RDL, kettlebell swing, back extension, standing calf raise, chin-up, upright row, dead hang, sumo squat, Copenhagen plank, the leg swings);
   - accept credible references outside #247's set (Human Kinetics, for example), decided once and recorded in `pilot.md`;
   - add entries as a list change: side-lying hip adduction, clamshell or standing hip abduction, concentration or incline curl, wrist curl, prone Y raise or rack pull.
2. **ACE counting**: ACE tags body parts, not muscles. The drafts count "Butt/Hips" as glutes and "Back" as lower back, and "Legs - Thighs" only alongside another reference naming the muscle. Approve or change.
3. **Unread references in cardio**: 10 entries list none opened (walking, hiking, rucking, cycling, indoor cycling, elliptical, kayaking, shadowboxing, pad work, boxing sparring), and several sports and styles have 1.
4. **Bench press**: equipment stays Barbell + Bench or Adjustable bench; the steps start with the bar at arm's length. The dip sample recommends a Squat rack need.
5. **Resistance band** covers loop and long bands, so a mini-band owner reads Compatible for the band-assisted pull-up and Pallof press. A separate Loop band item for the lateral walk is the alternative.
6. **Muscles on balance movements**: balance pad squat and single-leg hinge reach are movements, not holds. Should they carry muscles when references agree? A rule for `pilot.md`.
7. **Equipment calls for good**: `stair-climber` dropped (no entry used it; #247's stairs coverage goes with it); rucking accepts a backpack, not a weighted vest; couch stretch excludes the wall version; boxing sparring needs boxing gloves only.
8. **Alternate names added** (real synonyms, can't be added after import): Triangle push-up, Feet-elevated push-up, Barbell row, Triceps pressdown, Wall squat, Half-kneeling hip flexor stretch, Bound angle pose, Cat-camel, Lateral leg swing, Side-lying thoracic rotation, Lateral neck stretch.

After review: move the approved entries, equipment and families into `modules/training/src/baseline/`, trim these drafts to provenance rows, and update the coverage matrix.
