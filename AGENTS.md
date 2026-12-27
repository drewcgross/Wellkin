# AGENTS.md

## Agent skills

### Issue tracker

GitHub Issues on `drewcgross/Wellkin`, via the `gh` CLI. See `docs/agents/issue-tracker.md`.

### Triage labels

Default labels: `needs-triage`, `needs-info`, `ready-for-agent`, `ready-for-human`, `wontfix`. See `docs/agents/triage-labels.md`.

### Domain docs

Single-context: root `GLOSSARY.md` + `docs/adr/`. See `docs/agents/domain.md`.

## Before a change is complete

Run `pnpm check`. A change is complete only when it passes; the pre-commit hook runs the same gates on staged files. Run it as a background task and act on its exit notice; when you must read its log, the last line is always `pnpm check exit <code>`.

- `CODING_STANDARDS.md`: rules every change follows, enforced at review; its Persistence and Frontend sections are in `docs/coding-standards/`. Read all three in full before reviewing code; while writing code, read only the section a question falls under.
- `COPY_VOICE.md`: how on-screen text reads. Read before writing or reviewing UI text.
- `ADMIN_COPY_VOICE.md`: how administration screens read, where they differ from `COPY_VOICE.md`. Read before writing or reviewing administration UI text.
- `UI_COMPOSITION.md`: how screens are composed: hierarchy, navigation, layout, interaction and feedback. Read before building or reviewing UI.
- `docs/process/design-loop.md`: design first, then build. Read before a new screen, a redesign, a layout or hierarchy change, or theme work; fixes, copy and tweaks an existing pattern covers skip it.
- `docs/agents/visual-check.md`: screenshot a UI change and review its fidelity to its design. Read before building or reviewing UI that has a design in `docs/reference/`.
- `docs/agents/dev-stack.md`: the shared local Postgres, E2E stacks and worker count, and agent worktree cleanup. Read before starting the dev stack, seeding, changing E2E setup, or removing worktrees.
- `docs/requirements/<module>/`: what a feature must do: its fields, states, decisions and open questions. Read before building or changing a feature; write each decision back to it in the change that makes it.
- `GLOSSARY.md`: domain vocabulary. Use its terms in code, docs and tickets.
- `docs/adr/`: hard-to-reverse decisions and why. Read before changing architecture, boundaries or tooling.
