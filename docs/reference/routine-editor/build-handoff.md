# Routine editor: build handoff

What the build session needs alongside the approved canvas. Read with `handoff.md` (Inventory, Decisions) and [`design-system-changes.md`](design-system-changes.md) (what moves into `@wellkin/core/web` first).

**Revised for the full build** in [`ROUTINE_EDITOR_DECISIONS.md`](../../requirements/training/ROUTINE_EDITOR_DECISIONS.md#revised-for-the-full-build) overrides the approved boards and the prototype where they differ, including this note's "the board wins".

- **Canvas**: https://claude.ai/artifact/3NhwQPeNU8B9HGKf7LFXB7, approved at version `1798489517-7374`. Each board is `project/<Board>.dc.html`; its markup is the source for every value below. Where this note and a board differ, the board wins.
- **PNGs**: [`approved/`](approved/README.md), one per board, in canvas order.
- **Copy**: the canvas puts text through keys under `app.routine.*`. Use the Training module's own namespace in the build; the English is final.
- **Widths**: wide is 1440 (library beside the editor from 1280), tablet 1024 (library full screen), phone 390, and 320 where the phone layout tightens.

## Components

Each element on the boards, and what renders it. "Local" means markup on Wellkin tokens, owned by the routine editor.

| Element | Renders it | Notes |
|---|---|---|
| App frame: top bar, rail, main | Existing app shell | Rail 96px; Training current. A phone hides the rail (focused task). |
| Breadcrumb | `Breadcrumb` | Trail is the routine name (or Training for a new one), current "Edit routine". Phone wrapping: see the design system changes. |
| Routine name | Local `textarea` (inline look) | Heading font, `--text-4xl` wide, `--text-3xl` phone, `--text-2xl` at 320. Wraps; placeholder "Name this routine". Error under it. |
| Level | Choice, inline look, label left | Not specified, Beginner, Intermediate, Advanced. |
| Description, routine note | Local `textarea` (outlined look), label above | Behind "Add a description" and "Add a note" (`AddAction`). The note's hint: "Separate from the description: shown to you as you start the routine." |
| "Steps" and its status | Local | `h2` `--text-2xl`; "Ready to use" with a success icon, or, since #336, one line saying what stops it, with no list or links (`role="status"`): see [Errors and missing details](../../requirements/training/ROUTINE_EDITOR_SAVING_DECISIONS.md#errors-and-missing-details). |
| Warm-up, Rest, Cooldown | Local row: icon, label, time field (inline look), `ActionMenu` | Optional note below in an outlined textarea. |
| Instruction | Local row: icon, label, `textarea` (inline look) | Missing state when empty. |
| Exercise card | Local card | `--radius-xl`, 1px `--wk-border`; 2px `--wk-warning` when marked, 2px `--wk-primary` when highlighted (just added or moved). |
| Card heading | Local | Number (muted, tabular), `h3` `--text-lg`, summary line below, `Button` link (Done, Edit sets) and `ActionMenu`. |
| Sets, target, load, RIR | Form field (outlined look), unit outside | Target choice is core `Select`: Reps, Time, To failure. |
| Set table (wide) | Local `table` | See Layout. Fields in the table look. |
| Set list (phone) | Local grid list | See Layout. |
| Series | Local `section` on `--wk-brand-surface` | See Layout. Members are `h4` rows lettered 1a, 1b. |
| Recovery between rounds | Time field, inline look, with minus and plus icon buttons | Labels "15 seconds less recovery", "15 seconds more recovery". |
| Retired or updated notice | Local line with a `Button` link | Got it, Replace. |
| Each side tag | Local pill | 24px high, 1px `--wk-border-strong`, `--text-sm`. |
| Estimate | Local text | "Estimated duration: 27:30–30:00"; screen readers hear words. |
| Add a step | `Button` secondary ×6 in a `role="group"` | Exercise, Series, Warm-up, Cooldown, Rest, Instruction. |
| Add set, Add warm-up set, Add a note, Add to series | `AddAction` | |
| Step, set and series menus | `ActionMenu` | Items below. Keeps its light colours inside a series. |
| Save bar | `SaveBar` | `dirty`, `saving`, `saved`, `failure`, `onDiscard`. Sticky at the foot of main, never over the add-step row. |
| Undo | Save bar Undo slot (design system changes) | `Push-up removed · Undo`, in place of "Unsaved changes" until it ends. Long messages take their own row on phone. |
| Discard asks first | `ConfirmDialog` with `core.unsavedChanges.*` | Board 49. Not part of the save bar. |
| Library, wide | `ContextualPanel` "Exercise library" | From 1280. Held at window height: title, destination and search stay put, the rest scrolls. |
| Library, phone | `Sheet` "Exercise library", Done in the footer | Filters in their own `Sheet` "Filters" with Clear as its action and "Show 8 exercises". |
| Library, tablet | Full-screen layer, content 880px max | Becomes the side sheet's full-screen option. |
| Destination banner | Local | "Adding to #1 - Superset" with "Add to end" (or "End of routine"); `--wk-accent-surface`. |
| Search | `SearchField` "Search exercises" | |
| All / Favourites | `PillToggle` | |
| Filters | Local disclosure groups with checkboxes in two columns | Count badge; "Fits my equipment" checkbox. |
| Category groups | Local disclosure (`h3` button, `aria-expanded`) | Count on the right; "Show 58 more". |
| Library row | Local button, favourite star, add icon button | "In routine" mark under the name. |
| No match | Local | `role="status"`: "No exercises match “zercher” with these filters." / "Try another name, or take the filters off." / `Button` secondary "Clear search and filters". |
| Exercise preview | Wide: local popover `role="dialog"`, 400px, left of the panel. Phone: bottom sheet | Body figure in `--wk-figure-*` tokens, Primary and Secondary key, add action pinned. |
| Move into a series | `Dialog` "Move Push-up into a series" | Choices are the series (members listed) or "A new series" ("Starts a series with Push-up in it"); Cancel, Move. Boards 28, 29. |

## Layout

Spacing is `calc(var(--spacing) * n)`; values below give n.

**Page.** Main padding 8 wide, 6 tablet, 4 phone; bottom 8. Content max 1440. Heading block gap 4 wide, 2 phone. Wide header: grid `minmax(0, 1fr) auto`, gap 8, name and level bottom-aligned. "Steps" heading: margin-top 8 wide, 5 phone, then 3.

**Step list.** Gap 3 between steps. Card padding 5 wide, 4 phone, `4 3` at 320. Card body indented 8 wide, 0 phone; its fields wrap with gap `2 4`.

**Supporting step row.** Icon cell 7 wide; label 24 wide, 20 phone; then the field and the menu. Row gap 3 wide, 2 phone, 1 at 320. Side padding 3 wide, 1 phone.

**Set table, wide.** `border-collapse: separate`, full width, rows 48px. Columns: Set (row header), the target heading (Reps, Time or Target by R-4), the columns in use (Load (kg), RIR, Distance (m), Pace / 100 m), "Recovery after set", actions. Cell padding right 4; headings `--text-sm` muted. Warm-up rows have no tint; label muted; a rule (1px `--wk-border`) after the last warm-up. The last set has no recovery. A set note sits in a row of its own under its set.

**Set list, phone.** One grid per set: first column 32px (28 at 320; 52 for Round), target `minmax(96px, 1fr)` (84 at 320; `calc(11ch + 14px)` when any set is timed), load 68px (44 at 320), RIR 36px, distance `minmax(0, 1fr)`, pace `minmax(0, 1.4fr)`, menu 44px; column gap 4px. One aria-hidden heading row above. At 320 "Load (kg)" breaks after "Load". Recovery on its own muted line, indented past the first column: "↳ Recovery" plus a time field.

**Series.** `--radius-2xl`; padding 5 wide (bottom 4), 4 phone (bottom 3), `4 3` at 320. Selected or "Adding here": 3px `--wk-primary` outline, offset 3. Missing: 3px `--wk-warning`, offset 2. Wide body: grid `296px minmax(0, 1fr)`, gap 8, indented 8. Left: rounds (heading font 700, `--text-5xl` wide, `--text-4xl` phone, "rounds" `--text-xl`), the hint, a rule, recovery (`--text-2xl`). Phone stacks them, gap 3. Members are separated by rules (1px, on-brand-surface at 22%), padding 3; member body indented 9 wide. Inside the series the tokens are remapped:

```
--wk-surface: var(--wk-brand-surface); --wk-text: var(--wk-on-brand-surface); --wk-text-strong: var(--wk-on-brand-surface);
--wk-text-muted: var(--wk-accent-border); --wk-border-strong: var(--wk-accent-border);
--wk-border: color-mix(in oklab, var(--wk-on-brand-surface) 22%, transparent);
--wk-primary: var(--wk-selected); --wk-primary-hover: var(--wk-accent-border); --wk-on-primary: var(--wk-brand-surface);
--wk-bg: color-mix(in oklab, var(--wk-on-brand-surface) 10%, var(--wk-brand-surface)); --wk-warning: var(--wk-selected);
```

"Adding here" pill: 28px high, padding 2.5, `--wk-selected` on `--wk-brand-surface`, `--text-sm` 600.

**Library panel.** Pinned block sticky, padding-top 6 over the panel's own, bleed 6, margin-top -5. Rows 48px min. Tablet layer: header padding `3 6`, content max 880px, footer with Done.

## Field looks

Until the form field gains them (see the design system changes), the canvas draws three looks. Copy these values into the form field, not into the editor.

```
.wkf { min-height: 44px; font-variant-numeric: tabular-nums; padding: 0 6px; }
.wkf-line { border: 0; border-bottom: 1px solid var(--wk-border-strong); border-radius: 0; }           /* table, inline */
.wkf-line:hover { border-bottom-color: var(--wk-text); }
.wkf-line:focus { outline: none; border-bottom: 2px solid var(--wk-focus); background: color-mix(in oklab, var(--wk-focus) 8%, transparent); }
.wkf-box { border: 1px solid var(--wk-border-strong); border-radius: var(--radius-lg); background: var(--wk-surface); padding: 0 10px; }  /* outlined */
.wkf-box:hover { border-color: var(--wk-text); }
.wkf-box:focus { outline: 2px solid var(--wk-focus); outline-offset: 2px; }
[aria-invalid="true"] { border-color: var(--wk-error); border-width: 2px; }       /* underline: 0 0 2px */
[data-missing] { border-color: var(--wk-warning); border-width: 2px; }
textarea.wkf { field-sizing: content; padding-top: 10px; padding-bottom: 8px; resize: none; line-height: 1.5; }
```

- Width is set by content: `calc(<n>ch + 24px)` outlined, `calc(<n>ch + 14px)` underlined, where n is the longest value (at least 2). Time fields use n = 11, enough for `10:00–12:30`. Pace adds 8px, and so does every time field at 320.
- Choices in the underlined looks: `calc(<longest option>ch + 34px)`, with a chevron and 22px right padding.
- Unit: outside, `gap 1.5`, `aria-hidden`; the hidden label carries it, such as "Load (kg)".
- Built in core (#316): the outlined look keeps its 12px padding and proportional numerals, so existing fields don't move; its content width is `calc(<n>ch + 28px)`, room for a flag's 2px border. Tabular numerals are in the underlined looks only.
- Messages: `--text-sm` 600 with an alert icon, `--wk-error` for invalid, `--wk-warning` for missing. The invalid time message: "Enter a time like 1:30 or 2–3 min."

## Menus

Destructive items follow a separator and use `--wk-error`.

| Menu | Items |
|---|---|
| Step | Move up, Move down, Move into a series, Add exercise after, Duplicate, Remove |
| Cardio step | "Go by duration" or "Go by distance" (whichever isn't in use), then the step items |
| Supporting step, instruction | Add a note, Move up, Move down, Add exercise after, Duplicate, Remove |
| Series | Add a note, Move up, Move down, Add exercise after, Duplicate, Remove series |
| Series member | Add a note, Edit rounds, Move up, Move down, Move out of series, Add exercise after, Duplicate, Remove |
| Cardio member | Add a note, Go by …, then the member items from Edit rounds |
| Set | Add a note, Make it a warm-up set, Duplicate, Remove set |

## Save bar on the routine editor

On wide screens the bar is unchanged. Phone keeps one row (the design system change), and these are the canvas's local values until then:

```
.wk-savebar .rounded-b-lg { border-radius: 0; padding: 12px 16px; }
phone, one row:        .flex-wrap { flex-wrap: nowrap; }
phone, failure or long Undo: first child { flex-basis: 100%; }  last child { flex-wrap: nowrap; }  button { white-space: nowrap; }
with Undo:             p[role="status"] { display: none; }   /* the Undo message stands in for "Unsaved changes" */
phone Undo text:       font-size: var(--text-sm);
```

Measured phone heights: clean 69, unsaved, saving and saved 73, Undo 69 (long Undo 123), failed 129, conflict 153. Wide: 69.

## Later additions

The update notes (section 3) added two side sheet changes and a check for the Discard confirmation. They are in [`design-system-changes.md`](design-system-changes.md). On the canvas the library header clears the close button's focus ring before the list scrolls, but not after; the side sheet change fixes that.
