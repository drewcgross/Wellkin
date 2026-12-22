# Baseline catalogue: remaining entries

Status: **drafted, dip-sampled and reviewed once; awaiting final review** ([#276](https://github.com/drewcgross/Wellkin/issues/276)). Part of the [baseline catalogue](../baseline-catalogue.md).

The 113 entries after the [pilot](pilot.md) (110 from the approved list, 3 added at the first review), written to the pilot's rules ("How the entries are written"). Every source is `wellkin`; no entry adapts text, and no ruled-out source was opened. Nothing is imported yet.

## Drafts

| Group                       | Entries | Drafts                                                                                                                                                                                                   | Dip sample                                                                                                                                                                                    |
| --------------------------- | ------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Strength                    | 58      | [lower body](strength-lower-body-draft.md); upper body and core [1](strength-upper-body-and-core-draft-1.md), [2](strength-upper-body-and-core-draft-2.md), [3](strength-upper-body-and-core-draft-3.md) | [findings](strength-dip-sample.md), [entries](strength-dip-sample-entries.md), [search log](strength-dip-sample-search-log.md): 24 sampled                                                    |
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

Primary muscles recounted over all 137 entries (pilot code plus drafts), after the first review's re-check against other credible references and the [citation check](remaining-citation-check.md). The citation check found every paper real. It moved four primaries to secondary: side-to-side leg swing (abductors, adductors), chin-up (biceps), single-leg Romanian deadlift (glutes) and standing calf raise (calves). Those drafts' "Changes from the approved list" sections predate it.

The revision changed no field, laterality, load basis, distance scale or family, so those minimums hold as approved. The citation check left abductors, adductors and biceps primary only twice, so three entries were added at the first review: _Clamshell_ (abductors), _Side-lying hip adduction_ (adductors) and _Concentration curl_ (biceps, in the Curls family). Their check is in the [citation check](remaining-citation-check.md#coverage-entries-first-review).

Every muscle group is now primary at least 3 times over all 140 entries. Abductors, adductors, biceps, traps, forearms and neck sit at exactly 3. The clamshell's abductor primary rests on two papers from one lab. The dead hang's forearm primary rests on two hangboard (fingertip) studies, counted under the same-movement, different-implement rule.

## Review decisions

First review, 2026-12-22:

1. **Coverage gap**: re-check the demoted primaries against other credible references first ([rule in `pilot.md`](pilot.md#how-the-entries-are-written)); read ExRx and MuscleWiki in a browser only if that fails.
2. **ACE tags**: approved, except _Back_ counts as lower back only when the page places it at the spinal erectors. Otherwise it means the whole back (lats, rear delts and the spinal muscles together).
3. **Unread cardio references**: flagged for review, not blocking. The 10 entries with no opened reference are walking, hiking, rucking, cycling, indoor cycling, elliptical, kayaking, shadowboxing, pad work and boxing sparring. Several sports and styles have 1.
4. **Squat stands**: new item _Adjustable squat stand_. The barbell bench press needs it, because a fixed-height rack can't be used for benching. Squats and the overhead press accept a Squat rack or an Adjustable squat stand.
5. **Resistance band** stays one item: loop and long bands are interchangeable for most exercises, and the resistance rating is what matters.
6. **Balance and mobility movements** carry muscles when 2+ references agree (rule in `pilot.md`).
7. **Equipment calls**: accepted. A weighted vest for rucking may be allowed later, but isn't added now. MMA gloves are excluded from boxing sparring only; plain Sparring needs no equipment.
8. **Alternate names**: approved. They are Triangle push-up, Feet-elevated push-up, Barbell row, Triceps pressdown, Wall squat, Half-kneeling hip flexor stretch, Bound angle pose, Cat-camel, Lateral leg swing, Side-lying thoracic rotation and Lateral neck stretch.
9. **Chin-up**: lats primary and biceps secondary, confirmed by the human.
10. **Coverage entries**: Clamshell, Side-lying hip adduction and Concentration curl added.

After review: move the approved entries, equipment and families into `modules/training/src/baseline/`, trim these drafts to provenance rows, and update the coverage matrix.
