# Wellkin — Routine administration decisions (#297, #331)

Part of the [Routines requirements](ROUTINE_REQUIREMENTS.md).

How administrators maintain system routines and groups of routines. They refine R-1, R-9 and R-11 for administration; what users see is in [Routine browse decisions](ROUTINE_BROWSE_DECISIONS.md). The rules for groups were revised with their approved administration design (#331, `docs/reference/routine-groups-admin/`), and replace the ones first settled in #296 and #297.

## Where

* The Training catalogue gains two tabs after Exercises: **Routines** and **Routine groups**. The order is Exercises, Routines, Routine groups, Equipment, Activity categories, Exercise families, Built-in definitions. Users get no groups tab: groups show in their routine catalogue, as designed in #296.
* Groups are edited on their own tab, not in the routine editor, because a group's name, description and order belong to no single routine.

## System routines

* Administrators use the same browse, detail and editor screens as users, over Wellkin's routines, as the Exercises tab does (ADR 0012). There are no favourites, personal tags or equipment fit. Edit, Retire and Restore, "Show retired routines" and "Includes a retired exercise" are offered.
* A system routine uses system exercises only. The editor offers no others, and the server refuses them.
* **Not ready:** a system routine that isn't ready (R-10) is hidden from users' catalogue, and marked "Not ready" in administration. A group that holds one is hidden from users as a whole (see Who sees a group). This follows from readiness; nothing is stored, and there is no draft or publishing state. If a routine users already have becomes not ready, a favourite or direct link still opens it.
* **Becoming not ready:** saving a change that makes a system routine not ready warns first, naming the visible groups it would hide. It never blocks. The warning isn't drawn: its wording is settled before it is built.

## Dependencies

* **An exercise's page** in the Training catalogue has a lasting "Used in routines" list: the active system routines that use it, each linking to its administration page. It marks a routine whose adopted meaning differs from the exercise's current one (ADR 0015). There is no filter for changed exercises, and saving an exercise asks nothing extra.
* **Retiring a system exercise** lists the same routines in its confirmation (#294).
* **Retiring a system routine** lists its groups in the confirmation, each linked, and says which would become hidden from users, because fewer than 2 routines would be left. It never blocks, and never edits or retires a group.
* **A routine's page** in the Training catalogue lists the groups it is in, each linked.
* Nothing about private routines is shown, not even a count.

## Groups of routines

* A name is required, up to 80 characters, and unique among groups, ignoring case. A description is optional, up to 300 characters.
* A **level** is optional and chosen by the administrator: Beginner, Intermediate, Advanced or Not specified. It is the group's own, not worked out from its routines.
* A group holds system routines only, each at most once, in the administrator's order.
* **Never empty:** a group needs at least one routine to be saved. Its last routine can't be removed: add another first, or retire the group.
* A retired routine can't be added. One retired later keeps its place, so restoring it puts it back. A not ready routine can be added: it is marked, and the editor says it will hide the group.
* **Retired and restored, never deleted,** like the rest of the Training catalogue. Retire asks first; Restore acts at once. A retired group keeps its content, stays in the administration list and is hidden from users. Its routines are left alone.
* Users see groups in alphabetical order. An order set by administrators waits until there are enough groups to need one.

### Who sees a group

Worked out on the server from the group and its routines as they are now, wherever a group is read, and never stored. Retiring, restoring or changing a routine then updates every group by itself.

| The group | Can be saved | Users see it |
|---|---|---|
| Has no routines | No | – |
| Has one routine | Yes | No |
| Has 2 or more, all ready | Yes | Yes |
| Has retired routines, and 2 or more others, all ready | Yes | Yes, without the retired ones |
| Has fewer than 2 left after leaving out retired ones | Yes | No |
| Has any not ready routine | Yes | No |
| Is retired | Yes | No |

The list shows each group as Visible, Hidden or Retired, with the reason. The editor shows one status, always for the routines on screen, and mentions saving only when saving would change what users see.

### Editing a group

* A group opens straight into its editor, on its own page and address. Back returns to the same place in the list.
* Routines are put in order by dragging, by keyboard, or with Move up and Move down in the routine's menu, so dragging is never the only way. Each keyboard step is announced. `UI_COMPOSITION_BEHAVIOUR.md` records dragging as a pattern when it ships.
* Removing or moving a routine offers Undo, by the [routine editor's](ROUTINE_EDITOR_DECISIONS.md) rules.
* Routines are found in a library beside the editor when the page, navigation rail included, is 1180px or wider, and in a sheet below that. The editor is never squeezed to fit it: check by the content's width. A routine can be previewed before or after it is added, in the routine page's own formatting.
* **Primary muscle coverage** counts the working sets prescribed across the group's routines that are ready and not retired, each routine once, by the same counting as "Sets by muscle" (R-7). Warm-up sets and secondary muscles aren't counted, and a series counts one set per round. It names what it leaves out. It describes one performance of each routine: never weekly volume, never a recommendation.
* **Discard asks first**, as in the routine editor; "Discard and reload", after a conflict, doesn't. This is the long editor rule in `UI_COMPOSITION_BEHAVIOUR.md` (Unsaved changes), amended with this design.

### Decided before the prototype build

* **Muscle explanation:** its own component, local to the prototype, not an extension of Core's `Tooltip`. `Tooltip` shows a control's name, hidden from screen readers; the explanation is information found nowhere else on the list, so it is read out, opens on tap as well as hover and focus, and wraps. The full build shares one component with the users' group cards, in Core if another module needs it.
* **Retire or Restore with unsaved changes** asks to save or discard them first. The group isn't retired or restored until then.
* **Coverage with no ready routine** says "No ready routines to count."
* **A new group with no routines** says "Hidden after saving", as every new group users wouldn't see does. The states board's "Hidden from users" is not followed.
* **The group list's table** is local, as drawn. The full build considers Core's `ItemTable` again.

### Raised by the prototype build

Open: each says what the prototype (`prototype/331-routine-groups-admin-build`) does until it is decided.

* **Save or discard first** (Retire or Restore with unsaved changes) isn't drawn. The prototype asks "Save your changes first?", with Save changes, Keep editing, and "Discard changes" as a link above them, because Core's `ConfirmDialog` has two actions.
* **Coverage with no ready routine** keeps the board's line "Prescribed working sets across the 0 ready routines, counting each routine once." above "No ready routines to count.", which says it twice. With one ready routine the line reads "the 1 ready routine, counting each routine once".
* **A new group on a phone:** board 28 draws the library open; the build note opens it only when wide. The prototype leaves it shut on a phone.
* **A refused save** moves focus to the name, so the green focus fill shows with the red error line. The states board draws them apart.
* **Focusing the name** thickens its line from 1px to 2px, as on the canvas, and moves what is below it down 1px.
* **Error text:** the name's is plain, as drawn; the description's is Core's, bold with an icon.
* **The wide list's hover and focus** start at the text's edge, so the focus outline touches the first letters. The canvas has the same rule; only the stacked row was drawn.
* **Equal muscles in the coverage** change places when routines are reordered, as on the canvas. A fixed order for ties would keep them still.
* **Core, every module:** the tab row doesn't scroll to the current tab on a phone (the prototype does it itself), and toasts show in the system font, not the body font.
* **Core's look, kept over the boards':** the breadcrumb's 48px lines, the rounder focus ring on a sheet's Close, and the focus ring on a dialog's first button.

## Starter routines and groups

* Starter routines and groups import like the baseline exercises: from code, insert-only on migrate, under permanent keys, so administrators' changes win.
* The starter group is modelled on how P90X is structured: several routines meant to be used together. Its routine names, wording and exercise sequences are Wellkin's own, its exercises are the Training catalogue's, and the P90X name doesn't appear in the app (#245). Its schedule isn't represented; that belongs to plans.
* A running interval routine and a hike, outside the group, cover pace, distance and a routine with no targets.
* The exact list, and any exercise missing from the catalogue, is settled when the work is sliced (#298).
