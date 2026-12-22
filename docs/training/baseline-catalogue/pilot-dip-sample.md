# Pilot batch: dip sample findings

- **Date**: 2026-12-22
- **Reviewer**: separate research agent (not the author)
- **Batch**: [pilot](pilot.md), [strength](pilot-strength.md), [other](pilot-other.md), 23 entries plus seed equipment and families
- **Sample**: all 23 entries (above the 20 minimum). No entry is adapted (`wger-cc0:` or `us-army-atp-7-22.02:`); every source is `wellkin`.
  - Strength: `barbell-back-squat`, `goblet-squat`, `dumbbell-walking-lunge`, `reverse-lunge`, `push-up`, `incline-push-up`, `pull-up`, `band-assisted-pull-up`, `plank`, `side-plank`, `farmers-carry`, `suitcase-carry`
  - Other: `running`, `treadmill-running`, `freestyle-swimming`, `breaststroke`, `standing-hamstring-stretch`, `seated-hamstring-stretch`, `single-leg-stand`, `balance-pad-single-leg-stand`, `tennis`, `boxing`, `heavy-bag`
- **Method**: checklist from #245 point 6 and #247 (review checklist additions, entry content and naming, sourcing and confidence), with field semantics from #238 and equipment semantics from #239. Wording checked against `GLOSSARY.md` (Training) and `COPY_VOICE.md`. Verbatim check: quoted exact-phrase web search on the 2 most distinctive sentences per entry; 1 for entries with a single sentence and no steps. Ruled-out sites were seen only in result lists, never opened. Pilot counts in the coverage matrix were recounted and match.

**Result**: no verbatim or close-tracking matches. 1 must-fix pattern (muscle basis, 2 entries), several should-fix patterns. No factual or safety errors serious enough to block; no medical, benefit or injury claims.

## Systemic findings

**S1. Primary muscle kept on a "judged" basis (must fix).** `push-up` and `incline-push-up` list Triceps as primary while their basis says "triceps judged (NASM primary, ExRx synergist)". #247: primary only when 2+ references agree; disagreement → secondary or leave out. Fix: move Triceps to secondary on both. The pilot's triceps-primary count drops from 2 to 0 (the list total of 13 still clears the minimum of 3); update the matrix.

**S2. Recording instructions inside descriptions (should fix).** 4 descriptions tell the user how to use the app's fields:

- `pull-up`: "Load is any weight you add, such as a belt or vest."
- `band-assisted-pull-up`: "Record the band's labelled weight as assistance, or use Setting for an unlabelled band."
- `treadmill-running`: "Use Setting to note an incline or program if you want to."
- `boxing`: "Record a whole class or session here, or record its drills on their own."

The glossary says descriptions are domain knowledge, which "stays true however the application is presented". These sentences name UI labels (Setting, Load, assistance), so they break if a label changes, and they read as instructions (COPY_VOICE: "invite, never instruct"). Fix: drop them, or move the meaning into the exercise page's copy for that field (a content entry, not domain knowledge). If an entry needs to say what Load means, write it as a fact: "Any weight added with a belt or vest counts as load." Decide this in the pilot, because the pilot sets the voice for about 110 more entries.

**S3. Descriptions use three grammatical forms (should fix).** Noun phrase in 10 ("A squat with a barbell…"), imperative in 8 (`push-up`, `pull-up`, `plank`, `side-plank`, `farmers-carry`, `suitcase-carry`, `single-leg-stand`, `balance-pad-single-leg-stand`: "Hold your body straight…", "Walk a set distance…"), gerund in 5 (`running`, `treadmill-running`, both swims, `heavy-bag`). The imperatives repeat the steps and instruct. Fix: choose one form; a noun phrase or gerund that defines the exercise fits best ("A push-up from a straight-arm plank, lowering your chest toward the floor and pressing back up."). Record the rule in `pilot.md` under "How the entries are written".

**S4. "Dumbbell" prefix while Kettlebells is accepted (should fix).** `dumbbell-walking-lunge` needs "Dumbbells or Kettlebells" but is named for dumbbells. #238 says per-implement entry labels name the implement ("Load per dumbbell"), which is wrong for someone holding kettlebells. The same pattern is in the batch 1 list (`dumbbell-bulgarian-split-squat`). Fix, decided once for all batches: either keep the prefix and need Dumbbells only (a kettlebell variant would be a new entry later), or keep both alternatives and use a neutral prefix ("Weighted walking lunge") plus a neutral per-implement label. Keys are never renamed, so decide before import.

**S5. When Reps in reserve applies is not written down (note).** `push-up` and `incline-push-up` (bodyweight) record RIR; `reverse-lunge` (bodyweight) and `band-assisted-pull-up` do not, while `pull-up` does. The pattern matches the approved list, but no rule explains it, and batch authors will guess. Fix: write the rule in `pilot.md` (for example "RIR on every strength entry recording Repetitions"), then apply it.

**S6. Alternatives that insert-only import can never add (should fix for heavy-bag; note for the rest).** A requirement can't be widened after import, so each missing alternative excludes users for good:

- `heavy-bag`: needs Boxing gloves only. Bag gloves, MMA gloves and hand wraps are all common for bag work, and MMA is a style in the list.
- `farmers-carry`: farmer's handles and trap bar are common implements; neither is seeded (note).
- `balance-pad-single-leg-stand`: balance cushions and discs do the same job; fine if the "Balance pad" item is meant to cover them (note).
- `freestyle-swimming`, `breaststroke`: Pool only, so open-water swimmers get Incompatible. Accepted at list review (decision 6); recorded so it's deliberate (note).

**S7. Repeated phrasing (note).** "A stretch for the backs of your thighs, …" opens both hamstring stretches. "short, steady steps" is in both carries. "straight line from head to heels" (or a near copy) is in `push-up`, `incline-push-up`, `plank` and `side-plank`. "something steady" is in both balance entries. Each is a stock cue on its own; across 130 entries they will read as a template. Vary the wording where it costs nothing.

## Entry findings

In [their own file](pilot-dip-sample-entries.md).

## Verbatim search log

In [its own file](pilot-dip-sample-search-log.md).
