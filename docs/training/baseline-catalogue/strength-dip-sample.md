# Strength: dip sample findings

- **Date**: 2026-12-22
- **Reviewer**: separate research agent (not the author)
- **Batch**: strength drafts, [lower body](https://github.com/drewcgross/Wellkin/blob/97a5bb3/docs/training/baseline-catalogue/strength-lower-body-draft.md) and upper body and core [part 1](https://github.com/drewcgross/Wellkin/blob/97a5bb3/docs/training/baseline-catalogue/strength-upper-body-and-core-draft-1.md), [part 2](https://github.com/drewcgross/Wellkin/blob/97a5bb3/docs/training/baseline-catalogue/strength-upper-body-and-core-draft-2.md), [part 3](https://github.com/drewcgross/Wellkin/blob/97a5bb3/docs/training/baseline-catalogue/strength-upper-body-and-core-draft-3.md): 55 entries. Issue [#276](https://github.com/drewcgross/Wellkin/issues/276).
- **Sample**: 24 entries (10% of 55 is under the 20 minimum, so 20 plus margin, weighted to new equipment and thin coverage groups). No entry is adapted (`wger-cc0:` or `us-army-atp-7-22.02:`); every source is `wellkin`.
  - Lower body: `sumo-squat`, `barbell-deadlift`, `barbell-hip-thrust`, `back-extension`, `superman`, `leg-press`, `single-leg-calf-raise`
  - Upper body, part 1: `barbell-bench-press`, `diamond-push-up`, `dumbbell-upright-row`, `face-pull`, `chin-up`
  - Upper body, part 2: `lat-pulldown`, `single-arm-dumbbell-row`, `barbell-curl`, `barbell-shrug`, `neck-flexion`, `neck-extension`
  - Upper body, part 3: `copenhagen-plank`, `hanging-knee-raise`, `bird-dog`, `dead-hang`, `banded-lateral-walk`, `side-lying-leg-raise`
- **Method**: checklist from #245 point 6 and #247, field semantics from #238, equipment semantics from #239. Wording checked against `pilot.md`, the decisions in `baseline-catalogue.md`, `GLOSSARY.md` (Training), `COPY_VOICE.md` and the imported pilot entries in `modules/training/src/baseline/strength.ts`. Verbatim check: quoted exact-phrase search on 2 sentences of each entry, 49 queries. Ruled-out sites seen only in result lists, never opened. Reference check: each primary read live on ExRx, ACE, MuscleWiki and NASM library pages where they exist; NSCA not reachable. The web search budget ran out before every claim was checked, so entries marked "unverified" in the [entry findings](strength-dip-sample-entries.md) still need a check. Muscle counts recounted over the imported pilot and every batch draft.

**Result**: no verbatim or close-tracking matches to a ruled-out source. 2 must-fix patterns (basis notes that misstate references, and the coverage gaps that follow), 4 should-fix patterns, 2 notes. 5 entry-level equipment calls reviewed; 4 should change. No medical, benefit or injury claims.

## Systemic findings

**S1. Basis notes name references that don't say it (must fix).** "Agreed" and the named references in basis notes look written from memory. Read live:

- `chin-up` biceps: note says "ExRx synergist"; ExRx lists biceps as a dynamic stabiliser, MuscleWiki as secondary, NASM has no chin-up page. ACE ("targets the back and biceps") is the only support.
- `dumbbell-upright-row` traps: note says "ACE, NASM"; neither has an upright row library page. ExRx has upper traps as a stabiliser, MuscleWiki as secondary.
- `face-pull` upper back: only NASM (rhomboids primary). MuscleWiki and ExRx put mid-back muscles secondary.
- `sumo-squat` adductors: MuscleWiki lists glutes only (quads secondary); ACE's sumo page gives "Butt" only; no ExRx sumo page found.
- `hanging-knee-raise` abdominals: ExRx lists them as a stabiliser (the note says so), MuscleWiki supports; the ACE and NASM claims are unverified.

Holding when read live: `barbell-deadlift` (NASM glutes, quads, hamstrings; MuscleWiki lower back, glutes, hamstrings; ExRx erector spinae or glute max target), `leg-press` (NASM and MuscleWiki), `diamond-push-up` triceps (ExRx and MuscleWiki), and the rest listed in the entry findings. Fix: for every entry in the batch, not just the sample, re-read each reference before writing the basis; name in **References checked** only references actually read; move groups that fail 2-reference agreement to secondary with basis "judged".

**S2. Four muscle groups fall below 3 primaries (must fix).** Current count over pilot and drafts: abductors 2 (already short after the mobility batch moved `side-to-side-leg-swing` to secondary), adductors 3, biceps 3, traps 3, forearms 3, neck 3. Applying S1: traps 3 → 2 (`dumbbell-upright-row`), biceps 3 → 2 (`chin-up`), adductors 3 → 2 (`sumo-squat`). Forearms rest on `dead-hang`, where only MuscleWiki was confirmed (no ExRx dead hang page found). Fix, as list changes for human approval: add an adductor entry (side-lying hip adduction: ACE and ExRx both have it), an abductor entry (standing hip abduction, ACE; or clamshell), a biceps entry (incline or concentration curl), and a traps entry (prone Y raise or a rack pull) unless a second reference turns up. Aim for 4+ per thin group so one later demotion doesn't break the matrix.

**S3. Template phrasing (should fix).** Pilot S7 again: "a dumbbell in each hand" 10× in the drafts and 7× in `strength.ts`, redundant beside a Dumbbell name; "until your arms are straight" 9×; "palms facing" 9×; 4 descriptions open "A raise of …"; set-end steps ("Finish the set, then …") repeat. Fix: vary or drop where the name already says it; keep the cue only where it adds form.

**S4. Equipment calls (should fix).** Views on the 5 calls asked about:

- `barbell-bench-press`, no rack: steps say "lift it off the uprights", which a plain Bench lacks. Either add a need "Squat rack" (and accept that a rack-less bench owner can't do it safely heavy), or keep Bench and reword the steps away from uprights. Recommend the rack need: unracking alone is the realistic home setup, and the overhead press already uses Barbell + Squat rack.
- `lat-pulldown`, machine only: a cable station with a high pulley and bar is the same exercise. Add Cable station as an alternative now (imports are insert-only) and make the thigh-pad step conditional.
- `single-arm-dumbbell-row`, no Elevated surface: a couch, chair or box works for the braced hand and knee. Add Elevated surface as an alternative to Bench or Adjustable bench, as `copenhagen-plank` already does.
- `barbell-hip-thrust`, no Elevated surface: the brace is a sturdy, knee-height edge, as in Bulgarian split squat and step-up. Add Elevated surface for consistency. Note.
- One Resistance band for loop and long bands: a mini-band owner would get Compatible on band-assisted pull-up and Pallof press, which need a long band. The pilot's item can't change; seed a separate "Loop band" item now and use it on `banded-lateral-walk`.

**S5. Wording close to a fact reference (should fix).** Not a #247 finding (no ruled-out source), but fact references are "never text": `diamond-push-up` description and step 3 follow MuscleWiki's diamond push-up wording ("thumbs touching, forming a diamond", "lower your chest toward your hands … elbows near your body"), seen in search summaries; the page wasn't opened. `barbell-hip-thrust` step 1 follows ExRx's setup sequence in different words (note). Reword the diamond push-up.

**S6. Safety wording (should fix).** `side-lying-leg-raise` "as high as it goes" invites the over-raise ACE warns against; stop when the hip starts to tip. `neck-extension` "or a little beyond" adds loaded hyperextension; stop at level. `barbell-bench-press` has no safety line for training alone (see S4).

**S7. Housekeeping (note).** Ruled-out sites appeared in 6 result lists (Bodybuilding.com) and were not opened. `bird-dog` abdominals have 2 agreeing references (NASM and MuscleWiki primary) but sit as secondary; fine under #247, recorded for the matrix.

## Entry findings

In [their own file](strength-dip-sample-entries.md).

## Verbatim search log

In [its own file](strength-dip-sample-search-log.md).
