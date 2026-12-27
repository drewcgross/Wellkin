---
name: ui-audit
description: Audit screens against the UI composition guide, from Storybook stories or app routes; reports component, screenshot, rule and finding for each issue.
disable-model-invocation: true
argument-hint: "<story id or route>..."
---

Audit the screens named in the arguments (Storybook story ids, app routes, or both) against Wellkin's composition rules, and write one report. The report is evidence for a human: it files no issues and fixes nothing.

## 1. Shoot

Shoot every target at 1440 and 390, the way `docs/agents/visual-check.md` describes, into `.scratch/audit/<name>/` (`<name>`: a short slug for this audit):

```sh
pnpm shoot --out .scratch/audit/<name> --story <id> <route>
```

Read each PNG directly. A state the targets don't reach (an open menu, an error) needs a story that ends in it; list it as **not audited** rather than guessing.

## 2. Inventory

For each screenshot, list what it shows: the page pattern, each section, each field and its state. When a requirements doc under `docs/requirements/<module>/` covers the screen, mark each of its fields as shown or missing. A missing field is a finding.

## 3. Apply every rule

Read `UI_COMPOSITION.md` and `UI_COMPOSITION_BEHAVIOUR.md` in full, and `COPY_VOICE.md` (or `ADMIN_COPY_VOICE.md` for administration screens) for on-screen text. Apply every enforced rule (the principles in section 2, the rules in sections 3, 4, 7, 8 and 9, every **Avoid** item) and the section 10 review prompts to every screenshot at both widths.

For each finding, find the component that renders the element: search the code for its text key, its story, or its component name, down to `file:line`.

Done when every enforced rule has been applied to every screenshot, and every finding has a component.

## 4. Report

Write `.scratch/audit/<name>/report.md`: the targets, then one table row per finding:

| # | Screenshot | Component | Rule | Finding | Severity |
| --- | --- | --- | --- | --- | --- |
| 1 | `<png path>` | `<file:line>` | `UI_COMPOSITION.md` §4 Actions, or the Avoid item quoted | what is wrong, at which width | blocker / major / minor |

Severity:

- **blocker**: a missing field or state, an accessibility failure, or an enforced rule that misleads the user.
- **major**: any other enforced rule broken.
- **minor**: guidance departed from without a stated reason, or a review prompt answered weakly.

Then **Not audited**: states and widths the screenshots didn't reach. Reply with the report path and the count per severity.
