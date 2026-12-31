# Routine groups administration: update notes

**Approved design:** the "Groups of routines: administration" page of the "Wellkin Biometrics" canvas, version `1798658603-71d6`: https://claude.ai/artifact/1BNEJ3jkukJPvaExKorers
**Ticket:** https://github.com/drewcgross/Wellkin/issues/331
**Inventory:** `docs/reference/routine-groups-admin/handoff.md`, on branch `prototype/331-routine-groups-admin`

## What to do with this

1. Bring the approved boards into `docs/reference/routine-groups-admin/approved/` and record the approval in `handoff.md`.
2. Commit the doc changes in section 1. Several replace rules already on `main`.
3. Don't start the full build. It waits until the module's remaining screens are designed.

**Use only boards whose titles start with "Groups:".** Boards starting "A:", "B:" or "C:" are earlier directions.

The boards are drawings, not code to copy. Where a board and `UI_COMPOSITION.md`, the tokens or a Core component disagree, raise it. Names, loads and groups on them are sample data.

---

## 1. Doc changes

### `ROUTINE_ADMINISTRATION_DECISIONS.md`

| Now says | Change to |
|---|---|
| **Where:** a tab named "Groups of routines" | The tab is **Routine groups**. Order: Exercises, Routines, Routine groups, Equipment, Activity categories, Exercise families, Built-in definitions |
| A name is required; a description is optional | Add an optional **level**, chosen by the administrator: Beginner, Intermediate, Advanced or Not specified. Name up to 80 characters and unique, ignoring case. Description up to 300 |
| Its last routine can't be removed; delete the group instead | Its last routine can't be removed; add another first, or **retire** the group |
| If every routine is retired or not ready, the group is hidden until one can be shown | Replace with the visibility rules in section 2 |
| Deleting a group asks first. Groups have no retired state | Groups are **retired and restored, never deleted**, like the rest of the Training catalogue. Retire asks first; Restore acts at once. A retired group keeps its content, stays in the administration list and is hidden from users |
| Not ready: a routine is hidden from users' catalogue and groups | Still hidden from the catalogue. In a group, one not ready routine **hides the whole group** until it is ready or removed |
| Retiring a system routine says which groups would have nothing left to show users | It says which groups would **become hidden**, because fewer than 2 routines would be left |

**Add:** saving a change that makes a system routine not ready gives the same warning, naming the visible groups it would hide. It never blocks. *This warning isn't drawn; raise the wording before building.*

### `ROUTINE_BROWSE_DECISIONS.md`

| Now says | Change to |
|---|---|
| A group's level, time and muscles come from its routines | Time and muscles come from its routines. **Level is the group's own** |
| Deleting a group leaves its routines alone | Retiring a group leaves its routines alone |
| A group with no routines left to show isn't listed for users | Users see a group only under the rules in section 2 |

**Add,** for the users' group cards and group page:

- The diagram rules in section 3, including "+8 more" and missing muscle information. The approved browse boards don't show these. Record them as a later decision, so nobody treats the difference as a fault.

### `ROUTINE_REQUIREMENTS.md`, `GLOSSARY.md`, `handoff.md`

- **R-11:** groups can be retired and restored; point to both decision docs.
- **Glossary:** keep "Group of routines" as the term. Add that the interface calls it a "Routine group", and that it can be retired.
- **`handoff.md`:** update inventory rows 1, 2, 5, 6, 20, 22 to 24, 28 and 29, the rule "No level … to enter", and the rule "No retired state". Add the answers in section 7.

## 2. Who sees a group

Worked out from the group and its routines as they are now, on the server, wherever a group is read. **Never store it.** Retiring, restoring or changing a routine then updates every group by itself.

| The group | Can be saved | Users see it |
|---|---|---|
| Has no routines | No | – |
| Has one routine | Yes | No |
| Has 2 or more, all ready | Yes | Yes |
| Has retired routines, and 2 or more others, all ready | Yes | Yes, without the retired ones |
| Has fewer than 2 left after leaving out retired ones | Yes | No |
| Has any not ready routine | Yes | No |
| Is retired | Yes | No |

- A retired routine can't be added. One retired later keeps its place, so restoring it puts it back.
- A not ready routine can be added. It is marked in the library, and the editor says it will hide the group.

### In the list

The column is **User visibility**: "Visible", "Hidden" or "Retired", with the reason under it.

| Reason | Wording |
|---|---|
| Too few | Requires at least 2 routines |
| All retired | All routines are retired |
| Not ready | 1 routine not ready |
| Visible, some retired | 2 of 3 routines visible · 1 retired |

### In the editor

**One status only**, and its reason always describes the routines on screen, including unsaved changes. It mentions saving only when saving would change what users see.

| Situation | Status | Reason |
|---|---|---|
| Visible, and stays visible | Visible to users | All 3 routines are ready to use. |
| Visible, some retired | Visible to users | Users see Full body one and Upper body strength. Upper body two is retired. |
| The same, when an edit changes which routines users see | Visible to users | After saving, users will see … |
| Saving would hide it | Visible now, hidden after saving | Lower body two is not ready to use. |
| Saving would show it | Hidden now, visible after saving | Both routines are ready to use. |
| Hidden, and stays hidden | Hidden from users | The reason |
| New group | Hidden after saving, or Visible after saving | The reason |
| Retired group | Hidden from users | This group is retired. Restore it to list it again. |

- Name up to 4 routines users see. Above that, give the count: "Users see 6 of 7 routines."
- "Review routine" follows a not ready reason and opens its preview.
- The green check appears only when the group is visible and will stay visible. Everything else gets the info icon.
- The status and reason share a line where they fit, and wrap where they don't.

## 3. Diagrams and muscle information

**Build one component for the administration list and the users' group card.**

- One front and back pair per routine, for the routines users see or would see.
- Show up to 4 routines when the page is 1180px or wider, and 2 below that. If only one more would be left out, show it instead.
- Otherwise end with "+8 more". The names under the diagrams cover the same routines and end the same way.

| Muscle information | Diagram | Explanation |
|---|---|---|
| Specified | Shaded | None |
| Partly specified | Known muscles shaded | "Some muscles not specified" |
| Not specified | Neutral, unshaded | "Muscles not specified" |
| Not applicable | Activity icon | "Muscles don't apply" |

- **On a group:** one info button after the routine names. It opens on hover, keyboard focus and tap; Escape, or a tap elsewhere, closes it. For example: "Muscles not specified: First runs, Easy run and Run and walk intervals. Unshaded muscles may still be worked."
- **On a routine row** in the editor or library: the words show as text, without a button.
- **Not applicable** needs its own explicit classification on an exercise. Never infer it from empty data. Until that exists, use "not specified".
- **Core's `Tooltip` isn't enough as it is.** It shows a control's short name on one line, is hidden from screen readers and doesn't open on tap. Raise whether to extend it or add a separate explanation component.

## 4. Primary muscle coverage

- Heading "Primary muscle coverage"; under it "Prescribed working sets across all routines, counting each routine once."
- Use the same counting as "Sets by muscle" on a routine. Don't write a second version.
- **What counts is whether working sets are prescribed,** not whether they are measured in reps, time or distance. A timed side plank with 2 sets counts. A continuous run doesn't.
- Warm-up sets don't count. A series counts one set per round. Secondary muscles are shaded lighter and never counted.
- It covers ready routines that aren't retired, and names the rest: "… across the 2 ready routines, counting each routine once. Leaves out Upper body two."
- It updates at once when routines are added or removed.
- It describes one performance of each routine. It is not weekly volume, and never a recommendation (R-7).
- Under the counts, only where they apply:
  - "Activities without working sets: Indoor rowing, running and shadowboxing."
  - "Muscle information is incomplete", then the exercises, then "Unshaded muscles may still be worked."
- With nothing to count: neutral figures and "No working sets to count."
- On a phone it starts collapsed.

## 5. List and editor

**List**

- Intro: "Manage Wellkin routines designed to be used together."
- Alphabetical. Each group shows its name, level, number of routines and time ("About 30 min each"). With nothing users could see, it says "No visible routines".
- Retired groups keep full text contrast.

**Editor**

- A group opens straight into its editor, on its own page and address. Back returns to the same place in the list.
- Long names wrap and are never cut off.
- **Save and Discard** match the routine editor: same bar, same order, and Discard asks first. "Discard and reload", after a conflict, doesn't ask.
- **Retire** is in the group's ⋯ menu: "Retire Three-day full body?" A retired group shows **Restore** in place of the menu.
- Removing or moving a routine offers Undo, by the routine editor's rules.

**Reordering**

- Drag by the handle, with pointer or touch. The page scrolls when the drag nears its edge.
- Keyboard: Space or Enter picks up, the arrow keys move, Space or Enter drops, Escape puts it back. Announce each step.
- Move up and Move down stay in the routine's ⋯ menu, so dragging is never the only way.
- This is a new pattern. `UI_COMPOSITION_BEHAVIOUR.md` should record it when it ships.

**Library and preview**

- They sit beside the editor when the page, navigation rail included, is 1180px or wider, and open as a sheet below that. The editor must never be squeezed to fit them; check it by the content's width, as the browse decisions ask.
- "In this group" uses the same green check as "In routine".
- The routine being previewed is highlighted in the group's list, with `aria-current`.
- **The preview uses the routine detail screen's own formatting** for targets, sets, series, recovery and notes. Don't write a second version: a separate one on an earlier board dropped RIR and showed a wrong step.
- "Add to group" stays in view while a long routine scrolls.
- Going back to the library restores its search and scroll position.

## 6. Boards

| Row on the canvas | Shows |
|---|---|
| Routine groups: the list | List, muscle explanation open, no groups, loading, failed |
| Editing a group | Editor, library, no matches, previews, twelve routines, dragging, just moved |
| New groups and long text | New group, errors, long name and description |
| What users can see, now and after saving | Every visibility case in section 2 |
| Muscle coverage | Mixed activities, preview, only timed and distance work |
| Retiring, discarding, leaving and conflicts | The four dialogs and conflicts, and a group that can't be found |
| Other widths, and states | 820, 720, 320 and 1920; the states sheet |

## 7. The brief's gaps, answered

| # | Gap | Answer |
|---|---|---|
| 1 | Where a group is edited | Its own page |
| 2 | What a list row says | Level, number of routines, time, diagrams, routine names, user visibility |
| 3 | Finding routines | A library beside the editor, or a sheet when narrow |
| 4 | Reading before editing | No, straight into the editor |
| 5 | Adding a not ready routine | Allowed, marked, and it hides the group |
| 6 | Ordering | Dragging, the keyboard, and Move up and Move down |
| 7 | As users see it | No separate view. The status says what users see |
| 8 | Repeated names | Refused: "Another group has this name." |
| 9 | Length limits | Name 80, description 300 |
| 10 | Discard | Asks first, as in the routine editor |

### Challenge to the current guide

- **Discard asks first.** `UI_COMPOSITION_BEHAVIOUR.md` says an explicit discard needs no confirmation. This extends the routine editor's exception to groups, so record it in the administration decisions.

## 8. Not drawn: raise before building

1. The warning when an edit makes a routine not ready and hides a visible group (section 1).
2. The routine retire confirmation, updated to say which groups become hidden.
3. What a user sees at the address of a group that is now hidden or retired. Suggested: the catalogue's existing "not available" page.
4. The users' group card with "+8 more" and missing muscle information.

## 9. What was checked

All 73 boards were checked for contrast, automated accessibility faults, cut-off text and sideways scrolling. 139 interaction and width checks pass, covering editing, reordering, visibility, coverage, previews and dialogs. Set counts were recounted from each routine's steps and match the approved routines.

**Not checked:** a real phone, Safari, a screen reader, or use by real administrators. Cover the first three in the build's visual check.
