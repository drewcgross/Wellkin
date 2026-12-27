# Design loop

A screen is designed before it is built. A design session draws it from the synced Wellkin design system, a human approves it, and a separate build implements it as drawn, checked by a reviewer that didn't build it. This splits design from implementation, which agents otherwise mix, losing the design's fidelity.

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
| How screens are composed | `UI_COMPOSITION.md`, `UI_COMPOSITION_BEHAVIOUR.md` | Permanent |
| Visual identity | `docs/reference/Wellkin_Brand_Style_Guide_v0.1.pdf` | Permanent |
| Reference images, approved artboard PNGs, `handoff.md` | `docs/reference/<feature>/` | Until the screen ships; the shipping PR deletes the folder |
| The design system | The `Wellkin` Design System artifact, synced from `@wellkin/core/web` by `/design-sync` (`.design-sync/`) | Re-synced when core changes |
| Built screens | Storybook stories and the app | Permanent: they are the record |

## The loop

| # | Step | Who | Done when |
| --- | --- | --- | --- |
| 1 | **Requirements**: the ticket and requirements doc say what the screen must do; reference images go in `docs/reference/<feature>/` | Human, via `/grill-with-docs` or `/wayfinder` | Fields, states and scope are written down |
| 2 | **Inventory and brief**: `/design-prototype` writes `handoff.md` with the inventory, gaps and a `/design` brief | Agent | Every requirement the screen presents is an inventory row or a gap |
| 3 | **Design**: run `/design` in your own local session, pasting the brief; ask for variants when the question is open | Human | Artboards exist at 1440 and 390 for each state |
| 4 | **Artboard review**: the agent reads the artboard and reports coverage, additions and composition conflicts | Agent | The human has the report |
| 5 | **Approve** the artboard, or iterate in the design session and repeat step 4 | Human | Approval recorded in `handoff.md` with the artboard link and version; PNGs saved |
| 6 | **Handoff**: components, values from the artboard source, decisions; decisions written back to requirements | Agent | A builder needs nothing but the note and the artboard |
| 7 | **Build** as drawn, with a story per state, in a fresh session | Agent | Every inventory row is built; anything not buildable as drawn was raised |
| 8 | **Fidelity review** by an agent that didn't build it (`docs/agents/visual-check.md`) | Agent | Every difference is fixed or recorded as a decision the human accepted |
| 9 | **Sign off** the screen | Human | |

Steps 2 to 6 are `.claude/skills/design-prototype/UI.md`; steps 7 and 8 are its `BUILD.md`.

### The `/design` brief

`/design-prototype` writes it into `handoff.md`; its shape:

> Using the **Wellkin** design system, design `<screen>` starting from `<closest screen or core component>`. Draw artboards at 1440 and 390 wide for each state below. Read `UI_COMPOSITION.md`, `<requirements doc>` and the design system's conventions first. Inventory: `<rows>`. Reference images: `<paths>`. Must not change: `<invariants>`. `<Optional: N structurally different variants.>`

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
