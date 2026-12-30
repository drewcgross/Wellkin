# Routine groups administration: handoff

Where an administrator lists, makes, edits, orders, retires and restores groups of routines: the Routine groups tab of the Training catalogue, light theme. Ticket [#331](https://github.com/drewcgross/Wellkin/issues/331) on the Training map (#230).

Sources: T = the ticket. AD = `docs/requirements/training/ROUTINE_ADMINISTRATION_DECISIONS.md` (Groups of routines, unless another section is named). BD = `ROUTINE_BROWSE_DECISIONS.md`. ED = `ROUTINE_EDITOR_DECISIONS.md`. UIC = `UI_COMPOSITION.md` and `UI_COMPOSITION_BEHAVIOUR.md`, by section. ACV = `ADMIN_COPY_VOICE.md`.

## Approval

Approved by the human on 2026-12-30: the boards titled "Groups:" on the "Groups of routines: administration" page of the "Wellkin Biometrics" canvas, https://claude.ai/artifact/1BNEJ3jkukJPvaExKorers, version `1798658603-71d6`. The 73 boards are rendered in [`approved/`](approved/README.md). [`handoff-notes.md`](handoff-notes.md) is the human's handoff: the rules behind the boards and what they don't draw. [`build-handoff.md`](build-handoff.md) maps the boards to components and lists what to raise before building. The build waits until the module's remaining screens are designed.

The inventory below was updated on approval. The artboard review found every row drawn.

Changed by the design, now in AD and BD:

- Groups are retired and restored, never deleted.
- Users see a group only while at least 2 of its routines are left and none is not ready.
- A group has a level of its own, chosen by an administrator.

Challenge to the guide, still to settle: Discard asks first (UIC 6, Unsaved changes). It is a second exception of the routine editor's kind, which UIC 10 doesn't allow, so the guide is amended or the design changes before the build.

## References

For inspiration and for the patterns to reuse, not drawings to copy:

- `training-catalogue/`: the built Training catalogue (Equipment, a retire confirmation, Exercises). The Routines and Routine groups tabs aren't built, so they don't show.
- `../routine-editor/approved/`: ordering and Remove (`26-reorder`, `27-reorder-390`), Undo (`47-undo`, `48-undo-390`), the exercise library as a way of finding and adding (`01-main`, `25-library-390`, `23-library-no-match`), the save bar's states (`34-save-bar`, `35-save-bar-390`).
- `../routines-browse/approved/`: group cards and routine rows as users see them (`43-main`, `44-phone`), a group's page (`35-group`, `39-phone-group`), a retired and a not ready routine (`17-retired`, `16-not-ready`).

## Inventory

### Page and list

| # | Row | Source |
|-|-|-|
| 1 | Training catalogue heading and tabs, with Routine groups current. Order: Exercises, Routines, Routine groups, Equipment, Activity categories, Exercise families, Built-in definitions | AD Where |
| 2 | The tab's description, "Manage Wellkin routines designed to be used together.", and its main action, New group | T; UIC 4 |
| 3 | Every group, in alphabetical order, as users see them | AD |
| 4 | Each group says its name and what is in it: at least how many routines | T; UIC 5 |
| 5 | A group hidden from users, or retired, marked in words, with why: fewer than 2 routines left, all retired, or one not ready | T; AD Who sees a group |
| 6 | A group users see with some of its routines retired: how many show and how many are retired | T; AD; BD Retired routines |
| 7 | A group opens for editing; the open group has an address, and back returns to the list at the same place | UIC 3 |
| 8 | No groups yet: what a group is, with New group | T; UIC 7 |
| 9 | Loading, and failed to load with Try again | T; UIC 7 |

### Group editor

| # | Row | Source |
|-|-|-|
| 10 | New group, and editing one that exists | T |
| 11 | Name, required: empty and too long say so at the field | AD; UIC 7 |
| 12 | Description, optional: absent, short and several lines | AD; BD Groups |
| 13 | The group's routines in order; the order is visible | AD |
| 14 | Each routine: its name and enough to tell it from the others, and a way to open its administration page | T; UIC 5 |
| 15 | Find Wellkin's routines by name and add one; adding puts it last | T; AD |
| 16 | While finding: a routine already in the group says so and can't be added again; no matching routines | AD; UIC 6 Search |
| 17 | Retired routines aren't offered | AD |
| 18 | Move a routine up or down, by pointer, touch and keyboard, announced; a move it can't make isn't offered | T; ED; UIC 9 |
| 19 | Remove a routine, with Undo | T; ED Undo |
| 20 | The last routine can't be removed: the reason, and add another first, or retire the group | AD Never empty; UIC 4 Read-only |
| 21 | A new group with no routines yet can't be saved: says it needs at least one | AD Never empty |
| 22 | A retired routine in the group: marked Retired, keeps its place, users don't see it | T; AD |
| 23 | A not ready routine in the group: marked Not ready, keeps its place, hides the whole group | T; AD Who sees a group |
| 24 | Fewer than 2 routines left after leaving out retired ones: the group saves but is hidden from users | AD Who sees a group |
| 25 | Save and Discard: unsaved, saving, saved, failed | UIC 6 Saving |
| 26 | Save conflict: changed elsewhere, the draft is kept, Discard and reload | T; UIC 7 |
| 27 | Leaving with unsaved changes asks first | UIC 6 Unsaved changes |
| 28 | Retire the group, in its ⋯ menu; the confirmation names the group, says users no longer see it and its routines stay, and that Restore lists it again | AD; UIC 6 Destructive |
| 29 | After retiring: still in the editor, which says the group is retired and offers Restore in place of the menu | AD; UIC 7 Success |
| 30 | An address whose group no longer exists | UIC 3, 7 |
| 31 | Long group names, long routine names, a one-routine group and one with 12 | UIC 9 |

### Rules that shape it

- System routines only; nothing about users' own routines, not even a count (AD).
- An optional level to choose. No time, muscles or schedule to enter: time and muscles come from the routines (BD Groups).
- Groups are retired and restored, never deleted, and have no order to set (AD).
- No favourites, personal tags or equipment fit in administration (AD System routines).

## Gaps

The design answers each; the answer follows the question.

1. **Where a group is edited:** beside the list, on its own page, or in place. Groups will be few, and a group is short beside a routine. **Answer:** Its own page.
2. **What a list row says** beyond the name and count: the routines' names, or the level and time users see on the card. **Answer:** Level, number of routines, time, diagrams, routine names and user visibility.
3. **Finding routines:** a field in place, a panel beside the group as in the routine editor, or a dialog. The catalogue may hold dozens of system routines. **Answer:** A library beside the editor, or a sheet when narrow.
4. **Reading before editing:** whether a group opens straight into its editor, or shows as text with Edit first, as an exercise does. **Answer:** Straight into the editor.
5. **Adding a not ready routine:** nothing forbids it. If it is offered, it is marked. **Answer:** Allowed, marked, and it hides the group.
6. **Ordering:** the routine editor has Move up and Move down in the ⋯ menu only. A list whose main job is order may want them in view, or dragging as well. **Answer:** Dragging, the keyboard, and Move up and Move down in the ⋯ menu.
7. **As users see it:** whether the editor shows or links to the group as users see it. **Answer:** No separate view. The status says what users see.
8. **Two groups with the same name:** not decided. Other Training catalogue lists refuse a repeated name. **Answer:** Refused: "Another group has this name."
9. **Length limits** for the name and the description. **Answer:** Name 80, description 300.
10. **Discard:** the routine editor asks first, as an exception; the guide says an explicit discard doesn't. **Answer:** Asks first, as in the routine editor; see Approval for the guide.

Not on this screen: "Used in routines", a routine's list of groups, and the confirmation for retiring a routine. They reuse existing screens (T).

## Brief

As sent to the design session, kept for the record. The inventory and rules above replace it where they differ.

> Using the **Wellkin** design system, design the **Groups of routines** tab of the Training catalogue. An administrator uses it to put Wellkin's own routines together into named groups, such as "Three-day full body", which users then see in their routine catalogue. They do it occasionally, with a handful of groups of about 2 to 12 routines each. Their tasks: see which groups exist and whether users can see them; make a group; find and add routines; put them in order; correct a name or description; delete a group.
>
> Constraints: `docs/requirements/training/ROUTINE_ADMINISTRATION_DECISIONS.md` (Groups of routines), `UI_COMPOSITION.md` and `UI_COMPOSITION_BEHAVIOUR.md`, `ADMIN_COPY_VOICE.md`, and the design system's conventions: tokens only, text through keys, Core components. Light theme only.
>
> Every row in this inventory appears:
>
> *Page and list*
> 1. Training catalogue heading and tabs, in this order: Exercises, Routines, Groups of routines (current), Equipment, Activity categories, Exercise families, Built-in definitions.
> 2. The tab's heading, a short description, and its main action, New group.
> 3. Every group, in alphabetical order.
> 4. Each group's name and what is in it: at least how many routines.
> 5. A group hidden from users because none of its routines can be shown, marked in words, with why.
> 6. A group users see, but with some of its routines retired or not ready.
> 7. A group opens for editing at its own address; back returns to the same place in the list.
> 8. No groups yet: what a group is, with New group.
> 9. Loading, and failed to load with Try again.
>
> *Group editor*
>
> 10. New group, and editing one that exists.
> 11. Name, required: empty and too long say so at the field.
> 12. Description, optional: absent, short and several lines.
> 13. The group's routines, with their order visible.
> 14. Each routine's name, enough to tell it from the others, and a way to open its administration page.
> 15. Finding Wellkin's routines by name and adding one, which goes last.
> 16. While finding: a routine already in the group says so and can't be added again; no matching routines.
> 17. Retired routines aren't offered.
> 18. Moving a routine up or down by pointer, touch and keyboard; a move it can't make isn't offered.
> 19. Removing a routine, with Undo.
> 20. The last routine can't be removed: the reason, and delete the group instead.
> 21. A new group with no routines yet can't be saved: it needs at least one.
> 22. A retired routine in the group: marked Retired, keeps its place, hidden from users.
> 23. A not ready routine in the group: marked Not ready, keeps its place, hidden from users.
> 24. Every routine in the group retired or not ready: the group is hidden from users until one can be shown.
> 25. Save and Discard: unsaved, saving, saved, failed.
> 26. Save conflict: the group changed elsewhere, the draft is kept, Discard and reload.
> 27. Leaving with unsaved changes asks first.
> 28. Deleting the group, set apart from common actions; the confirmation names the group, says its routines stay, and that it can't be undone.
> 29. After deleting: back at the list, with the group gone and said so.
> 30. An address whose group no longer exists.
> 31. Long group names, long routine names, a one-routine group and one with 12.
>
> Questions for the design to answer, or list as open: where a group is edited (beside the list, its own page, or in place); what a list row says beyond name and count; how routines are found (in place, a panel beside the group, or a dialog) when there may be dozens; whether a group opens straight into its editor or reads as text first; whether a not ready routine can be added; whether Move up and Move down show in view, stay in the ⋯ menu, or join dragging; whether the editor shows the group as users see it; whether two groups may share a name; how long a name and description may be; whether Discard asks first, as the routine editor's does.
>
> This must read as part of the Training catalogue, which is already built, and match the routine editor and routine catalogue, which are approved. Reference images, for inspiration only: `docs/reference/routine-groups-admin/training-catalogue/` (the built tabs); `docs/reference/routine-editor/approved/` (`26-reorder`, `27-reorder-390`, `47-undo`, `48-undo-390`, `01-main`, `25-library-390`, `23-library-no-match`, `34-save-bar`, `35-save-bar-390`); `docs/reference/routines-browse/approved/` (`43-main`, `44-phone`, `35-group`, `39-phone-group`, `17-retired`, `16-not-ready`).
>
> Start with **2 or 3 structurally different directions**: layout, hierarchy or primary affordance, not colour. Once one is chosen, make it a canvas I can click through, with a board at 1440 and 390 for each distinct layout: the list; no groups yet; a new group; editing a group; finding routines; a group with a retired and a not ready routine; a group hidden from users; the last routine; the delete confirmation; a save conflict; loading and failed to load. Draw or rule out, for every control and row they apply to: hover, focus, selected or open, disabled, error, empty and busy (loading, saving), and the widths 320, 390, 820 and 1440.
>
> Must not change: the Training catalogue heading and its tabs' look; a group is a name, an optional description and an ordered list of Wellkin's routines, each once, never empty; nothing is entered for level, time, muscles or a schedule; nothing about users' own routines shows, not even a count; no retired state for a group and no order of groups to set; no favourites, personal tags or equipment fit.
>
> Where a guideline makes this screen worse, say so under **Challenges** and draw what you'd do instead.
