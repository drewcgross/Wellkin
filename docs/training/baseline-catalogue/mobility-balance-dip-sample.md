# Mobility and balance: dip sample findings

- **Date**: 2026-12-22
- **Reviewer**: separate research agent (not the author)
- **Batch**: mobility and balance drafts, [part 1](https://github.com/drewcgross/Wellkin/blob/97a5bb3/docs/training/baseline-catalogue/mobility-balance-draft-1.md) and [part 2](https://github.com/drewcgross/Wellkin/blob/97a5bb3/docs/training/baseline-catalogue/mobility-balance-draft-2.md): 24 entries (20 mobility, 4 balance) and 2 new families. Issue [#276](https://github.com/drewcgross/Wellkin/issues/276).
- **Sample**: all 24 entries (the group is under the 20 minimum plus margin, so the whole group). No entry is adapted (`wger-cc0:` or `us-army-atp-7-22.02:`); every source is `wellkin`.
  - Mobility: `kneeling-hip-flexor-stretch`, `standing-quadriceps-stretch`, `couch-stretch`, `standing-calf-stretch`, `butterfly-stretch`, `pigeon-pose`, `downward-facing-dog`, `warrior-ii-pose`, `triangle-pose`, `childs-pose`, `cobra-pose`, `cat-cow`, `worlds-greatest-stretch`, `front-to-back-leg-swing`, `side-to-side-leg-swing`, `arm-circles`, `cross-body-shoulder-stretch`, `overhead-triceps-stretch`, `open-book-stretch`, `neck-side-stretch`
  - Balance: `tree-pose`, `single-leg-reach`, `balance-pad-squat`, `heel-to-toe-walk`
- **Method**: checklist from #245 point 6 and #247 (review checklist additions, entry content and naming, sourcing and confidence), field semantics from #238, equipment semantics from #239. Wording checked against `pilot.md` ("How the entries are written"), the decisions in `baseline-catalogue.md`, `GLOSSARY.md` (Training), `COPY_VOICE.md`, and the imported pilot entries in `modules/training/src/baseline/mobility.ts` and `balance.ts`. Verbatim check: quoted exact-phrase web search on the 2 most distinctive sentences of each entry, 48 queries. Ruled-out sites seen only in result lists, never opened. Reference check: each muscle claim searched against #247's fact-reference set (NASM, ACE, ExRx, MuscleWiki, NSCA, ATP 7-22.02, wger CC0). ExRx refuses automated fetches (403), so ExRx pages were read from search-result text only. Muscle counts recounted over every list file and the other batch drafts.

**Result**: no verbatim or close-tracking matches to a ruled-out source. 2 must-fix patterns (muscle references and basis, and one coverage gap they cause), 2 should-fix patterns, 3 notes. No factual or safety errors that block; no medical, benefit or injury claims.

## Systemic findings

**S1. "Agreed" primaries rest on references outside #247's set (must fix).** #247: each entry checks 2+ fact references from NASM, ACE, ExRx, MuscleWiki, NSCA, ATP 7-22.02 and wger CC0; primary only when 2+ agree. 17 of the 20 entries with muscles list fewer than 2 references from that set (Yoga Journal, Hinge Health, Cleveland Clinic, Healthline, Motra, Fitbod, Peloton and others). Only `overhead-triceps-stretch`, `open-book-stretch` and `neck-side-stretch` are within the rule as drafted. Re-checked against the allowed set:

- **Agreed holds** (15): `kneeling-hip-flexor-stretch`, `standing-quadriceps-stretch`, `couch-stretch`, `standing-calf-stretch`, `butterfly-stretch`, `pigeon-pose`, `downward-facing-dog`, `childs-pose` (lower back), `cobra-pose`, `cat-cow`, `arm-circles`, `cross-body-shoulder-stretch`, plus the 3 already within the rule.
- **Agreed fails**: `warrior-ii-pose` (quadriceps: no allowed reference names them), `triangle-pose` (hamstrings: ACE only), `worlds-greatest-stretch` (hamstrings: NASM only; hip flexors hold), `front-to-back-leg-swing` (hamstrings ACE only; hip flexors none, ExRx names hip flexion but no muscles), `side-to-side-leg-swing` (ExRx only, see S2).

Fix: replace each **References checked** with the allowed references that support it (per entry in the [entry findings](mobility-balance-dip-sample-entries.md)); move the failing groups to secondary with basis "judged". Coverage: quadriceps 13 → 12, hamstrings 11 → 8, hip flexors 6 → 5. All still clear 3. If the human would rather count credible references outside the set (Human Kinetics, for instance), decide it once for all batches and write it in `pilot.md`.

**S2. Abductors fall below 3 (must fix).** `side-to-side-leg-swing` is one of only 3 abductor primaries (with `banded-lateral-walk` and `side-lying-leg-raise`). Only ExRx (Lateral Leg Swing: hip adductors, gluteus medius, gluteus minimus) supports it from the allowed set; ACE, NASM, MuscleWiki and NSCA have no page for it. On the S1 rule it becomes judged and abductors drop to 2, failing the matrix. Adductors drop 4 → 3 and still pass. Fix, one of: find a second allowed reference; accept a named credible reference by the decision in S1; or add an abductor-primary entry the allowed references cover (ACE lists standing cable hip abduction among abductor exercises; a clamshell is another), with human approval as a list change.

**S3. Balance references and muscle rule (should fix).** `single-leg-reach` and `balance-pad-squat` say "References checked: none found", but allowed references exist: ACE "Single leg stand with reaches" and NASM "Single-leg balance reach"; ExRx "Balance Board Squat". `tree-pose` and `heel-to-toe-walk` cite only references outside the set while ACE (tree pose; heel-to-toe walking), NSCA (heel-to-toe walks) cover them. Basis wording also drifts from the pilot ("None: balance" against the pilot's "None: one reference only"). And `pilot.md` gives balance _holds_ no muscles; `balance-pad-squat` is a repetition squat, which ExRx classifies with muscle targets. Fix: list the allowed references; use one basis wording for balance entries; decide whether balance entries that are loaded movements (the squat) carry muscles, and write the rule in `pilot.md`.

**S4. Basis labels that don't match the rule (should fix).** `pigeon-pose` says "secondary agreed", which the rule doesn't define: if 2 references agree, the group is primary. The allowed set supports hip flexors only from ACE articles, so "judged". `childs-pose` moves Lats to secondary "only one reference names it", but NASM lists latissimus dorsi as primary and MuscleWiki files the pose under lats, so lats is agreed on the allowed set (restoring it: lats 7 → 8). `cobra-pose` has chest secondary while NASM (primary) and ACE both name the chest; ExRx doesn't, so "disagreement → secondary" holds, but say so in the basis. Fix: correct the three basis lines.

**S5. Repeated phrasing (note; pilot S7 recurs).** "A [gentle/standing/deep kneeling] stretch for/along the [front/back/side] of the …" opens 6 descriptions (kneeling hip flexor, standing quadriceps, couch, cross-body, overhead triceps, neck) and the pilot's seated hamstring stretch. "A … yoga pose/hip opener/backbend/balance" opens 7. Both leg swings open "A dynamic drill swinging one … leg". "wall or chair back" is in `standing-quadriceps-stretch` and the pilot's balance pad stand. `single-leg-reach` step 3 echoes `single-leg-romanian-deadlift` ("free leg extends … behind"). Vary where it costs nothing.

**S6. Wording close to a fact reference (note).** Not a finding under #247 (no ruled-out source), but fact references are "never text": `tree-pose` step 2 ("inner ankle, calf or thigh, avoiding the knee") tracks ACE's "ankle, shin, or inner thigh, avoiding the knee joint". Reword. Stock-cue overlaps with other sites are in the [search log](mobility-balance-dip-sample-search-log.md).

**S7. Housekeeping (note).** Both draft headings say "Batch 2"; #247 numbers Mobility + Balance batch 3. Ruled-out sites appeared in 7 result lists (Bodybuilding.com) and were not opened.

## Entry findings

In [their own file](mobility-balance-dip-sample-entries.md).

## Verbatim search log

In [its own file](mobility-balance-dip-sample-search-log.md).
