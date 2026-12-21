# Anatomy references for the muscle group illustration (#242)

Research to guide the original Wellkin front and back figures. It sets landmark positions and outlines for the 19 muscle groups. No reference illustration was copied or traced: sources were read for *where* muscles lie, and every shape is to be drawn fresh in the figure's own coordinates.

Coordinates use the prototype's viewBox `0 0 200 440` with the right half drawn and mirrored about x = 100 (`apps/web/src/prototype/anatomy/anatomy-figure.tsx`).

## Sources

1. OpenStax, *Anatomy and Physiology 2e*, §11.2 "Naming Skeletal Muscles", Fig. 11.5 "Overview of the Muscular System" (anterior and posterior). https://openstax.org/books/anatomy-and-physiology-2e/pages/11-2-naming-skeletal-muscles. CC BY-NC-SA 4.0. The page also forbids LLM training or ingestion without permission; it was read only as reference here, and no text or figures were reused.
2. OpenStax A&P 2e, §11.3 "Axial Muscles of the Head, Neck, and Back" (sternocleidomastoid, splenius, erector spinae; Figs. 11.13–11.15). https://openstax.org/books/anatomy-and-physiology-2e/pages/11-3-axial-muscles-of-the-head-neck-and-back. CC BY-NC-SA 4.0.
3. OpenStax A&P 2e, §11.4 "Axial Muscles of the Abdominal Wall and Thorax" (rectus abdominis, tendinous intersections, linea alba, obliques; Fig. 11.16). https://openstax.org/books/anatomy-and-physiology-2e/pages/11-4-axial-muscles-of-the-abdominal-wall-and-thorax. CC BY-NC-SA 4.0.
4. OpenStax A&P 2e, §11.5 "Muscles of the Pectoral Girdle and Upper Limbs" (trapezius, rhomboids, deltoid, pectoralis major, latissimus dorsi, teres major, infraspinatus, arm and forearm; Figs. 11.22–11.27). https://openstax.org/books/anatomy-and-physiology-2e/pages/11-5-muscles-of-the-pectoral-girdle-and-upper-limbs. CC BY-NC-SA 4.0.
5. OpenStax A&P 2e, §11.6 "Appendicular Muscles of the Pelvic Girdle and Lower Limbs" (gluteals, TFL, iliopsoas, femoral triangle, adductors, quadriceps, sartorius, hamstrings, gastrocnemius, soleus, tibialis anterior; Figs. 11.29–11.32). https://openstax.org/books/anatomy-and-physiology-2e/pages/11-6-appendicular-muscles-of-the-pelvic-girdle-and-lower-limbs. CC BY-NC-SA 4.0.
6. Wikipedia, "Body proportions": an adult is about 7.5 heads tall, and the classical canon is 8. The midpoint of the height is at the greater trochanters, just above the pubic arch. The arm is about 3 heads and the hand is about one face long. https://en.wikipedia.org/wiki/Body_proportions. CC BY-SA 4.0. It cites Lantéri (1903), Braus (1921) and Sheppard (1975).
7. Andrew Loomis, *Figure Drawing for All It's Worth* (1943), the standard 8-head canon (nipples at 2 heads, navel at 3, crotch at 4, knee at 6). Internet Archive copy: https://archive.org/details/loomis_FIGURE_draw. The scan timed out, so these landmark values are the widely taught canon and were not checked against a page.
8. W3C, WCAG 2.2 SC 1.4.11 "Non-text Contrast", for silhouette colour. https://www.w3.org/WAI/WCAG22/Understanding/non-text-contrast.html.

## 1. Proportions (8-head canon, head unit H = 54)

The figure spans y 4 (crown) to y 436 (sole), 432 units, so H = 54. The current head is 42 tall, which makes the figure about 10 heads: that is why the head reads small. The current crotch is at y 254, about 4.6 H from the top. The canon puts it at about 4.3 H (the pubis sits at the midpoint [6]). So the torso and hip read long and the thigh short, which feeds the "unnatural hip and upper thigh" note.

| Landmark | y | x (right half) | Notes |
|---|---|---|---|
| Crown | 4 | 100 | |
| Head | cy 31, ry 27 | rx 19 (x 81–119) | Width about 0.7 H. Use an egg shape rather than an ellipse: wider at the cranium (y 15–30) and narrowing to the chin. |
| Chin | 58 | 100 | 1 H |
| Jaw angle / neck sides start | 48–50 | 111 | Neck half-width 11 (now 8): the neck is about 0.55 of the head width. |
| Neck meets trapezius slope | 62–66 | 112 | |
| Suprasternal notch, clavicles | 74 (notch) → 80 (acromion) | acromion 136 | |
| Deltoid outer edge | 90–100 | 155–158 | Deltoid-to-deltoid width about 2 H. |
| Nipple | 112 | 122 | 2 H |
| Lower border of pectoralis / xiphoid | 118–122 | | |
| Costal margin (lowest point) | 150 | 130 | |
| Navel / elbow | 166 / 162 | waist half-width 32–34 | 3 H |
| Iliac crest top | 188 | 132 | |
| ASIS (front hip point) | 200 | 128 | |
| Pubis / greater trochanter | 222 / 220 | trochanter 140 (widest hip) | Midpoint of the height [6]. |
| Crotch | ~230 | 100 | Now 254: raise it by about 22. |
| Wrist | 228 | | Forearm about 1.25 H |
| Gluteal fold (back) | 250–256 | | |
| Mid-thigh / fingertips | 275 / 270 | | 5 H. Hand about 0.75 H (≈ 42 long, ≈ 18 wide). The current hand is about 52 long. |
| Patella | 316–336 (centre 326) | x 112–124 | 6 H |
| Knee joint line / tibial tuberosity | 336 / 344 | | |
| Widest calf | ~360 | | |
| Mid-shin | 382 | | 7 H |
| Malleoli | 416–420 | medial higher than lateral | |
| Sole | 436 | foot width ≈ 22–25 at the ball | Seen from the front, the foot is foreshortened to a rounded wedge about 18 tall. |

The arm hangs with the shoulder joint at about y 82, the elbow at 162 (upper arm about 1.5 H) and the wrist at 228.

## 2. Group by group

A ✓ means the group is drawn on that view; "—" means it is left off.

| Group | Superficial muscles | Front | Back | Placement and outline |
|---|---|---|---|---|
| Neck | Sternocleidomastoid (SCM); splenius capitis/semispinalis under the thin upper trapezius [2] | ✓ | ✓ (small) | **Front:** the SCM runs from behind the ear (mastoid, ~x 112, y 46) *down and medially* to the sternum and medial clavicle (~x 103, y 73). The two sides converge in a V on the suprasternal notch. **The current path runs the wrong way:** it widens laterally as it descends. **Back:** a narrow region high on the neck (y 50–62), above where the trapezius thickens, standing in for the deep neck extensors. This is a deliberate simplification. |
| Traps | Trapezius: occiput and spine → clavicle, acromion and scapular spine [4] | ✓ (upper band above the clavicle) | ✓ | **Back:** a kite shape. The apex sits at the base of the skull under the head. Lateral corners at the acromion (~136, 80). The lower point is on the spine at about T12 (~y 165); the current point at y 128 is too high. The lower fibres form a narrowing tongue beside the spine, over the medial scapula. |
| Shoulders | Deltoid (anterior, lateral, posterior) [4] | ✓ | ✓ | A cap from the clavicle, acromion and spine (y 76–82). It tapers to a point at the deltoid tuberosity, about 45% down the humerus (~x 150, y 120). The current shapes are good. |
| Chest | Pectoralis major: clavicle, sternum and costal cartilages 1–6 → humerus [4] | ✓ | — | Medial edge on the sternum (x 102) from y 78 to 120. Lower border curves up laterally into the armpit (~137, 100) and passes under the deltoid. The upper border follows the clavicle. Keep. |
| Biceps | Biceps brachii; the brachialis edge folds in [4] | ✓ | — | Below the deltoid and pectoralis (~y 105) to the elbow crease (y 158). Fullest at the middle, then tapering to the tendon. |
| Triceps | Triceps brachii (long, lateral and medial heads) [4] | — | ✓ | A horseshoe from below the posterior deltoid (y 105) to a flat tendon area above the olecranon (y 150–162). Leave that tendon area neutral, as the current shape mostly does. |
| Forearms | Flexors (front), extensors (back), brachioradialis [4] | ✓ | ✓ | Bulk in the upper two-thirds below the elbow (y 165–205). Taper to slender tendons by about y 215 and stop short of the wrist (y 226). |
| Abdominals | Rectus abdominis: pubic crest and symphysis → xiphoid and costal cartilages 5–7; 3 tendinous intersections, so 4 bellies per side; the linea alba is the midline [3] | ✓ | — | See §3. |
| Obliques | External oblique: ribs 5–12 → linea alba and iliac crest [3] | ✓ | ✓ | **Front:** lateral to the outer edge of the rectus (linea semilunaris), from under the pectoralis and serratus (y ~120) down to the iliac crest. The lower edge ends at the ASIS/inguinal line (~128, 200), **not near the pubis**. **Back:** a small triangle with its base on the iliac crest (y ~190–200), between the lower edge of the lat and the erector spinae (x 118–132). The current shape is fine. |
| Upper back | Infraspinatus, teres major/minor, and rhomboids (mostly under the trapezius) [4] | — | ✓ | On the blade below the scapular spine: the spine runs from x 115, y 96 up to x 136, y 86. The region reaches the inferior angle (~x 120, y 132, at T7). Medial border about x 114, lateral border about x 138, where teres runs into the armpit. Lay the rhomboids as the medial edge of this region, under the trapezius. |
| Lats | Latissimus dorsi: T7–T12, thoracolumbar fascia, iliac crest and ribs 9–12 → humerus [4] | — (optional sliver under the armpit) | ✓ | A wing. The upper border crosses the inferior angle of the scapula (~y 130). From the armpit (~140, 108) the lateral border forms the V down to the posterior iliac crest (~126, 190). The medial edge meets the spine only from T7 to about T12 (y 132–165). Below that the attachment is aponeurotic, so the fleshy lat moves off the spine and the lower-back columns show through. |
| Lower back | Erector spinae: iliocostalis, longissimus and spinalis columns [2] | — | ✓ | Two vertical columns either side of the spine, x 102–114. Visible from about y 160 (under the lats) to the sacrum at y 215. Widest at the lumbar level, narrowing into the gluteal cleft. Draw a rounded column, not a rectangle. |
| Glutes | Gluteus maximus [5] | — | ✓ | A rhomboid running obliquely. The medial border follows the sacrum and coccyx (x 101–108, y 200–245). The upper border runs from the posterior iliac crest (y ~200) down-laterally to the greater trochanter and iliotibial tract (~139, 238). The lower border is the gluteal fold (y ~252 medially, rising slightly laterally). |
| Hip flexors | Iliopsoas and pectineus on the floor of the femoral triangle [5]. Functionally, rectus femoris, sartorius and TFL also flex the hip but are assigned elsewhere | ✓ | — | Draw the **femoral triangle**: its base is the inguinal line from the ASIS (128, 200) to near the pubic tubercle (106, 222), and its apex is about (116, 252). Iliopsoas and pectineus are the only hip flexors visible at the surface. Drawing them within this triangle shows the true surface window. The groove of the sartorius is the lateral and lower side; leave it as a gap. |
| Abductors | Front: tensor fasciae latae (TFL); back: gluteus medius, lateral and above the gluteus maximus [5] | ✓ (TFL) | ✓ (gluteus medius) | **TFL:** an oblong strip about 8 wide from just below and behind the ASIS (130, 202) down the lateral thigh to about (139, 245), where it becomes the iliotibial tract. **Gluteus medius:** a fan under the iliac crest (x 112–135, y 190–198) converging on the trochanter (~139, 222). Its lower medial edge is overlapped by the gluteus maximus. |
| Adductors | Front: adductor longus and gracilis (pectineus belongs to hip flexors). Back: adductor magnus and gracilis, visible as a wedge on the inner thigh [5] | ✓ | ✓ | **Front:** a fan from the pubis (104–112, 224) along the inner thigh. Widest in the upper third, tapering by about y 290. Gracilis continues as a thin strip to the medial knee (~108, 330), or stop at y 290 for simplicity. **Back:** a narrow wedge on the medial side just below the gluteal fold (x 103–110, y 258–300), medial to the semitendinosus. The current shape is fine. |
| Quadriceps | Rectus femoris, vastus lateralis, vastus medialis (vastus intermedius is deep); the shared tendon runs to the patella [5] | ✓ | — | See §4. |
| Hamstrings | Biceps femoris (lateral), semitendinosus and semimembranosus (medial) [5] | — | ✓ | Common origin at the ischial tuberosity (~112, 256, under the gluteal fold). Shape: an **inverted Y** joined in the upper half that splits around y 300. The medial and lateral tendons diverge to frame the popliteal fossa (a neutral diamond centred on about 120, 336), ending at about (110, 338) and (132, 340). |
| Calves | Gastrocnemius (medial and lateral heads), with the soleus below and beside it, into the calcaneal tendon [5] | — (recommended) | ✓ | **Back:** two heads arising just above the knee crease (y 334). The medial head is larger and lower, at its fullest about y 360 and ending about y 388. The lateral head is higher and shorter, ending about y 380. The soleus shows as edges beside and below them, to about y 400. Leave the Achilles tendon (y 400–420) neutral. **Front:** see §5. |

## 3. Abdominals without the "armour plate"

Anatomy [3]: four bellies per side divided by three intersections. The top belly starts under the pectoralis at the xiphoid (y ~120, width per side ~16). Approximate intersections: y 135, near the rib margin at y 150, and the navel (y 166). Below the navel the muscle is **one long, undivided belly** that narrows toward the pubis (width per side ~6 at y 220). The intersections are wavy and often not level between the two sides; the outer border (linea semilunaris) bows outward.

Recommendation:
- Three short segments above the navel, then one long tapering segment from the navel to the pubis. This is the biggest change from the current three even blocks, which read as armour.
- Make each intersection a gentle curve, slightly convex downward, with corner radius ≥ 3. Keep the outer edge as one smooth convex curve per side, not straight verticals.
- Hide the top of the first segment under the lower edge of the pectoralis, so it does not start flat.
- The linea alba gap stays as the existing midline gap. The upper segments are wider than the lower ones.

## 4. Hip, upper thigh, knee

- **Inguinal line:** a diagonal crease from the ASIS (128, 200) to the pubis (106, 222). Hip flexors start below it, obliques end above it, and abductors (TFL) start at its lateral end. The thigh begins here, not at the current y 244.
- **Quadriceps:** one main region (rectus femoris plus vastus lateralis) from below the femoral triangle and TFL (y ~210 laterally, ~250 centrally) down the front and lateral thigh. It is widest at mid-thigh and tapers to the quadriceps tendon just above the patella (y ~314). The lateral edge reaches lower than the medial edge.
- **Vastus medialis teardrop:** keep it as the second quadriceps shape, but **do not leave it as an isolated oval**. Give it a long upper tail along the groove of the sartorius and adductors (from y ~280). Its fullest bulge sits just above and medial to the patella (~110, 315), and it ends at the upper-medial corner of the patella (y ~322). This makes it read as part of the thigh, not a knee pad.
- **Patella and tendon region:** leave x 112–124, y 314–344 neutral. Nothing in the catalogue covers it.
- Taper all thigh regions toward the knee: at y 330 the thigh is about x 108–131.

## 5. Front lower leg

From the front, the lower leg shows the tibialis anterior and fibularis (laterally) and the bare tibia (shin) [5]. Neither is in the catalogue. Medially, the edge of the medial gastrocnemius and soleus appears only as the inner silhouette line.

**Remove both front calf shapes.** The current lateral shape (x ~130, y 350–384) sits on tibialis anterior and fibularis territory, which misrepresents them as calves. The medial sliver is anatomically defensible but adds noise for little meaning, and the calves are fully shown on the back view. Leave the shins neutral.

## 6. Back transitions

From top to bottom, each region should hand off to the next:
1. The **trapezius** kite overlaps the upper and medial scapula. Its lower tongue ends at T12 (y ~165) between the scapulae.
2. **Upper back** (infraspinatus and teres) fills the blade lateral to the trapezius tongue, below the spine (y 90–132).
3. The **lats** begin at the inferior angle (y ~130) and sweep from the armpit to the iliac crest. Their medial edge follows the trapezius tongue, then turns away from the spine below T12.
4. **Lower back** columns fill the space that opens between the lats and the spine (y 160–215).
5. **Obliques** take the small triangle lateral to the lower back, above the crest.
6. **Glutes** (maximus) start on the sacrum and posterior crest. **Abductors** (gluteus medius) take the upper lateral corner under the crest.

The boundaries should be shared or parallel, so the gaps stay an even width with no stray neutral islands. In particular, the current scapula region floats free of the trapezius and lats.

## 7. Deliberate simplifications

| Simplification | Why it does not misrepresent |
|---|---|
| Serratus anterior, tibialis anterior, fibularis, brachialis-only areas and the iliotibial tract are left neutral or folded into the nearest group (the brachialis edge into biceps). | The catalogue has no group for them. Neutral says "not one of the 19", and no group is added just to fill space. |
| Rhomboids are shown as part of upper back, at the medial edge under the trapezius. | They lie mostly deep to the trapezius [4], and the group "upper back" includes them. |
| Hip flexors are drawn only in the femoral triangle. | It is the true surface window of iliopsoas and pectineus. Rectus femoris stays in quadriceps and TFL in abductors, so no muscle is in two groups. |
| The back-view neck covers the upper neck strip, standing in for the deep neck extensors. | Neck extension work loads them, and the thin upper trapezius over them is not hidden in any way that matters. |
| Rectus abdominis: 4 segments per side, the lowest unsegmented. | Matches the three tendinous intersections [3]. Exact positions vary between people. |
| Vastus intermedius, gluteus minimus, soleus and plantaris are not drawn separately. | They are deep or mostly hidden [5], and belong to quadriceps, abductors or glutes, and calves. |
| Hands are mittens (thumb separate); feet are wedges. | Neither carries muscle group information. |
| Tendon zones (patella, olecranon, Achilles, wrist) are left neutral. | Shows where muscle tapers to tendon, and stops regions looking like pads over joints. |

## 8. Silhouette colour (note)

The head, hands and feet are silhouette only. If they must be seen as part of the figure, their fill or edge needs about 3:1 contrast against the page under WCAG SC 1.4.11 [8]. At 9% text mix, the current body fill is well below that. Raise the silhouette mix, or add a faint outline at about 3:1, and keep the neutral muscle fill clearly distinct from both the silhouette and the secondary colour.
