# Routines browse and detail: handoff notes

**Approved design:** option E, on the "Routines: browse and detail" page of the "Wellkin Biometrics" canvas, version `1798606311-3f73`: https://claude.ai/artifact/1BNEJ3jkukJPvaExKorers
**Ticket:** https://github.com/drewcgross/Wellkin/issues/296
**Inventory and gaps:** `docs/reference/routines-browse/handoff.md`, on branch `prototype/296-routines-browse`

## What to do with this

1. Bring the approved boards into `docs/reference/routines-browse/` and record the approval in its `handoff.md`.
2. Commit the doc changes in section 7.
3. Don't start the full build. It waits until the module's remaining screens are designed.

**Use only boards whose titles start with "E:".** Rows A to D are earlier options. Boards titled "without figures (not chosen)" are for comparison only.

The boards are drawings, not code to copy. Where a board and `UI_COMPOSITION.md`, the tokens or a Core component disagree, raise it. The names, loads and groups on them are sample data.

---

## 1. Boards

| Row on the canvas | Shows |
|---|---|
| The routine | A routine, its sets open, opened from filtered results |
| Other kinds of routine | Run/walk intervals; mobility; strength and cardio, with targets by round; a hike with no targets |
| New, not ready and retired | An empty routine, a half-finished one, a retired one |
| Retired exercises and unknown muscles | Your routine and a Wellkin routine with changed exercises; partly known muscles |
| Missing equipment, a long series and many notes | The three heavier cases |
| Wellkin routine, its copy, and a group | Copying; a group; a routine opened from a group |
| Lower back; Finding; Find by muscle | The browser, muscle search, phone sheets |
| Empty, loading and failed | Equipment not listed, no matches, no routines, loading, failed, not available |
| 820 and 320 | The two in-between sizes |
| States and sizes | The state and size checklist, drawn or ruled out |

## 2. Page structure

- A routine opens on **its own page**, not beside the list. "All routines" or "Back to 11 results" returns to the list.
- **Wide:** muscles and filters sit beside the results. On a routine, the steps come first and "Muscles and equipment" sits beside them. Results stop at 896px and the routine at 1120px.
- **820 and below:** Muscles and Filters open as sheets. "Muscles and equipment" follows the steps, with a link to it near the top.
- **320:** the small figures are left out of the results.
- **Phone order:** search, All / Yours / Favourites, Muscles and Filters, count with New routine, groups, results.

## 3. Finding routines

**Results.** Each shows the name, primary muscles, time, level, one equipment status, the favourite star and the small front/back figure. It adds "Yours", "Includes a retired exercise", "Not ready to use" or "Retired" where they apply, and the activities when there is more than one.

**Headings, with no muscle chosen.** Use the first that applies:

| Heading | Rule |
|---|---|
| Not ready to use | It fails the readiness rules |
| Mobility, or Cardio | No strength exercises: Mobility if every exercise is mobility, otherwise Cardio |
| Mixed activities | Strength plus another activity |
| Upper body, or Lower body | At least two thirds of the primary working sets are there |
| Core and hips | At least two thirds of them are core, or none are upper body |
| Full body | Everything else |

Upper body is neck, traps, shoulders, chest, biceps, triceps, forearms, upper back and lats. Core is abdominals, obliques and lower back. The rest is lower body. A heading with no routines is hidden.

**Choosing muscles**

- **Work** keeps routines that involve any chosen muscle. They split into "Primarily works …", with the most working sets first, and "Secondarily works …".
- **Avoid** hides routines where a chosen muscle is primary. Where it is only secondary, the routine stays and says so.
- Mobility routines are left out of Work and never hidden by Avoid.
- Routines hidden because muscle or equipment data is missing are counted beside the result count, never dropped silently.
- The names under the figure are the keyboard and screen reader route. The figure itself takes pointer input only.
- **Find routines by muscle**, on a routine, opens the browser with nothing filtered. It tints that routine's primary muscles and offers "Work these" and "Avoid these". It never suggests what to train next.

**Filters.** Fits my equipment (off by default), Time, Level, Activity, Your tags, Includes a retired exercise, Show retired routines. Groups collapse and show how many are chosen, not which.

**Equipment status.** One per routine:

| Status | When |
|---|---|
| No equipment | No exercise needs any |
| Fits your equipment | Every need is met, counting alternatives |
| Additional equipment needed | At least one need isn't met |
| Equipment not fully specified | Nothing is known to be missing, but an exercise doesn't say what it needs |
| Equipment needed | The user hasn't listed their equipment, so fit can't be claimed |

When equipment isn't listed, "List your equipment" replaces Fits my equipment.

## 4. Reading a routine

- **Facts line:** activities, exercise count, time, equipment status. The count is of different exercises, so one used twice counts once.
- **Previous and next** move through the results as they were when the routine was opened, in the same order. They are disabled at the ends, and hidden for a single result or a direct link. On a phone, a "Next" button at the end names the next routine.
- **Back** restores the filters, the scroll position and focus on the last routine viewed.
- **Routine note:** its own block above the steps, separate from the description.
- **Long notes:** shorten with "Show more". On the boards, a routine note shortens past 200 characters (90 on a phone) and an exercise note past 100.
- **Set notes:** always in full, directly under their set. With the sets closed, the exercise shows how many notes there are.
- **View sets** appears only when the sets differ. Otherwise the summary already says everything.
- **Targets by round:** one line per round, under or beside the exercise name.
- **Long series:** on wide screens the rounds and recovery stay in view while scrolling. On a phone, a series of more than six repeats the recovery at the end.
- **Unknown muscles:** says how many exercises and names them. With none known, the figure is left out.
- **Missing equipment:** each affected exercise says what isn't listed. The equipment list says which exercise needs it, or which accepted alternative the user has. It links to "Update your equipment" and "Find routines that fit".
- **No Start workout action,** and no claim that a routine is safe, suitable, intense or adequate.

### Who can do what

| | Your routine | Wellkin routine |
|---|---|---|
| Copy, favourite, tag | Yes | Yes |
| Edit, retire, restore | Yes | No |
| Retired exercise | "It stays here until you replace it." Replace opens the editor at that exercise | "Make a copy to replace it." |
| Updated exercise | Says what changed | Not shown |

- **Make a copy** creates the copy, opens it and says "Copied to your routines. Changing it won't change the original." The copy starts without tags and is in no group.
- **Retire** acts at once, then shows "Routine retired" with Undo. There is no confirmation, because it can be undone.
- **Removed exercise:** reads "Removed exercise", isn't a link, and keeps its targets.

## 5. Time estimates

| Part | Counts as |
|---|---|
| One rep | 5 seconds |
| A set to failure | 60 seconds |
| A hold or timed exercise | Its own time |
| Distance with a pace | Distance × pace |
| An "each side" exercise | Twice |
| Recovery between sets or rounds | Every one except after the last |
| Warm-up, cooldown and rest | Their own time |
| Changing equipment | Not counted |

- Warm-up sets and their recovery count too.
- For a range, work out the shortest and longest total.
- **Rounding:** if any part is estimated, show "About" and the midpoint, to the nearest 5 minutes and never less than 5.
- **Show a range** when the rounded shortest and longest are 10 minutes or more apart: "About 50–60 min".
- If every part is a set time, show it exactly: "34 min", "35–45 min".
- If an exercise, warm-up, cooldown or rest has no time to count, show "No time estimate".
- Never break a range across lines.

**Check:** "Upper body superset" comes to 31–34 minutes and shows "About 35 min".

## 6. The brief's gaps, answered

| # | Gap | Answer |
|---|---|---|
| 1 | Tab order | Exercises, Routines, Your equipment |
| 2 | Grouping | By body area and activity; by primary and secondary once a muscle is chosen |
| 3 | The row's useful fact | Primary muscles, then time, level and equipment |
| 4 | Detail order | Steps first, summary beside or after |
| 5 | Beside the list or own page | Own page, with previous and next |
| 6 | Exercise links | The name opens the exercise. Back should return to the routine at the same place; this trip isn't drawn |
| 7 | Copying your own | "Make a copy" for both |
| 8 | Total duration | Yes, by the rules in section 5 |
| 9 | Not-ready routines in the list | Marked, under their own heading |
| 10 | Tags filter with no tags; unknown equipment | The tags filter is hidden until there is a tag. Unknown equipment is hidden by Fits my equipment, and counted |
| 11 | Retire confirmation | None. It acts at once, with Undo |
| 12 | Changed exercises in Wellkin routines | Not shown to users. The administrator's view belongs to https://github.com/drewcgross/Wellkin/issues/297 |

**"Made by" filter** (inventory row 12, decided): there is no Wellkin-only filter. "Yours" answers this row, so mark it that way in the inventory.

### Challenges to the current guides

- **Own page instead of list and detail** (inventory row 2, `UI_COMPOSITION.md` section 5). A routine's steps need the width, and previous and next keep moving between routines quick.
- **Muscle search** isn't in the inventory. It was added because people use this page to put a week together.

## 7. Doc changes

**`ROUTINE_REQUIREMENTS.md`**

1. **Groups of routines (new).**
   - A group is a named, ordered list of existing routines with a description. Level, time and muscles come from its routines.
   - It refers to routines and never copies them. A routine can be in several groups. Deleting a group leaves its routines alone.
   - It holds no days or schedule; those belong to plans.
   - Only Wellkin makes groups in the first version. Record an owner from the start, with the same private and Wellkin permissions as routines, so users can make them later.
   - Groups are made on their own administration page, not in the routine editor. Add this to https://github.com/drewcgross/Wellkin/issues/297.
2. **R-7, finding by muscle:** the Work and Avoid rules in section 3.
3. **R-7, working sets by muscle (decided):** counting primary working sets is allowed for filtering, ordering results and the "Sets by muscle" list. It describes what a routine contains. R-7's deferral still covers what it was written to avoid: using counts to prescribe, recommend, or judge volume, stimulus, fatigue or suitability. Reword R-7 so the two are clearly separate.
4. **R-7, time estimate:** the rules in section 5.
5. **R-8, equipment:** the five statuses in section 3.
6. **R-1, copies:** a copy starts without tags and in no group.
7. **R-9, retired routines:** the rules in section 8. For plans, record the intent only, since plans don't exist yet.

**`GLOSSARY.md`:** add "group of routines".

## 8. Retired routines (decided)

Retiring never breaks what someone already has. It only stops new use, the same as `GLOSSARY.md` says for **Retired**.

**Keeps working**

- Anyone already using the routine can still open and read it in full, from a favourite or a direct link. Favourites and tags stay, as they do for a retired exercise.
- Copies made earlier are separate routines, so nothing changes in them.
- When plans exist, a plan that already uses the routine keeps it. New plans can't add it.

**Stops being offered**

- It leaves the results unless "Show retired routines" is on. A user's own Favourites list still shows it, marked "Retired".
- **Its groups no longer show it:** not in the group's list, "In this group", or previous and next. The group's count, time and muscles come from the routines still showing.
- On its own page, the retired routine doesn't link to its groups.

**In the group itself**

- The group keeps the routine's place, so restoring the routine puts it back where it was.
- Retiring a routine never retires or edits the group. Administration lists the groups affected, as it lists the routines affected by a retired exercise (R-9).
- A group with no routines left to show isn't listed for users.

**A retired Wellkin routine's page** says "Retired: Wellkin no longer offers this routine. You can keep using it." It has no Restore. Make a copy stays, as it does for a retired exercise. No board shows this one; use the board of your own retired routine with these words.

Nothing else is open.

## 9. Specified here, not drawn

- **Addresses** (row 4): the open routine, the open group and the filters are in the address. Search text isn't.
- **The Retire toast**, "Copying…", and failures to copy, retire, tag or favourite. The wording is on the States and sizes board.
- **A recovery note** (row 36): show it under the recovery it belongs to, like the other notes.
- **Several series in one routine** (row 33): each repeats the series card. No single board shows it.
- **Imperial units:** follow the user's setting, as in the editor.

## 10. What was checked

Every board was checked at its own width for contrast, automated accessibility faults, cut-off text and sideways scrolling. The main routes were clicked through: filtered results, back, copy, groups, notes, muscle search and retry.

**Not checked:** a real phone, Safari, a screen reader, or use by real users. Cover the first three in the build's visual check.
