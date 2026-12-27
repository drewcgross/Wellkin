# Copied skills

These skills are copied from Matt Pocock's `mattpocock-skills` plugin (https://github.com/mattpocock/skills, MIT), **version 1.3.1**, so this repo can adapt them. The plugin is disabled for this project in `.claude/settings.json`, so these copies are the ones that load.

We own the copies. Upstream changes are merged by hand when wanted; record the version merged here.

Copied at 1.3.1 (line endings normalised to LF; the Codex-only `agents/openai.yaml` metadata left out): ask-matt, code-review, codebase-design, diagnosing-bugs, domain-modeling, grill-me, grill-with-docs, grilling, handoff, implement, implement-spec, improve-codebase-architecture, pr, prototype, research, retro, setup-matt-pocock-skills, tdd, teach, to-questionnaire, to-spec, to-tickets, triage, wait-what, wayfinder, wizard, writing-for-agents.

## Local changes

<!-- One line per changed skill: the skill, what changed, the issue. -->

- prototype: stays the lightweight prototype; its UI branch is for variations inside an existing pattern and points larger UI work to design-prototype; decisions are written back to requirements (#302).
- wayfinder: prototype tickets about a new screen, component, redesign, layout or theme go to design-prototype (#302).
- grill-with-docs: settled decisions are written into the feature's requirements doc (#302).
- code-review: the requirements doc is part of the spec; the Spec axis reports requirements drift (#302).
- design-prototype, ui-audit: new, not from the plugin (#302).

`the-perfect-codebase` is not from the plugin.
