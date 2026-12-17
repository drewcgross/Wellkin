# UI composition

How Wellkin's screens are composed: hierarchy, navigation, layout, interaction and feedback. Every screen, in every wellness module and system module, follows it. Vocabulary follows `GLOSSARY.md`.

## 1. Purpose and scope

Each document owns one concern:

| Document | Owns |
| --- | --- |
| Brand and style guide (`docs/reference/Wellkin_Brand_Style_Guide_v0.1.pdf`) | Visual identity: colour, typography, iconography, styling |
| This guide | Hierarchy, navigation, layout, interaction, feedback |
| Requirements | User capabilities, scope, outcomes |
| `CODING_STANDARDS.md` | Engineering quality and implementation |
| `COPY_VOICE.md` | On-screen text |

This guide says what a good outcome is, never how to build it. It names no framework, component or class, and no pixel value or breakpoint: a screen is "narrow" or "wide", and the widths to screenshot live in `docs/agents/visual-check.md`. It holds no rule for one wellness module; Biometrics, Goals and the Content Studio use the same patterns. Short **Administration** notes mark where administration screens differ.

### How to use it

1. Read section 2 before building or reviewing any screen.
2. Pick the page pattern (section 5) the screen uses and name it in the ticket or PR.
3. For each interaction, read its pattern in section 6; for states, section 7; for wellness data, section 8.
4. If no page pattern fits, or a mockup conflicts with this guide, follow section 10.

Binding strength:

- **Enforced at review**: the principles in section 2 and every **Avoid** item. Breaking one is a finding, like breaking a coding standard.
- **Guidance**: **Use when** and **Composition**. Depart from them with a reason stated in the PR.

Every page and interaction pattern uses the same headings: Purpose / Use when / Don't use when / Composition (including narrow screens) / Interaction / Avoid / Examples. Examples name real Wellkin screens, plus at most one planned screen.

## 2. Foundational principles

1. **User intent determines hierarchy.** The task the user came to do leads the screen; everything else supports it.
2. **Progressive disclosure.** Show what most users need now; reveal the rest on demand, one step away.
3. **Minimize interaction burden.** A common task takes few steps, little scrolling and no needless confirmation.
4. **Consistent interactions.** A similar action looks and behaves the same in every module.
5. **Intentional use of space.** Group related things and size each element to its content. Empty space separates meaning; it never pads a sparse page.
6. **User autonomy.** Recording is the user's choice. Optional stays optional, and the user decides what matters to them.
7. **Nonjudgmental presentation.** A gap, a change or a missed check-in is shown as a fact, never as a failure or a fault. **Administration**: applies to wellness data only.
8. **Honest representation.** Show what is known, and how recent and how certain it is. Never fill a gap with a guess or imply more precision than the data has.
9. **Accessibility by design.** Every pattern works by keyboard and with assistive technology, with understandable labels, visible focus, and meaning carried by more than colour.

Where principles compete, use judgment and state the trade-off in the PR.

## 3. App frame and navigation

Global navigation and user access in the app frame, destinations labelled by user purpose, orientation from list to detail, and navigation and a back path on narrow screens.

## 4. Information hierarchy and layout

Page and section headings, primary and secondary actions, supporting information beside its subject, read-only versus editable, cards as meaningful units, and content width.

## 5. Page composition patterns

Dashboard, Sectioned settings, List and detail, and Focused task.

## 6. Interaction patterns

Choosing inline, dialog, drawer or dedicated-page editing; explicit versus immediate save; destructive actions; unsaved changes; search and filtering.

## 7. Application states and feedback

Empty, loading, success and recoverable error.

## 8. Wellkin-specific patterns

Measurement presentation, temporal comparisons, data collection, goal presentation, missing information, notes the user writes, and trend direction in context.

## 9. Responsive design and accessibility

Narrow and wide screens, keyboard and assistive technology.

## 10. Pattern evolution and governance

The guide grows from real needs. A new pattern enters when a screen needs it, never in advance.

### A page with no pattern

Every UI ticket and PR names the page pattern it uses. When none fits, stop before building the page and file a pattern-proposal issue labelled `ready-for-human` that describes the need the existing patterns don't meet. Build the page once the guide has the new pattern. A few single-use patterns are an accepted cost.

### A new interaction

Inside a page, design a new interaction against the principles and record the decision, with its reason, in the PR. When the same need comes up again, promote the interaction into section 6 in that change.

### A mockup that conflicts with the guide

A conflict between a mockup in `docs/reference/` and this guide is always raised, and a human picks one outcome:

1. **Change the mockup** to follow the guide.
2. **Amend the guide** with a new pattern or variation, in the same change.
3. **Record an exception**, with its reason, in the mockup's README.

A second exception of the same kind is not allowed: it forces outcome 1 or 2.

- **Building**: stop on that layout decision, raise the conflict on the issue and label it `needs-info`. Carry on with the rest of the work.
- **Reviewing**: a conflict nobody raised is a finding.
- **Designing**: check a new mockup against this guide before tickets are cut from it.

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
| Workouts | Recording on a phone, active sessions, routine building, exercise selection |
| Nutrition | Recording several items, food discovery, meal composition |
| Agent integration | Conversations, recommendations, approvals, contextual help |
| Social | Sharing, privacy indicators, collaboration, positive engagement |
