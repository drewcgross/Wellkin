# Requirements docs are living; designs are temporary

What a feature must do (its fields, states, decisions and open questions) lives in `docs/requirements/<module>/`, committed and updated in the change that alters it, because it is the one thing neither code nor stories can show and agents need it before a design or a build. Designs (reference images, approved artboards and their handoff note) live in `docs/reference/<feature>/` only until the screen ships, and the shipping PR deletes them: after that the Storybook stories and the app are the record, and a committed design would only drift from them. Principles stay permanent: `UI_COMPOSITION.md` and the brand guide.

## Considered Options

- **Requirements kept out of git, temporary**: the original stance, to avoid stale docs. Rejected: they were committed anyway because agents kept needing them, and decisions were lost when only issues held them.
- **Designs kept permanently**: rejected. Built mockups diverged from the screens, and a reader can't tell which is true.

## Consequences

- Requirements hold only what code can't show, so they go stale slowly. `/grill-with-docs` and `/prototype` write decisions back as they're made; `/code-review`'s Spec axis flags behaviour changes with no matching requirements edit.
- A design's known deviations, and composition exceptions, are recorded in the requirements doc, which outlives the design.
