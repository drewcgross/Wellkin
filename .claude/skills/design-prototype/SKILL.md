---
name: design-prototype
description: Design a UI on a Claude Design canvas, get it approved by a human, then build it as drawn and review its fidelity. Use for a new screen, a new component, a redesign, a change to layout or hierarchy, or theme work.
---

# Design prototype

The design loop: a UI is **designed before it is built**. A design session designs it on one Claude Design canvas from the synced Wellkin design system; a human approves it; a separate build implements it as drawn, and an agent that didn't build it reviews its fidelity. The whole loop, with who does what, is in `docs/process/design-loop.md`. Read it first.

For variations inside an existing pattern, or a logic or state question, `prototype` is the lighter tool.

1. **Design**: inventory, brief, artboard review, approval, handoff. Follow [UI.md](UI.md).
2. **Build**: in a fresh session once the artboard is approved, build as drawn and review fidelity. Follow [BUILD.md](BUILD.md).

## Rules

- **Two branches.** The design (decisions, `docs/reference/<feature>/`, core component changes) goes on `prototype/<issue>-<name>`, which merges once the prototype is accepted. The prototype code goes on `prototype/<issue>-<name>-build` off it: throwaway, named so a reader sees it's a prototype, never merged. Persistence is stubbed. `docs/process/design-loop.md` (Branches) has the close-out check.
- **The artboard decides how it looks.** Build and review measure against it; neither redesigns.
- **Capture it.** Write each decision back to the feature's requirements doc under `docs/requirements/<module>/`, on the design branch. Push the build branch and leave a pointer to both branches, and the verdict, on the issue. Accepted: open the design branch's PR. Rejected: close it unmerged. The design folder stays until the screen ships, and the shipping PR deletes it.
