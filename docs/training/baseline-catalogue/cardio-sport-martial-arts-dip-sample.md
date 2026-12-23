# Cardio, sport and martial arts: dip sample findings

- **Date**: 2026-12-22
- **Reviewer**: separate research agent (not the author)
- **Batch**: batch 2 drafts, [part 1](https://github.com/drewcgross/Wellkin/blob/97a5bb3/docs/training/baseline-catalogue/cardio-sport-martial-arts-draft-1.md) and [part 2](https://github.com/drewcgross/Wellkin/blob/97a5bb3/docs/training/baseline-catalogue/cardio-sport-martial-arts-draft-2.md), 31 entries plus 9 new equipment items and 3 families
- **Sample**: 22 entries (above the 20 minimum; 10% would be 4). No entry is adapted (`wger-cc0:` or `us-army-atp-7-22.02:`); every source is `wellkin`.
  - Cardio (10): `shuttle-run`, `hiking`, `rucking`, `indoor-cycling`, `backstroke`, `indoor-rowing`, `elliptical`, `jump-rope`, `jumping-jack`, `mountain-climber`
  - Sport (6): `pickleball`, `badminton`, `volleyball`, `bouldering`, `downhill-skiing`, `kayaking`
  - Martial arts (6): `mixed-martial-arts`, `shotokan-karate`, `kendo`, `pad-work`, `boxing-sparring`, `kata`
- **Method**: checklist from #245 point 6 and #247 (review checklist additions, entry content and naming, sourcing and confidence), field semantics from #238, equipment semantics from #239. Voice checked against `pilot.md` ("How the entries are written"), the list-review decisions in `baseline-catalogue.md`, `GLOSSARY.md` (Training) and `COPY_VOICE.md`, and against the imported pilot entries in `modules/training/src/baseline/cardio.ts`, `sport.ts` and `martial-arts.ts`. Verbatim check: quoted exact-phrase web search on the 2 most distinctive sentences of the 2 entries with steps, 1 for each single-sentence entry (24 queries). Ruled-out sites appeared in result lists only and were never opened. Reference claims: every muscle claim checked against allowed references by search or fetch; for entries without muscles, one factual statement checked against its governing body. The remaining 9 entries were read through for systemic patterns only.

**Result**: no verbatim or close-tracking matches to a ruled-out source. 2 must-fix findings: "References checked" doesn't record what was consulted (S1), and `mountain-climber`'s muscle basis is contradicted by the references it cites. No factual errors in the rules, terminology or equipment statements checked; no medical, benefit or injury claims.

## Systemic findings

**S1. "References checked" lists references that weren't consulted (must fix).** #245 point 5 makes "references checked" the provenance record, and `pilot.md` says it lists "the fact references consulted". The author reports most names were proposed, and the check bears that out:

- `mountain-climber` cites ACE as agreeing on Abdominals primary and Shoulders secondary. ACE's library page for Mountain Climbers lists "Butt/Hips, Full Body/Integrated, Legs - Thighs": no abdominals or shoulders.
- ACE is listed on 11 sport and martial-arts entries (8 sports; `brazilian-jiu-jitsu`, `shadowboxing`, `pad-work`). ACE has no rules or terminology content for them, and nothing at all was found for bouldering or Brazilian jiu-jitsu.
- `rucking` cites ATP 7-22.02; foot-march doctrine is ATP 3-21.18, and no foot-march content in ATP 7-22.02 was found.
- Confirmed: World Aquatics SW 6 (backstroke), USA Pickleball (7 ft non-volley zone), BWF Laws (feather or synthetic shuttle), FIVB (three hits plus the block), IFSC (low walls over mats), JKA (long, deep stances; linear techniques), FIK (men, kote, do, tsuki), World Rowing indoor rules, NASM (jumping jacks), MuscleWiki (jump rope: calves) and ATP 7-22.02 (mountain climber; a 300 m shuttle run).

Fix: list only references actually opened, per entry. Where a reference was searched and gave nothing, say so the way the pilot does ("ACE, NASM, NSCA, ITF (searched; none gives muscle targets)"). Drop ACE from sports and styles unless an ACE page was used. Re-derive every muscle basis from the references actually read.

**S2. Seven descriptions are gerunds, not noun phrases (should fix).** `pilot.md` says descriptions are "always a noun phrase naming what the exercise is", and the pilot rewrote its gerunds ("Running on a treadmill" became "A run on a treadmill"). In this batch: `indoor-cycling` ("Pedalling indoors…"), `indoor-rowing` ("Rowing on a machine…"), `elliptical` ("Striding on…"), `kayaking` ("Paddling…"), `shadowboxing` ("Punching, slipping and moving…"), `pad-work` ("Striking combinations…") and, at the edge, `bouldering` ("Rope-free climbing…"). Fix: recast as noun phrases, as `heavy-bag` does ("Striking practice on…"): "A ride on a bike that stays in place…", "A row on a machine with a sliding seat…", "A paddle in a small, narrow boat…", "Striking practice against pads held by a partner…".

**S3. An exercise shares its name with an equipment item (should fix).** `jump-rope` is named "Jump rope" and needs the equipment "Jump rope". The pilot renamed `heavy-bag` to "Heavy bag work" for exactly this, so the Uses filter and the exercise page don't show one name for two things. Fix: rename the exercise ("Jumping rope", or "Rope skipping") with the key unchanged, or rename the item ("Skipping rope"). Record it under "Changes from the approved list".

**S4. Repeated phrasing (note).** Across this batch and the pilot:

- Outdoor surfaces: "on roads, trails or a track" (`running`), "on pavements, paths or a track" (`walking`), "over roads or trails" (`rucking`), "on roads, bike paths or off-road trails" (`cycling`), "over trails, hills or open country" (`hiking`). Five entries in one family, plus one more, read as a template.
- "five players a side in a full match" (`basketball`) and "eleven a side in a full match" (`soccer`).
- "against an imagined opponent" (`shadowboxing`) and "against imagined attackers" (`kata`).
- "a partner" in `pad-work`, `boxing-sparring`, `sparring` and `kata`; "combat sport" in `boxing` and `mixed-martial-arts`.

Each phrase is fine on its own. Fix: vary the walking-family wording at least: say what sets each one apart (pace, terrain, load) rather than listing surfaces.

**S5. Stair coverage and the stair-climber item are silently dropped (note).** #247 lists stairs under Cardio. The draft says `stair-climber` "is on the approved equipment list with no entries", but it is in neither `vocabulary.ts` nor the new-equipment table, so it won't be imported. Fix: add a stair entry (for example "Stair climber": Setting, Duration) or record dropping both the item and the stairs coverage under "Changes from the approved list".

**S6. A need that can't say "trainer plus bicycle" (note).** `indoor-cycling` accepts "Stationary bike or Bike trainer". A trainer is useless without a bicycle, but a requirement is a set of needs, each met by any one alternative, so "(Stationary bike) or (Bike trainer + Bicycle)" can't be written. Accepting the trainer alone is a reasonable assumption (nobody owns a trainer without a bike). Fix: state that assumption in "Changes from the approved list", so it's deliberate.

## Entry findings

In [their own file](cardio-sport-martial-arts-dip-sample-entries.md).

## Verbatim and reference search log

In [its own file](cardio-sport-martial-arts-dip-sample-search-log.md).
