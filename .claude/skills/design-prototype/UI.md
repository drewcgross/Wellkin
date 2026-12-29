# Design prototype: design and handoff

The UI is **designed before it is built**. A design session designs it on one Claude Design canvas from the synced Wellkin design system; a human approves it; a separate build implements it as drawn. You run the steps around the canvas: the inventory, the brief, the artboard review and the handoff, on the design branch (`prototype/<issue>-<name>`). The human designs on Claude Design on the web; the concept, its iterations and its approval stay on that one canvas, never redrawn on another.

## 1. Inventory

Read the ticket, the feature's requirements doc under `docs/requirements/<module>/`, the reference images in `docs/reference/<feature>/`, and `UI_COMPOSITION.md` sections 2 to 5 and 9 (plus `UI_COMPOSITION_BEHAVIOUR.md` for the interactions involved).

Write `docs/reference/<feature>/handoff.md` with an **Inventory**: every field, state and variant the screen must show (empty, loading, error, long values, optional fields left blank, each mode), each with its source line in the ticket or requirements. Then **Gaps**: anything the reference images show that the requirements don't, and anything the requirements need that no image shows.

Done when every requirement that the screen presents is either an inventory row or a gap.

## 2. Brief

Add a **Brief** to the handoff note for the human to paste into the design session, in the shape `docs/process/design-loop.md` gives. It states the **problem**, never a drawing to copy:

- Design system: `Wellkin`. Who uses the screen, and the tasks they do on it.
- Constraints: `UI_COMPOSITION.md`, the requirements doc, the design system's conventions (text keys, router, tokens only); what must not change.
- The inventory, verbatim: every field appears.
- 2 or 3 structurally different directions first (layout, hierarchy or primary affordance, never just colour); then the chosen one as a canvas the human can click through.
- A board per distinct layout at 1440 and 390; the states of the state checklist in `docs/agents/visual-check.md` drawn on the canvas or ruled out, not a board each.
- Reference images by path, for inspiration only.
- **Challenges**: where a guideline makes this screen worse, say so and draw the alternative.

Hand over: the human designs and returns with the canvas link.

## 3. Artboard review

Read the artboard's source with the artifacts tools (`list_files`, `read_file`) and its exported PNGs. Report to the human, before they approve:

- **Coverage**: each inventory row present or missing at each width. A missing row is a gap in the design, raised.
- **States**: each state of the state checklist drawn, or ruled out with a reason. One neither drawn nor ruled out is a gap, raised.
- **Challenges**: each guideline the design argues against, with its alternative, put to the human: adopt, decline, or allow for this screen.
- **Additions**: anything drawn that the inventory lacks: raised as a decision, never adopted silently.
- **Composition**: each conflict with `UI_COMPOSITION.md`, handled by its section 10.

The human approves, or iterates on the same canvas and you review again. On approval, save a PNG per board to `docs/reference/<feature>/approved/` and record the canvas link and version in the handoff note.

## 4. Handoff

Complete the handoff note for the build:

- **Components**: each artboard element mapped to the repo component that renders it, and each piece of layout glue to the classes the artboard uses. The artboard source is the measurement: copy its values rather than estimating them.
- **Decisions**: every gap, addition and composition conflict the human settled, with the outcome.
- Write each decision back to the requirements doc.

Done when a builder could implement every inventory row from the note and the artboard alone. Then the build is a separate session: [BUILD.md](BUILD.md).
