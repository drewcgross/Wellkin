# App frame on narrow screens: handoff

How global navigation, the user menu and the page share a narrow screen, at 390 and 320, light theme, and where the wide frame takes over. Ticket [App frame on narrow screens: composition](https://github.com/drewcgross/Wellkin/issues/365) on the Training map (#230). The approved design is the build spec of [App frame: module rail crowds content on narrow screens](https://github.com/drewcgross/Wellkin/issues/310).

Sources: T = the ticket. B = #310 and its comment. UIC = `UI_COMPOSITION.md`, by section. WL = `docs/requirements/training/WORKOUT_LOGGING_REQUIREMENTS.md` and WT = `WORKOUT_LOGGING_TIMING_AND_SAVING.md`, by section. BD = `ROUTINE_BROWSE_DECISIONS.md`. F = today's frame, `apps/web/src/frame/app-frame.tsx`, and the core components it holds.

## References

`today/`: the built frame at 390 and 320 (Home, Routines, Personal details, New goal). Evidence of the problem, not drawings to copy. The DEV badge at the bottom right isn't page content.

## Inventory

### Frame

| # | Row | Source |
|-|-|-|
| 1 | Global navigation: Home, Biometrics, Goals, Training, each an icon and a label, reachable without crowding the content | T; B; UIC 3 |
| 2 | The current destination, marked by more than colour; it stays marked on a module's sub-pages | UIC 3, 9; F |
| 3 | My account, Preferences: no destination in global navigation is current | UIC 3; F |
| 4 | Wellkin wordmark, which opens Home | F |
| 5 | User menu behind the avatar: picture, initials or neutral; open, with full name, Personal details, Preferences | UIC 3; F |
| 6 | Administrators only: the Administration menu beside the user menu, closed and open | UIC 3; F |
| 7 | Skip to main content, shown on keyboard focus, and keyboard order through the frame | UIC 9; F |
| 8 | Administrators only: the content preview banner under the top bar | F |
| 9 | Text at 200%, and a long navigation label: nothing cut off or overlapping | UIC 9; F |

### Page inside the frame

| # | Row | Source |
|-|-|-|
| 10 | A dashboard: Home | T |
| 11 | A module page with its tabs: Training, Routines, with a list long enough to scroll | B |
| 12 | A page below a module's top level, with its visible way back | UIC 3 |
| 13 | The end of a long page: the space under the last card (16px today, 40px on the routines boards) | T; B; BD |
| 14 | A focused task: New goal, its Save and Cancel at the bottom edge. Today the rail is hidden on a narrow screen | UIC 3, 5; F |
| 15 | The routine editor: its save bar at the bottom edge | F |
| 16 | A bottom sheet and a confirmation open over the page | F |
| 17 | The contextual panel, fixed to the bottom edge below 1024, up to 60% of the height; the page stays usable | UIC 9; F |
| 18 | A toast, at the top right under the top bar | F |
| 19 | The on-screen keyboard open over a form | UIC 9 |

### A live workout in the frame

Only the frame's part; the workout's own screen is a later ticket (Live workout composition). Draw its content as a labelled block.

| # | Row | Source |
|-|-|-|
| 20 | The live workout's screen: how much of the frame stays, with nothing covering its controls, pause and finish included | T; UIC 3; WT 11 |
| 21 | Leaving it without pausing or finishing | WL 1, 4; WT 8c |
| 22 | On every other page, a way back to the unfinished workout, running | T; WL 4 |
| 23 | The same, paused, perhaps days ago | WL 1 |
| 24 | That way back together with row 14, 15 or 17, and with a scrolled page | T; WT 11 |
| 25 | No unfinished workout: nothing extra, and no space kept for it | WT 11 |

### Widths

| # | Row | Source |
|-|-|-|
| 26 | 390 and 320 | T |
| 27 | Where the narrow frame becomes the wide one: 820, and a phone on its side (844 x 390), which is wide but very short | UIC 9 |
| 28 | 1440: the rail as today, plus the way back to an unfinished workout | T; WL 4 |
| 29 | A phone's own edges: the home indicator, and Wellkin opened from the home screen with no browser bars | WT 11 |

### Rules that shape it

- Destinations come from the modules, in their order. More may come: the design says what happens at five and at six.
- No empty or inactive entry (WT 11). Administration never enters global navigation (UIC 3).
- One unfinished live workout at most (WL 1). Don't prompt about a forgotten one (WL 1): the way back is there, it doesn't ask.
- Time keeps running when the user leaves the workout (WT 8c).
- Cues rely on neither colour nor sound alone, and no repeated announcements (WT 11): a ticking time isn't read out each second.

## Gaps

The design answers each, or lists it as open.

1. **Which navigation:** bottom bar, menu or collapsed rail.
2. **Two things at the bottom edge:** a bottom bar would meet the save bars, the contextual panel and the sheets (rows 14 to 17).
3. **The top bar:** whether it stays, scrolls away, or gives its room to the page.
4. **The way back to a workout:** where it sits, what it says (name, time, Paused), and whether it shows on focused tasks.
5. **Which frame the live workout keeps:** the whole, a reduced one, or none but a way out.
6. **Where narrow ends.** Today the rail is hidden during a focused task below 640.
7. **Space under the last card:** one value for every page.

## Brief

Paste into Claude Design on the web:

> Using the **Wellkin** design system, design the **app frame on narrow screens**: what surrounds every page a signed-in user works in. On a phone today, the navigation rail keeps its 96px column, a quarter to a third of the screen, and squeezes every page. People use it one-handed, to move between Home, Biometrics, Goals and Training, to reach their account, and soon to get back to a workout in progress between sets.
>
> Constraints: `UI_COMPOSITION.md` (sections 3, 4, 5 and 9) and the design system's conventions: tokens only, text through keys, Core components. Light theme only.
>
> Every row in this inventory appears:
>
> *Frame*
> 1. Global navigation: Home, Biometrics, Goals, Training, each an icon and a label.
> 2. The current destination, marked by more than colour, also on a module's sub-pages.
> 3. My account: no destination is current.
> 4. The Wellkin wordmark, which opens Home.
> 5. The user menu behind the avatar (picture, initials, neutral), closed and open: full name, Personal details, Preferences.
> 6. Administrators only: the Administration menu beside it, closed and open.
> 7. Skip to main content on keyboard focus, and the keyboard order through the frame.
> 8. Administrators only: the content preview banner under the top bar.
> 9. Text at 200%, and a long navigation label: nothing cut off or overlapping.
>
> *Page inside the frame*
>
> 10. Home, a dashboard of cards.
> 11. Training's Routines: module heading, tabs, and a list long enough to scroll.
> 12. A routine's page, with its visible way back.
> 13. The end of a long page: the space under the last card.
> 14. A focused task, New goal, with its actions at the bottom edge.
> 15. The routine editor, with its save bar at the bottom edge.
> 16. A bottom sheet and a confirmation open over the page.
> 17. A contextual panel fixed to the bottom edge, up to 60% of the height, with the page still usable.
> 18. A toast at the top right, under the top bar.
> 19. The on-screen keyboard open over a form.
>
> *A live workout in the frame* (draw the workout itself as a labelled block; its screen is designed later)
>
> 20. The live workout's screen: how much of the frame stays, with nothing covering its controls, pause and finish included.
> 21. Leaving it without pausing or finishing. Its time keeps running.
> 22. On every other page, a way back to the workout while it runs.
> 23. The same when it is paused, perhaps since days ago. It offers the way back and never prompts.
> 24. That way back together with a focused task, a save bar, a contextual panel, and a scrolled page.
> 25. No unfinished workout: nothing extra, and no space kept for it.
>
> *Widths*
>
> 26. 390 and 320.
> 27. Where the narrow frame becomes the wide one: 820, and a phone on its side (844 x 390), wide but very short.
> 28. 1440: the rail as today, plus the way back to an unfinished workout.
> 29. The phone's own edges: the home indicator, and Wellkin opened from the home screen with no browser bars.
>
> Questions for the design to answer, or list as open: what happens when two things want the bottom edge; whether the top bar stays, scrolls away or shrinks; what the way back to a workout says and where it sits, and whether it shows during a focused task; how much frame a live workout keeps; where narrow ends; one value for the space under the last card on every page; what happens with five and with six destinations.
>
> Start with **three structurally different directions, each at 390 and 320**: a **bottom bar**, a **menu** and a **collapsed rail**. Draw each on the same three screens so they compare: Routines scrolled part-way, New goal, and Routines with a workout running. Say for each how many taps reach another module, how much width and height the page loses, and what happens at the bottom edge. Once one is chosen, make it a canvas I can click through, with boards at 390 and 320 for each distinct layout: Home; Routines; a routine's page; the end of a page; a focused task; the routine editor; a contextual panel; the user and Administration menus; the live workout; the way back, running and paused; and one board each for 820, 844 x 390 and 1440. Draw or rule out, for every control they apply to: hover, focus, selected or open, disabled, error, empty and busy.
>
> Reference images, evidence of the problem and not drawings to copy: `docs/reference/app-frame-narrow/today/`.
>
> Must not change: the four destinations, their names, icons and order; the user menu's and Administration menu's items; administration never in global navigation; the wide rail's look at 1440; the pages' own content and tabs; at most one unfinished workout; a cue never by colour alone.
>
> Where a guideline makes this worse, say so under **Challenges** and draw what you'd do instead.
