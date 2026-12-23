# UI Prototype: the design loop

The UI is **designed before it is built**. A design session draws it on a Claude Design canvas from the synced Wellkin design system; a human approves it; a separate build implements it as drawn. You run the steps around the canvas: the inventory, the brief, the artboard review and the handoff. The human runs `/design` in their own session.

If the question is about logic or state rather than how something looks, this is the wrong branch. Use [LOGIC.md](LOGIC.md).

The whole loop, with who does what, is in `docs/process/design-loop.md`. Read it first.

## 1. Inventory

Read the ticket, the feature's requirements doc under `docs/requirements/<module>/`, the reference images in `docs/reference/<feature>/`, and `UI_COMPOSITION.md` sections 2 to 5 and 9 (plus `UI_COMPOSITION_BEHAVIOUR.md` for the interactions involved).

Write `docs/reference/<feature>/handoff.md` with an **Inventory**: every field, state and variant the screen must show (empty, loading, error, long values, optional fields left blank, each mode), each with its source line in the ticket or requirements. Then **Gaps**: anything the reference images show that the requirements don't, and anything the requirements need that no image shows.

Done when every requirement that the screen presents is either an inventory row or a gap.

## 2. Brief

Add a **Brief** to the handoff note for the human to paste into `/design`:

- Design system: `Wellkin`. Starting point: the closest existing screen or core component.
- Artboards at 1440 and 390 wide, for each state in the inventory.
- The inventory, verbatim; the reference images by path; what must not change.
- Read first: `UI_COMPOSITION.md`, the requirements doc, and the design system's conventions (text keys, router, tokens only).
- Variants, when the question is open: ask for N structurally different variants on the canvas (different layout, hierarchy or primary affordance, never just colour). Cap at 5.

Hand over: the human runs `/design` and returns with the artboard link.

## 3. Artboard review

Read the artboard's source with the artifacts tools (`list_files`, `read_file`) and its exported PNGs. Report to the human, before they approve:

- **Coverage**: each inventory row present or missing at each width. A missing row is a gap in the design, raised.
- **Additions**: anything drawn that the inventory lacks: raised as a decision, never adopted silently.
- **Composition**: each conflict with `UI_COMPOSITION.md`, handled by its section 10.

The human approves, or iterates in their design session and you review again. On approval, save the PNGs to `docs/reference/<feature>/` and record the artboard link and version in the handoff note.

## 4. Handoff

Complete the handoff note for the build:

- **Components**: each artboard element mapped to the repo component that renders it, and each piece of layout glue to the classes the artboard uses. The artboard source is the measurement: copy its values rather than estimating them.
- **Decisions**: every gap, addition and composition conflict the human settled, with the outcome.
- Write each decision back to the requirements doc.

Done when a builder could implement every inventory row from the note and the artboard alone. Then the build is a separate session: [BUILD.md](BUILD.md).
