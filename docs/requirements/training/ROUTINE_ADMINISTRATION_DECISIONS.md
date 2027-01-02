# Wellkin — Routine administration decisions (#297, #331)

Part of the [Routines requirements](ROUTINE_REQUIREMENTS.md).

How administrators maintain system routines and groups of routines. They refine R-1, R-9 and R-11 for administration; what users see is in [Routine browse decisions](ROUTINE_BROWSE_DECISIONS.md). The rules for groups were revised with their [approved administration design](ROUTINE_PRESENTATION_DECISIONS.md#the-approved-designs) (#331), and replace the ones first settled in #296 and #297.

## Where

* The Training catalogue gains two tabs after Exercises: **Routines** and **Routine groups**. The order is Exercises, Routines, Routine groups, Equipment, Activity categories, Exercise families, Built-in definitions. Users get no groups tab: groups show in their routine catalogue, as designed in #296.
* Groups are edited on their own tab, not in the routine editor, because a group's name, description and order belong to no single routine.

## System routines

* Administrators use the same browse, detail and editor screens as users, over Wellkin's routines, as the Exercises tab does (ADR 0012). There are no favourites, personal tags or equipment fit. Edit, Retire and Restore, "Show retired routines" and "Includes a retired exercise" are offered.
* A system routine uses system exercises only. The editor offers no others, and the server refuses them.
* **Not ready:** a system routine that isn't ready (R-10) is hidden from users' catalogue, and marked "Not ready" in administration. A group that holds one is hidden from users as a whole (see Who sees a group). This follows from readiness; nothing is stored, and there is no draft or publishing state. If a routine users already have becomes not ready, a favourite or direct link still opens it.
* **Becoming not ready:** saving a change that makes a system routine not ready warns first, naming the visible groups it would hide. It never blocks. It asks "Save and hide from users?": "Upper body two won't be ready to use, so users won't find it in their routines.", then, only if there are any, "These groups will be hidden too:" and their names. Its actions are Save and Keep editing.

* **Only a ready routine asks:** saving one that already wasn't ready asks nothing, as users don't find it. A new one asks nothing either; it says "Not ready" in the editor, in the list and on its page.
* **What isn't there:** a private routine's address in the Training catalogue says "This routine isn't available", the administrator's own included. The page doesn't say "Wellkin routine", as every routine there is one. Equipment is listed as needed, never as missing.

## Dependencies

* **An exercise's page** in the Training catalogue has a lasting "Used in routines" list: the active system routines that use it, each linking to its administration page. It marks a routine whose adopted meaning differs from the exercise's current one (ADR 0015). There is no filter for changed exercises, and saving an exercise asks nothing extra.
* **Retiring a system exercise** lists the same routines in its confirmation (#294).
* **Retiring a system routine** lists its groups in the confirmation, each linked, and says which would become hidden from users, because fewer than 2 routines would be left. It never blocks, and never edits or retires a group. It asks "Retire Upper body two?": "Users can't find it any more. Anyone already using it can keep using it.", then the groups, each marked "Will be hidden from users" where that is so.
* **A routine's page** in the Training catalogue lists the groups it is in, each linked.
* Nothing about private routines is shown, not even a count.

* **Used in routines, in detail:** a routine on an older meaning says "Uses an older version of this exercise". With none, the page says "No system routine uses this exercise." and the confirmation adds nothing. If the list can't be loaded, both say so with Try again, and Retire stays possible.

## Groups of routines

* A name is required, up to 80 characters, and unique among groups, ignoring case. Retired groups count too, as restoring one brings its name back. A description is optional, up to 300 characters.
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

A user who opens the address of a hidden or retired group sees "This routine group isn't available" with the link "See all routines", as for a routine that isn't available.

### Editing a group

* A group opens straight into its editor, on its own page and address. Back returns to the same place in the list.
* Routines are put in order by dragging, by keyboard, or with Move up and Move down in the routine's menu, so dragging is never the only way. Each keyboard step is announced. `UI_COMPOSITION_BEHAVIOUR.md` records dragging as a pattern (Reordering by dragging).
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

Decided on the prototype (`prototype/331-routine-groups-admin-build`), accepted on 2026-12-30:

* **Save or discard first** (Retire or Restore with unsaved changes) asks "Save your changes first?", with Save changes, Keep editing, and "Discard changes" as a link above them.
* **Coverage with no ready routine** shows the board's line, "Prescribed working sets across the 0 ready routines, counting each routine once.", above "No ready routines to count." With one ready routine the line reads "the 1 ready routine, counting each routine once".
* **A new group on a phone** opens with the library shut. Board 28, which draws it open, is not followed.
* **A refused save** moves focus to the name, so the green focus fill shows with the red error line.
* **Focusing the name** never moves what is below it: the field holds 1px for its thicker line, on focus and on error. An error's own line of text may push it down, as on every Core field.
* **Error text** looks the same on every field: the name's follows Core's, bold with an icon. The boards' plain text, which the prototype still shows, is not followed.
* **Core, every module, fixed with the full build:** the tab row scrolls to the current tab on a phone (the prototype does it itself), and toasts show in the body font, not the system font. Built (#337): 60px of the tab before stays in view, less when the current tab is too wide to show whole beside it. The rule under the tabs runs to the right edge once the content reaches its width cap (#329).
* **The wide list's hover and focus outline** reach 8px past the row's text on each side, as on the stacked rows, so they never touch it. The canvas, where they do, is not followed.
* **Muscles with equal sets** in the coverage are listed by name, so reordering routines never moves them. The canvas, where they follow the routines' order, is not followed.
* **Core's look is kept** where the boards differ slightly: the breadcrumb's 48px lines, the rounder focus ring on a sheet's Close, and the focus ring on a dialog's first button.

### Decided while building (#352)

* **The group list's table** stays local, as drawn. Core's `ItemTable` was considered again: this list stacks its columns on a phone and puts diagrams in one of them, which no other list does.
* **At most 200 groups**, retired ones included. Past that a new one isn't saved, and the editor says why.
* **A new group may lose its only routine**, as nothing is stored yet; a saved one may not. A saved group's only routine has no menu, as it can't be moved or removed.
* **Which groups a routine is in** leaves out retired groups, on its page and in both confirmations: users don't see them, so nothing changes for them. With none, the page says "This routine isn't in a group." and the confirmations add nothing.
* **While those groups load**, Retire and Save wait. If they can't be loaded, the confirmation says so with Try again, and both become possible, as for "Used in routines".
* **Several routines not ready:** the status names each, in place of "Review routine". Each opens its preview (#353).
* **Retiring a group** shows a toast without Undo: Restore is on the same page.
* **Muscles and times** in the list and the editor follow the users' group cards: the same order, the same rounding and "+1" past three muscles. The boards, which name a fourth and round otherwise, are not followed.
* **The list's diagrams** are left out only where two pairs don't fit side by side, as beside the rail on a 320px phone. The users' rows have none on a phone.
* **A routine's page** lists its groups after the steps, not in the side panel.
* **A routine that keeps a group from saving** because it left the catalogue is marked on its own row too: "No longer in the catalogue. Remove it to save."
* **Core's focus rings, accepted for now:** the green ring a refused name shows beside its red line, the ring round the save bar's message when focus moves to it, and the ring round the library's or preview's title, or where focus returns, as one opens or closes.

### Decided while building (#353)

* **Dragging** has no library behind it: a pointer, touch and keyboard hook local to Training, as in the prototype.
* **Coverage counts as the routine's page does.** A routine that is only stretches has none of its sets counted there, so it adds none here either: its exercises are named under "Activities without working sets", and its row says what it stretches. The boards that count Hip and shoulder mobility are not followed.
* **A continuous run has no working sets** to count, here or on the routine's page: see [Working sets by muscle](ROUTINE_BROWSE_DECISIONS.md#working-sets-by-muscle-r-7). It is named under "Activities without working sets". Interval and boxing rounds do count, so walking done only between intervals, and shadowboxing in rounds, aren't named there as boards 45, 46, 51, 52, 55 and 56 have them.
* **"Add routines"** goes while the library is beside the editor, and stays while only a preview is. Its row keeps its height, so nothing below moves; the boards, where the list rises a little, are not followed.
* **Closing a preview** opened from the library returns to the library, with its search, scroll and focus. One opened from the group's own routines returns to where it was opened. On a phone the preview's sheet replaces the library's, never covers it.
* **The preview shows what the routine's page does**: its note, each set's own targets and notes behind "View sets", and the notice on a retired or removed exercise. The reminder of the recovery that ends a long series on a phone is left out.
* **In the preview**, muscles with equal sets keep the routine page's order, notes keep its icon, and an empty series its words. Only the coverage lists equal muscles by name.
* **A group's only routine** keeps its handle, though it has nowhere to go, so its row looks like the others.

### Decided in the final review (#336)

* **The library keeps its search and scroll** while the editor is open, as the routine editor's does: closing and opening it returns to the same place.
* **At most 100 routines in a group.**
* **Retry and Reload in a toast** ask about unsaved changes first, as the page's own Retire, Restore and leaving do. So does a reload when something was changed while the newer version was being read.
* **One at a time:** saving, retiring, restoring and reloading a group never overlap, wherever each is asked from. Once one starts, what an earlier failure's toast offered goes.
* **Undo** after removing or moving a routine gives focus to that routine.
* **A retire or restore whose reply is lost** counts as done when trying again finds it already so. In a group, saving finds it too, and goes over it with the changes kept. The same holds for routines, system or the user's own.
* **An activity is named under "Activities without working sets"** when one routine has it without working sets, though another routine has working sets of it.
* **When activities' names can't be loaded**, the coverage says how many there are instead: "Activities without working sets: 2."
* **A muscle only warmed up** isn't shaded or counted in the coverage, and its exercise is named. Where another routine has it as secondary, it is shaded as secondary.
* **A long list in a confirmation** to retire has a shadow along its foot while there is more of it below.

## Starter routines and groups

* Starter routines and groups import like the baseline exercises: from code, insert-only on migrate, under permanent keys, so administrators' changes win. A step keeps what its exercise recorded when the routine was written, so changing or retiring an exercise never stops a migrate; the routine shows it as changed, like any other. A starter group is left out while another of Wellkin's groups has its name.
* The first starter group, **Home strength bootcamp**, level Intermediate, is modelled on how P90X is structured: 12 routines meant to be used together, across all its phases, in one group. Its routine names, wording and exercise sequences are Wellkin's own, its exercises are the Training catalogue's, and the P90X name doesn't appear in the app (#245). Its schedule isn't represented; that belongs to plans.
* **In the group:** Legs and back; Boxing conditioning; Chest, shoulders and triceps; Stretching; Back and biceps; Jump training; Core; Shoulders and arms; Yoga and balance; Full-body core; Chest and back; Cardio mix, in this order, which is Wellkin's own. The equipment is dumbbells and a pull-up bar. Each is about 60 minutes with warm-up and cooldown, except Yoga and balance (about 90) and Core (about 15).
* **A second group, Cardio endurance** (#354), level Intermediate, on foot only: Easy run; Tempo run; Hill repeats; Long run; Recovery walk.
* **In no group:** Running intervals and Day hike, which cover pace, distance and a routine with no targets.
* What was approved, and where it lives in code, is in [Starter routines and groups](../../training/starter-routines.md).
* **Exercises to add** to the baseline, by its authoring rules (#247): Jump squat, Skater jump, Jump lunge, High knees, Dumbbell bent-over row, Dumbbell floor press, Wide push-up, Doorway chest stretch, Boat pose, Warrior I pose, Chair pose and Supine twist. The baseline had no jumps, and its dumbbell rows and chest presses need a bench.
* A person reviews every sequence, and the group's name, before it goes into code (#298).
