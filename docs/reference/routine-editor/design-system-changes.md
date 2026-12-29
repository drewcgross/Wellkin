# Routine editor: design system changes

Part B of the human's final brief (2026-12-28), with what the canvas settled. Read with [`build-handoff.md`](build-handoff.md).

About 900 fields on the approved boards are drawn by hand; none use the shared form field. Before the editor is built, move the components below into `@wellkin/core/web`, each with a Storybook story, then re-sync the design system. Don't edit the design system artifact by hand. The canvas values to start from are in `build-handoff.md` (Field looks, Save bar on the routine editor).

## Shared components

| Component | Add | Notes |
|---|---|---|
| **Form field** | Look: outlined (default), table, inline | Table and inline are underlined. All need hover, focus and a 44px touch area. |
| | Unit position: inside (default), outside, none | Existing Goals and Biometrics fields keep the unit inside. |
| | "Missing" state, in amber (`--wk-warning`) | Separate from error. Used here for an empty instruction and an empty series. |
| | Label hidden visually but still read aloud | For table cells, whose heading is the column's. The hidden label names the unit where it adds one: "Load (kg)", but "Reps" and "RIR". |
| **Time field** (new) | The rules below | Built on the form field. Settings for what a bare number means, and for plus and minus. |
| **Save bar** | One-row layout on phone | About 72px for unsaved, saving, saved, clean and Undo; the text may take two lines. A failure, or a conflict, puts the message on its own row with the buttons in one row below; no button label wraps. Applies to every screen with a save bar. |
| | Optional Undo message slot | Not the general `secondary` slot. Shown instead of "Unsaved changes", which returns when it ends: `Push-up removed · Undo`. A long message may take two lines on phone; Undo stays visible. Announced to screen readers. Only the routine editor uses it. |
| | No colour change | It stays amber with dark text. Preferences, Personal details and Equipment look the same on wide screens. |
| **Side sheet** | Option to stay full screen up to a chosen width | The tablet library needs it up to 1279px; now it stops at 640px. |
| | Bottom sheet for phone | For the exercise preview: a heading, scrolling content and a pinned action. |
| | Room for the close button's focus ring | A pinned header never covers the ring while the list scrolls. |
| | Footer at the foot of the screen on phone | When the content is short, "Done" and "Show 8 exercises" stay at the bottom, not mid-screen. |
| **Breadcrumb** | Better wrapping of long names on phone | A wrapped line never starts with "/": the separator ends the line before it, and the current page never breaks. |
| | Separator spacing | A space's width (4px) before the slash and 8px after, as `" /"` draws it, not 8px each side. Done in core. |

- **Discard confirmation**: no new component. The routine editor opens the existing `ConfirmDialog` (`core.unsavedChanges.*`) before it discards. Don't build it into the save bar.
  - **Check on the built screen** (the boards can't show it): the confirmation opens with focus on "Keep editing", Esc keeps editing, and focus then returns to Discard.
- **Menu**: no new option. `ActionMenu` is already white; make sure it keeps its light colours when opened inside the dark series card, then drop the editor's local override (the canvas captures the light tokens at the page root as `--wk-l-*`). Its minimum width is 220px, as the canvas draws it, not 160px (`min-w-40`); the prototype widens it locally until core does.
- **React fix**: the canvas copy of `bundle.js` carries a small "canvas compat" patch for older React versions. The design system's copy lacks it, so the next canvas could hit the same error. Add it in `.design-sync/build-dist.mjs` or elsewhere in the sync, **not** in the app.
- **Keep local to the routine editor**: series cards, the set and round tables, the round count, and "Adding here".

## Time field

How times display is in `COPY_VOICE.md` (Lengths of time). The field:

- One text field holds the whole value, including `min` when it applies. No `min` or `sec` label beside or inside the box.
- Sized for `10:00–12:30`, tabular numerals. Every time field takes typing, ranges included; plus and minus are shortcuts, never the only way in.
- Leave the text alone while typing. Tidy it when the user leaves the field or presses Enter.

| Typed | Becomes |
|---|---|
| `5 min`, `5m`, `5 minutes`, `5:00` | `5 min` |
| `90s`, `90 sec`, `1:30`, `1.5 min`, `1:30 min` | `1:30` |
| `2-3 min`, `2 to 3 min`, `2 – 3 min` | `2–3 min` |
| `60-90s`, `1-1:30` | `1:00–1:30` |
| `3-2 min` | `2–3 min` (reordered, no error) |
| `1h`, `1:15:00` | `60 min`, `75 min` |
| `0` | Empty |

A number with no unit depends on the field (setting):

| Field | Meaning | Example |
|---|---|---|
| Warm-up, cooldown, cardio outside a series | Minutes | `45` → `45 min` |
| Timed hold, such as a plank | Seconds | `45` → `0:45` |
| Rest, all recovery, cardio inside a series | 15 or more is seconds, below 15 is minutes | `90` → `1:30`, `2` → `2 min` |

For a range, the larger number decides: `60-90` in a recovery field becomes `1:00–1:30`. If either end has a colon, bare numbers are minutes.

**Plus and minus** (setting): only recovery between rounds has them. Each press changes the time by 15 seconds; a range moves as a whole (`1:00–1:30` → `1:15–1:45`). Never below zero; reaching zero empties the field. Display follows the rules after every press: `1:45` → `2 min` → `2:15`.

**Empty and invalid**: an empty field shows a muted `–`, never `0 min` or `0:00`, and is never flagged (see Ready in `ROUTINE_EDITOR_DECISIONS.md`). Text that isn't a time, such as `abc` or `1:75`, stays as typed; once the user leaves the field it shows "Enter a time like 1:30 or 2–3 min."

**Pace** uses the colon form with its unit outside (`5:30–6:00` min/km) and never becomes `6 min`. Screen readers hear words: "1 minute 30 seconds", "2 to 3 minutes".
