# Routine groups administration: build handoff

For the build session that implements the approved boards. Inventory and approval: [handoff.md](handoff.md). Rules and wording: [handoff-notes.md](handoff-notes.md).

- **Canvas**: https://claude.ai/artifact/1BNEJ3jkukJPvaExKorers, version `1798658603-71d6`, page "Groups of routines: administration", boards titled "Groups:". The board source is the measurement: copy its values, don't estimate from PNGs. Editing boards share one template and differ by width and initial state, so read `GrpEdit.dc.html` first. Its script also holds the wording that no board opens.
- **PNGs**: [approved/](approved/README.md), 01–73. The rows below cite them.
- **Copy**: the canvas keys are `g.*`; the build uses Training's namespace, `modules.training.*`. Text is final English except where Raise says otherwise. Ranges keep U+2060 word joiners around the en dash.
- **Widths**: from 1180px (the page, rail included) the library or preview sits beside the editor and the list shows 4 diagrams; below that, a sheet and 2 diagrams. 640px and below is the phone layout. Inside the editor, container queries at 600, 560, 480 and 300px. Phone boards draw no rail; today's frame keeps it (#310), so check by the content's width.

## Components

| Element | Renders it | Notes |
|---|---|---|
| App frame, Administration menu | existing app shell | Unchanged. |
| Catalogue heading and tabs | Core `ModuleHeader` via `administration-layout.tsx`, `administration-tabs.tsx` | Add Routines and Routine groups after Exercises; paths in `paths.ts`. |
| Loading, failed (07–10) | Core `PageLoad` | Core's own states. |
| New group | Core `Button variant="primary"` | Beside the intro; opens an empty editor, with the library open when wide. |
| Group list, wide (01) | Local table `.gt` | Core `ItemTable` is the nearest; see Raise. In a `card`, max width 1080px. First column 30%, visibility 25%. The whole row opens the group: name button with a stretched `::after`. |
| Group list, phone (02) | Local rows `.gr` | Same content, stacked, padding 14px 8px. |
| Diagrams | Local, shared with the users' group card | 30×72 per figure, `viewBox="8 0 184 440"`, front and back, 4px apart. Rules in `ROUTINE_BROWSE_DECISIONS.md`. |
| Muscle explanation (03, 04) | New | `.tipb` button and `.tipt` text. See Raise. |
| No groups yet (05, 06) | Local card | Padding 32px 24px, text up to 60ch, New group. |
| Breadcrumb | Core `Breadcrumb` | "Routine groups", then "Edit group" or "New group". |
| Group actions | Core `ActionMenu` | "Actions for this group": Retire. When retired, Core `Button variant="secondary"` "Restore" instead. |
| Name | Local textarea `.nmt` | Heading font, text-4xl (3xl when the editor is 600px or narrower); wraps, never cut off; Enter adds no line. Placeholder "Name this group". |
| Level | Local `select.wkf-line` | Not specified, Beginner, Intermediate, Advanced. |
| Description | Core `TextAreaField`; Core `AddAction` "Add a description" while absent | Line breaks are kept. |
| Status (33–50) | Local `.vs` | One status and reason. Green check only when visible and staying visible; otherwise the info icon. "Review routine" is a local link button. |
| Primary muscle coverage (51–56) | Local `.mp2`; counting shared with "Sets by muscle" | Figures 60×144 wide, 52×125 on a phone, where it starts collapsed. Counts in 2 columns, 1 when the editor is 560px or narrower. |
| Routine row in the group | Local `.rr` | Handle 32×44, number, 20×48 figures (none on a phone), name, facts, flag, Core `ActionMenu` "Actions for {name}". |
| Dragging (23–26) | New local pattern | Pointer, touch and keyboard, page scroll near an edge, each step announced. Raised row: 2px primary outline and a shadow. |
| Library, wide (13, 15) | Local `aside.side` card | 352px, sticky, 32px from the editor, its own scroll. Core `SearchField` "Search routines", a count with `role="status"`, 18×43 figures, a 44×44 plus labelled "Add {name}". |
| Library, narrow (14, 16) | Core `Sheet` with a Done footer | Same content. |
| Preview (17–20) | The same `aside`, or Core `Sheet placement="bottom"` | Steps use the routine detail screen's own formatting. "Add to group" stays in the footer; "In this group" replaces it. |
| Retire, discard, leave (57–62) | Core `ConfirmDialog` | Retire has its own text; the other two use Core's unsaved changes text. |
| Save bar (63, 64, 73) | Core `SaveBar` | `undo`, `failure`, and `onReload` for a conflict. |
| Group not found (65, 66) | Local | "This group isn’t available", Core `Button variant="secondary"` "Go to Routine groups". |
| Retired, restored | Core `toast.success` | "Routine group retired", "Routine group restored". |

The editor column is up to 800px wide, with 20px between its parts.

## States

Board 73 draws the save bar's seven states, each visibility case, and hover, focus, pressed and selected.

- Undo ends at the next change, or on save, discard or leaving (`ROUTINE_EDITOR_DECISIONS.md`).
- A failed save keeps the draft: "The group wasn’t saved. Check your connection and try again."
- Closing a preview returns focus to the routine it came from, and the library to its search and scroll position.

## Raise before building

Listed, not resolved. 1 to 7 come from the human's notes, the rest from the artboard review.

1. **Discard asks first.** Amend `UI_COMPOSITION_BEHAVIOUR.md` (Unsaved changes) or change the design: `UI_COMPOSITION.md` section 10 doesn't allow a second exception.
2. **Warning when an edit makes a routine not ready** and hides a visible group: not drawn, wording to settle.
3. **Retiring a routine**: the confirmation's wording for groups that become hidden isn't drawn.
4. **A user at the address of a hidden or retired group**: suggested, the catalogue's "not available" page.
5. **The users' group card** with "+8 more" and missing muscle information isn't drawn.
6. **Explanation component**: Core `Tooltip` shows a control's short name, is hidden from screen readers and doesn't open on tap. Extend it, or add another.
7. **"Muscles don't apply"** needs a classification on an exercise that doesn't exist; until then, "Muscles not specified".
8. **Open ⋯ menus** aren't drawn. The source gives "Move up", "Move down", "Remove from group" and "Retire".
9. **Description too long** isn't drawn. The source gives "Use 300 characters or fewer."
10. **Retiring or restoring with unsaved changes** isn't specified: whether the draft stays, and whether its next save then conflicts.
11. **Coverage with nothing ready** (41) reads "across the 0 ready routines": reword.
12. **A group with no routines**: board 73 says "Hidden from users", boards 27 and 29 "Hidden after saving". The notes' rule for a new group is the second.
13. **Group list table**: whether Core `ItemTable` takes a row that opens and holds its own button, or the table stays local.
14. **`ADMIN_COPY_VOICE.md`**: its tab list and its Retire and Restore entry describe the built app. Update both with the build.
15. **Not checked**: a real phone, Safari, a screen reader.
