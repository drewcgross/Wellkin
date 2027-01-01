# Design loop

A screen is designed before it is built. A design session on one Claude Design canvas designs it from the synced Wellkin design system, a human approves it, and a separate build implements it as drawn, checked by a reviewer that didn't build it. This splits design from implementation, which agents otherwise mix, losing the design's fidelity.

This playbook is for the human and the agents alike. It is on trial (#302): the log at the end records each run and each change to the process.

## When to use it

- A new screen, or a new section of one.
- A redesign, or a change to a screen's layout or hierarchy.
- Theme work, such as dark mode.
- An analysis of an existing screen (the audit, below).

A variation inside an existing pattern, or a logic or state question, takes the lightweight `/prototype` instead. Bug fixes, copy changes and tweaks an existing pattern already covers go straight to code.

## Where things live

| What | Where | Lifetime |
| --- | --- | --- |
| What the feature must do: inventory, decisions, open questions | `docs/requirements/<module>/` | Living: updated in the change that alters it |
| How screens are composed | `UI_COMPOSITION.md`, `UI_COMPOSITION_BEHAVIOUR.md`, `UI_COMPOSITION_GOVERNANCE.md` | Permanent |
| Visual identity | `docs/reference/Wellkin_Brand_Style_Guide_v0.1.pdf` | Permanent |
| Reference images, approved artboard PNGs, `handoff.md` | `docs/reference/<feature>/` | Until the screen ships; the shipping PR moves its lasting rules to the requirements docs, then deletes the folder and its stories' `board` claims |
| The canvas | One Claude Design canvas per screen, linked from `handoff.md` | The single design reference: concept, iterations and approval all happen on it |
| The design system | The `Wellkin` Design System artifact, synced from `@wellkin/core/web` by `/design-sync` (`.design-sync/`) | Re-synced when core changes |
| Built screens | Storybook stories and the app | Permanent: they are the record |

## The loop

| # | Step | Who | Done when |
| --- | --- | --- | --- |
| 1 | **Requirements**: the ticket and requirements doc say what the screen must do; reference images go in `docs/reference/<feature>/` | Human, via `/grill-with-docs` or `/wayfinder` | Fields, states and scope are written down |
| 2 | **Inventory and brief**: `/design-prototype` writes `handoff.md` with the inventory, gaps and a design brief | Agent | Every requirement the screen presents is an inventory row or a gap |
| 3 | **Design** on Claude Design on the web, pasting the brief: 2 or 3 directions first, then the chosen one as a canvas you can click through | Human | The canvas shows every inventory row, and each state in the state checklist is drawn or ruled out |
| 4 | **Artboard review**: the agent reads the canvas and reports coverage, the state checklist, additions, composition conflicts and the design's challenges | Agent | The human has the report |
| 5 | **Approve** the canvas, or iterate on the same canvas and repeat step 4 | Human | Approval recorded in `handoff.md` with the canvas link and version; a PNG saved per board |
| 6 | **Handoff**: components, values from the artboard source, decisions; decisions written back to requirements | Agent | A builder needs nothing but the note and the artboard |
| 7 | **Build** as drawn, with a story per state, in a fresh session, on the build branch | Agent | Every inventory row is built; `pnpm boards <feature>` passes; anything not buildable as drawn was raised |
| 8 | **Fidelity review** by an agent that didn't build it (`docs/agents/visual-check.md`) | Agent | Every difference is fixed or recorded as a decision the human accepted |
| 9 | **Verdict** on the prototype | Human | Accepted: the design branch gets a PR. Rejected: it is closed unmerged |

Steps 2 to 6 are `.claude/skills/design-prototype/UI.md`; steps 7 and 8 are its `BUILD.md`.

### The design brief

`/design-prototype` writes it into `handoff.md`. It states the problem, not a drawing to copy: the design session designs. Its shape:

> Using the **Wellkin** design system, design `<screen>`: `<who uses it, and the tasks they do on it>`. Constraints: `<requirements doc>`, `UI_COMPOSITION.md`, the design system's conventions. Every field in the inventory appears: `<rows>`. Start with 2 or 3 structurally different directions; once one is chosen, make it a canvas I can click through, with a board for each layout below at 1440 and 390, and the state checklist's states drawn or ruled out. Reference images, for inspiration only: `<paths>`. Must not change: `<invariants>`. Where a guideline makes this screen worse, say so under **Challenges** and draw what you'd do instead.

The concept is drawn on this canvas and approved on it; it is never redrawn on a second one. A local `/design` run serves only when the human has no web session for the screen, and then works on the same canvas.

### Branches

| Branch | Holds | End |
| --- | --- | --- |
| `prototype/<issue>-<name>` | The design: decisions in the requirements doc, `docs/reference/<feature>/`, core component changes | A PR once the prototype is accepted; closed unmerged when rejected |
| `prototype/<issue>-<name>-build`, off the first | The prototype code and its stories | Pushed as the record and never merged; it merges the design branch in to pick up decisions |

A decision made during the build is committed on the design branch. Before the design branch's PR, `git diff --name-only <design>...<build>` lists only prototype paths; anything else sits on the wrong branch.

## Other tools

- **Audit an existing screen**: `/ui-audit <story id or route>...` writes a report of composition findings (component, screenshot, rule, finding, severity) to `.scratch/audit/`. You pick which findings become tickets.
- **Re-sync the design system** after changing core components, stories or theme: run `/design-sync` in your own local session. `.design-sync/NOTES.md` lists the re-sync risks.
- **Requirements drift**: `/code-review`'s Spec axis flags behaviour that changed without a matching requirements edit.

## Setup, once per machine

- Claude Code 2.1.334 or later, logged in to claude.ai (`/login`).
- Artifacts enabled: no `disableArtifact` in any settings file.
- `/design` and `/design-sync` run in a local session, not a cloud one; auto mode blocks `/design-sync`.

## Trial

The pilot is the routine editor screen (#295), restarted from step 1 on a fresh branch. It passes when all hold:

- The artboard is approved within 2 rounds.
- The build passes the fidelity review within 2 rounds.
- No field is dropped.
- The human judges that it keeps the elegance of the reference.

## Log

Record each run and each process change here: date, what ran, what worked, what changed and why.

- 2026-12-23: loop set up (#302). Design system synced from `@wellkin/core/web`; Storybook stories map onto components, Tailwind CSS is compiled from Storybook. Artboards are JSX on the synced components, readable with the artifacts tools, so the handoff copies exact values.
- 2026-12-27: dry runs of `/ui-audit` and the fidelity review on My account against its mockup (#302). Both found real defects (#308). Shots taken from stories whose play ran past their named state showed the wrong state; both now read a story before shooting it and confirm each shot. `/ui-audit` got the correct guide sections and a test for blocker. The fidelity review got an inventory both ways, a behaviour category, classes (decision, wording or data, guide, defect), severity and a report file; decisions live only in the requirements doc. Most differences from the Account mockup were the mockup's: it was an unvetted concept the build refined, so the review now has a concept class. Biometrics and CMS mockups deleted; Account waits on #308 and a re-review of the states the shots missed.
- 2026-12-29: the #295 pilot failed two criteria: the artboard took 2 brief rounds plus follow-ups, and fidelity took 8 passes. No field was dropped; elegance was mostly kept, with tweaks. Causes and changes:
  - **Two canvases.** The concept was drawn on the web, then redrawn locally as 50 boards from a brief that said "redraw … keep their hierarchy". The redraw reproduced instead of designing, never pushed back on a guideline, and the build then met two targets. Now one canvas, designed on the web from a brief that states the problem, asks for directions first and asks for **Challenges**.
  - **Static boards lose states.** Hover, focus and colour states don't survive a PNG; screenshot passes missed six deviations the human found in minutes by clicking. Now a state checklist the canvas must draw or rule out and the review must shoot.
  - **Reviews stopped early.** Reviewers ran out of context over 50 boards and handed back a "not reviewed" list, which the report format allowed. Now `pnpm boards` fails a board with no story, a review splits boards into groups that fit one context, and "not reviewed" is only for a state no story reaches.
  - **A mislabel caused a regression.** A reviewer called an editable table read-only and its fix closed it. Now a defect whose fix removes an interaction or field cites the board that shows it, or goes to the human.
  - **Decisions stranded.** Later decisions sat only on the throwaway branch. Now a design branch that merges and a build branch off it that doesn't.
  - **Plays ran past their state** again; a play now asserts its named state before it ends.
- 2026-12-30: design half of routine groups administration (#331), on one canvas designed on the web from the brief. The artboard review found every inventory row and state drawn, and small gaps in wording and behaviour, now in its `build-handoff.md`. The design changed four settled rules (visibility, retire instead of delete, level, unique names); the human's notes named each doc to edit, but not the acceptance scenarios, which also had to change. Discard asks first came up a second time, so section 10 forced the guide's amendment. The agent closed the ticket and opened the design PR on design approval, before the prototype build and verdict; both were put back.
