---
name: ui-audit
description: Audit screens against the UI composition guide, from Storybook stories or app routes; reports component, screenshot, rule and finding for each issue.
disable-model-invocation: true
argument-hint: "<story id or route>..."
---

Audit the screens named in the arguments (Storybook story ids, app routes, or both) against Wellkin's composition rules, and write one report. The report is evidence for a human: it files no issues and fixes nothing.

## 1. Shoot

A screenshot is evidence only of the state it shows. Read each target story's source first: its play runs to the end before the shot, so a story can end past the state it is named for (a dialog closed again, a form saved). Pick stories whose play ends in the state to audit, and note what the story's own wrapper adds (stand-in tabs, a location readout), which is not page content.

Shoot every target at 1440 and 390, the way `docs/agents/visual-check.md` describes, into `.scratch/audit/<name>/` (`<name>`: a short slug for this audit):

```sh
pnpm shoot --out .scratch/audit/<name> --story <id> <route>
```

`pnpm shoot` prints each PNG's path, in order. Read each PNG directly and confirm it shows the state its story names. A state no target reaches goes under **Not audited**, with the story that would reach it.

## 2. Inventory

For each screenshot, list what it shows: the page pattern, each section, each field and its state. When a requirements doc under `docs/requirements/<module>/` covers the screen, check each of its fields against the screenshots: shown and right, shown but wrong (a format, a default, a fallback the requirement sets), or missing. A wrong or missing field is a finding that cites the requirement's id.

## 3. Apply every rule

Read in full `UI_COMPOSITION.md` (layout: sections 2 to 5 and 9), `UI_COMPOSITION_BEHAVIOUR.md` (behaviour: sections 6 to 8) and `UI_COMPOSITION_GOVERNANCE.md` (section 10), and `COPY_VOICE.md` (or `ADMIN_COPY_VOICE.md` for administration screens) for on-screen text. Section 1 of `UI_COMPOSITION.md` sets binding strength: apply every **enforced** rule (the principles in section 2, the rules in sections 3, 4, 7, 8 and 9, the governance requirements in section 10, every **Avoid** item), then the **guidance** and the section 10 review prompts, to every screenshot at both widths.

For each finding, find the component that renders the element down to `file:line`; when a shared component causes it, give the shared component and its call site. On-screen text lives in the text catalogues (`packages/core/src/text/core-catalogue.ts`, `modules/*/messages.ts`): search those for the text's key, and leave out the build copies under `.cache/` and `.design-sync/`.

Done when every rule has been applied to every screenshot, each finding has a component, and each rule that passed is listed.

## 4. Report

Write `.scratch/audit/<name>/report.md`: the targets, then one table row per finding, listing every screenshot it shows in:

| # | Screenshots | Component | Rule | Finding | Severity |
| --- | --- | --- | --- | --- | --- |
| 1 | `<png path>`, ... | `<file:line>` | `UI_COMPOSITION.md` §4 Actions, the Avoid item quoted, or a requirement id | what is wrong, at which width | blocker / major / minor |

Severity:

- **blocker**: a requirement broken (a field or state missing or wrong, a capability the screen claims but lacks), or an accessibility failure.
- **major**: any other enforced rule broken.
- **minor**: guidance departed from without a stated reason, or a review prompt answered weakly.

Then **Passed**: each rule applied with no finding. Then **Not audited**: states and widths the screenshots didn't reach, each with the story that would reach it. Reply with the report path and the count per severity.
