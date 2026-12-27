# Design prototype: build and fidelity review

Implement an **approved** artboard. Its handoff note is `docs/reference/<feature>/handoff.md`; if there is no approval recorded there, go back to [UI.md](UI.md).

## 1. Build as drawn

Implement every inventory row with the components and values the handoff note names, on a throwaway route or inside the host page (the project's routing convention; name it so it reads as a prototype). Add a Storybook story for each state in the inventory, so each one can be shot on its own.

The artboard decides layout, order, emphasis, spacing, type, colour and shape. When something can't be built as drawn (a component lacks a prop, a value has no token, two rules collide), stop on that element and raise it as a decision for the human; carry on with the rest. The build changes no layout on its own judgement.

## 2. Fidelity review

Dispatch a reviewer subagent that did not build it. Give it the handoff note, the artboard PNGs, the story ids and routes, and `docs/agents/visual-check.md`; it shoots the build at 1440 and 390 and reports each difference from the artboard by category (order, emphasis, spacing, type, colour, shape) with the component involved.

Fix each difference, or put it to the human as a decision and record the outcome in the handoff note. Review again after fixes.

Done when the reviewer's list holds only differences recorded as accepted decisions.

## 3. Capture

Write every decision back to the requirements doc, then capture the prototype the way the [SKILL](SKILL.md) describes. The artboard folder stays until the screen ships; the PR that ships it deletes the folder.
