# UI composition: governance

Section 10 of the UI composition guide: how its patterns change, what to do when a design conflicts with it, and the review prompts. `UI_COMPOSITION.md` holds the layout and composition, and `UI_COMPOSITION_BEHAVIOUR.md` the behaviour; section numbers refer across all three files.

## 10. Pattern evolution and governance

A new pattern enters when a screen needs it, never in advance. A change to an illustrated pattern updates or reshoots its image and story in the same change.

### A page with no pattern

Every UI ticket and PR names the page pattern it uses. When none fits, stop before building the page and file a pattern-proposal issue labelled `ready-for-human` that describes the need the existing patterns don't meet. Build the page once the guide has the new pattern. A few single-use patterns are an accepted cost.

### A new interaction

Inside a page, design a new interaction against the principles and record the decision, with its reason, in the PR. When the same need comes up again, evaluate the existing interaction for promotion into section 6. Promote a common pattern, in that change, only when both uses show a shared interaction that fits them; the first solution isn't the pattern by default.

### A design that conflicts with the guide

A conflict between a design (an artboard or mockup in `docs/reference/`) and this guide is always raised, and a human picks one outcome:

1. **Change the design** to follow the guide.
2. **Amend the guide** with a new pattern or variation, in the same change.
3. **Record an exception**, with its reason, in the feature's requirements doc.

A second exception of the same kind is not allowed: it forces outcome 1 or 2.

- **Building**: stop on that layout decision, raise the conflict on the issue and label it `needs-info`. Carry on with the rest of the work.
- **Reviewing**: a conflict nobody raised is a finding.
- **Designing**: check a new design against this guide before it is approved.

### Review prompts

Review every screen change against these, beside the principles and Avoid items:

- **Intent**: does the user's task lead the screen, and does the named page pattern fit it?
- **Consistency**: does each action look and behave as the same action does elsewhere?
- **Density and hierarchy**: is related information grouped, each control sized to its content, and the page free of needless scrolling?
- **States and access**: are empty, loading, success and error states designed, and does it all work by keyboard and screen reader on narrow and wide screens?
- **Scope and autonomy**: does it ask only for what the user chose to record, and present their data without judgment?

### Roadmap

Patterns are added when real work needs them:

| Stage | Needs |
| --- | --- |
| Current | App frame, settings, forms, catalogues, hierarchy, feedback |
| Workouts | Recording a workout in progress on a phone, building a workout, exercise selection |
| Nutrition | Recording several items, food discovery, meal composition |
| Agent integration | Conversations, recommendations, approvals, contextual help |
| Social | Sharing, privacy indicators, collaboration, positive engagement |
