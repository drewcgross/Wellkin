# Wellkin — Routine browse decisions (#296)

Part of the [Routines requirements](ROUTINE_REQUIREMENTS.md).

Decided with the [approved browse and detail design](ROUTINE_PRESENTATION_DECISIONS.md#the-approved-designs). They refine R-7 to R-9 and detail R-11; the rule for copies is in R-1. These are the product rules; the presentation rules are in [How routines are shown](ROUTINE_PRESENTATION_DECISIONS.md).

## Finding by muscle (R-7)

* Find routines by muscle. **Work** keeps routines that involve any chosen muscle, split into "Primarily works …" (most primary working sets first) and "Secondarily works …". **Avoid** hides routines where a chosen muscle is primary; where it is only secondary, the routine stays and says so. Mobility routines are left out of Work and never hidden by Avoid. Routines hidden because their muscle or equipment data is missing are counted beside the result count, never dropped silently. Muscle names are the keyboard and screen reader route; the figure takes pointer input only. "Find routines by muscle" on a routine opens the browser unfiltered, with that routine's primary muscles tinted and "Work these" and "Avoid these" offered; it never suggests what to train next.

## Working sets by muscle (R-7)

* Counting a routine's primary working sets by muscle is allowed for filtering, ordering results, grouping the catalogue and the "Sets by muscle" list. Such counts describe what a routine contains.
* **A continuous run has no working sets** (#336): cardio done in one go, as a single working set outside a series, counts none, though it is stored as a set. Several sets and the rounds of a series are prescribed as sets, so they count. Every place that counts working sets by muscle follows this. Sets with parts and clock formats: see [their own rules](ROUTINE_SET_PARTS_AND_CLOCK_DECISIONS.md#sets-by-muscle).
* Separately, using counts to prescribe, recommend or judge volume, stimulus, fatigue or suitability stays deferred (R-7).

## Time estimate (R-7)

* Estimate a routine's total time. A rep counts 5 seconds; a set to failure 60 seconds; a hold or timed exercise its own time; distance with a pace, distance × pace; an "each side" exercise twice; recovery between sets or rounds every one except after the last; warm-up, cooldown and rest their own time; warm-up sets and their recovery count; changing equipment is not counted. For a range, work out the shortest and longest totals. If any part is estimated, show "About" and the midpoint rounded to the nearest 5 minutes, never less than 5, or a range ("About 50–60 min") when the rounded ends are 10 minutes or more apart. If every part is a set time, show it exactly ("34 min", "35–45 min"). If an exercise, warm-up, cooldown or rest has no time to count, show "No time estimate". Check: "Upper body superset" comes to 31–34 minutes and shows "About 35 min". Drop sets, rest-pause sets and clock formats: see [their own rules](ROUTINE_SET_PARTS_AND_CLOCK_DECISIONS.md#time-estimate).

## Equipment status (R-8)

* Give each routine one equipment status: **No equipment** (no exercise needs any); **Fits your equipment** (every need met, counting alternatives); **Additional equipment needed** (at least one need isn't met); **Equipment not fully specified** (nothing known missing, but an exercise doesn't say what it needs); **Equipment needed** (the user hasn't listed their equipment, so fit can't be claimed). When equipment isn't listed, "List your equipment" replaces Fits my equipment.

## Retired routines (R-9)

* Retiring a routine never breaks what someone already has; it only stops new use. Anyone already using it can still open and read it in full from a favourite or a direct link; favourites and tags stay. Earlier copies are separate routines and don't change. When plans exist, a plan that already uses the routine keeps it and new plans can't add it (intent only; plans don't exist yet).
* A retired routine leaves the results unless "Show retired routines" is on. A user's own Favourites still show it, marked "Retired". Its groups no longer show it (the group's list, "In this group", previous and next), and the group's count, time and muscles come from the routines still showing. Its page doesn't link to its groups.
* The group keeps the retired routine's place, so restoring the routine puts it back. Retiring a routine never retires or edits a group; administration lists the groups affected, as it lists the routines affected by a retired exercise. Users see a group only while at least 2 of its routines are left and none is not ready: see [Who sees a group](ROUTINE_ADMINISTRATION_DECISIONS.md#who-sees-a-group).
* A retired Wellkin routine's page says "Retired: Wellkin no longer offers this routine. You can keep using it." It has no Restore; Make a copy stays.
* As built: [Copying, retiring and restoring](ROUTINE_COPY_RETIRE_DECISIONS.md).

## Groups of routines (R-11)

* A group of routines is a named, ordered list of existing routines, with an optional level and description. Its time and muscles come from its routines; its level is its own, chosen by an administrator (#331).
* It refers to routines and never copies them. A routine can be in several groups. Retiring a group hides it from users and leaves its routines alone; a group is never deleted.
* It holds no days or schedule; those belong to plans.
* Only Wellkin makes groups in the first version. Record an owner from the start, with the same private and Wellkin permissions as routines, so users can make them later.
* Groups are made on their own administration page, not in the routine editor: see [Routine administration decisions](ROUTINE_ADMINISTRATION_DECISIONS.md).
* Retired routines in a group: see Retired routines above.

### Diagrams on a group (#331)

Decided after the browse boards were approved, so those boards don't show these rules. The difference is not a fault in either. The administration list and the users' group cards share one component.

* One front and back pair per routine users see, as many as fit on one line, so every group at a width has the same limit: 3 on a card from about 1300px and 2 on a narrower one, 5 in administration's list on a desktop, more on a wide row. The names under them cover the same routines and end with "+8 more" after a comma; the diagrams don't repeat it, which leaves its room to one more diagram. Users' rows on a phone have neither (#351 below).
* Muscle information is **specified** (shaded), **partly specified** (known muscles shaded, "Some muscles not specified"), **not specified** (neutral, "Muscles not specified") or **not applicable** (an activity icon, "Muscles don't apply").
* A group explains missing information behind one info button to the right of the routine names, level with their first line, naming the routines; it opens on hover, focus and tap. A routine's own row shows the words as text.
* Not applicable needs its own classification on an exercise and is never inferred from empty data. Until that exists, "not specified" is used. It is not part of Routines: it has its own issue (#298).
* The users' group card with these rules isn't drawn. It is built from them and signed off on screenshots (#298).

## Composition (#296 build)

Decided before the prototype build.

* **A routine opens on its own page** at every width, not beside the list, because its steps need the width, and previous and next keep moving between routines quick: a variation of List and detail in `UI_COMPOSITION.md` since #341.
* **Catalogue rows have no closing chevron, and the favourite star has no divider:** the catalogue row rule in `UI_COMPOSITION.md`, Cards, since #341.
* **A row's time, level and equipment** stand together in one column, in that order and one style, at every width beside the name (sign-off on #336). The 1440 board draws equipment in a column of its own, where it read as adrift.
* **Group cards** follow the existing Cards rule: no exception.
* **Pressed rows:** the boards draw hover and focus but not pressed; rows, cards and the star use the library's pressed style, `active:bg-selected`.
* **Spacing:** every board value is a spacing step (`--spacing` is 4px) or an SVG attribute; no new tokens.
* **Hover tints:** the drawn `color-mix(… accent-surface 50% …)` is `bg-accent-surface/50`; series member rules are `.surface-brand-tokens`' `--wk-border`. No theme change.
* **Pill heights** follow Core's pointer rule (44px, 32px with a fine pointer), not the boards' widths.
* **"Routine retired" with Undo:** Core's success toast takes an optional action.
* **Muscle figure, favourites and tags** are local in the prototype. For the full implementation: Training's `MuscleFigure` gains sizes, the Avoid hatch, the context tint and clickable regions; favourites and personal tags take a routine as their subject.
* **Built locally, as drawn,** where Core has a near component; the full implementation settles each: filters (a 288px side panel wide, Core `Sheet` from 820 down, not `FiltersDisclosure`), the result count (Core `ResultsCount`), no match (Core `NoMatch` uses a secondary button), tags (Core `Tag`), Copied as a banner, back and previous/next.
* **States with no board** (a retired Wellkin routine, several series, imperial units) are built from the design's written notes.

## App frame (#296 fidelity review)

The boards draw the app frame; the build keeps the real one. Differences the review found there are not defects of this screen.

* **Rail on a phone:** the boards at 390 and 320 draw no rail. Today's frame keeps its 96px rail at every width; how it adapts on narrow screens is #310. Until then the phone boards are compared on the content beside the rail.
* **Tabs' rule at 1920:** the boards run the module tabs' bottom rule to the page's right edge; the frame caps content at 1440px, so the rule stops there. Fixed for every module in Core's `ModuleTabs` by #329; page content keeps its own widths.
* **Inactive tabs** are Core's muted grey, as in the Exercise Library, not the boards' primary green.
* **Top padding:** the frame's 32px above the module heading stands, not the boards' 24px.
* **Bottom padding on a phone:** the frame's 16px under the last card stands, not the boards' 40px. It is settled with the phone navigation in #310.
* **Rail labels** keep the frame's current colours.
* **Narrow layouts follow the content's width, not the window's.** The 320 board's rules (no small figures in results, the compact set table, the group's muscle box stacked) apply when the content is under 327px wide, the 320 board's 288px plus room. With the rail and the frame's padding beside it a 390 phone has about 262px, so it gets the 320 layout, not the 390 board's figures. Below 260px (a 320 phone beside the rail), no board is drawn: what doesn't fit wraps (an exercise's View sets under its name, the count above New routine, Muscles and Filters stacked) rather than clipping or scrolling sideways. The one exception is the set table: its five columns need about 186px and get 170, so it scrolls sideways in its own box, focusable and labelled "Sets", never the page. That goes with the rail (#310). A long count goes above New routine whenever the content is under 327px; a one-line count stays beside it. A supporting step's value goes under its label from 280px down, before its note squeezes to a word or two a line.

## Settled when slicing (#298)

* **Personal tags** are one set shared by exercises and routines. Each screen's filter lists only the tags used there. They can be separated later if that proves wrong.
* **Core components** replace the prototype's local result count, tag and no match, and Core's look wins over the boards. The filter side panel stays local to Training.

## Browse and view (#339)

* **Not-ready Wellkin routines** are left out of the list, but still open from a direct link, marked not ready: "This routine isn't ready to use yet." A reader can't finish it, so nothing else is asked.
* **Previous and next** follow the results the routine was opened from, kept in history state with the search, so neither enters the address. The browser's Back retraces one routine at a time; the page's own way back goes to the list as it was left.
* **The way back** reads "All routines", or "Back to results" after a search, Yours or a filter the list offers, without the boards' count: `docs/coding-standards/frontend.md` keeps computed values out of link labels.
* **Catalogue groups,** first rule that applies: Required details missing; without strength, Mobility when that is the only activity, else Cardio; strength with another activity, Mixed activities; two thirds upper body and two thirds lower body, Full body; two thirds upper, Upper body; lower, Lower body; core, or no upper body at all, Core and hips; else Full body. A region's share is the working sets with a primary muscle there, over those naming any primary muscle, so a deadlift counts for lower body and core alike. Each muscle group names its own region. An exercise with no activity category decides nothing by itself. A routine whose exercises name no muscles is Full body.
* **Activities** are listed in the order the steps first use them ("Cardio and strength").
* **A value not stated** is a muted `–`, as `COPY_VOICE.md` sets, where the boards draw it in text color.
* **Under the tabs on a phone** the content starts 24px below the rule, as on every Training page; boards 58–61 draw 16px.

## Summaries (#340)

* **Set times** read as `COPY_VOICE.md`, Lengths of time, has them: "0:45", "34:30", "75 min". Only an estimate is rounded.
* **An estimate of an hour or over** reads in hours ("About 1 h 10 min"), except a range that starts under an hour and ends at one, which stays in minutes ("About 50–60 min", as drawn).
* **Equipment status waits for the user's equipment.** Until it loads, or if it can't, no fit is claimed: a status that depends on it is left blank.
* **Only secondary muscles known:** the row reads "Secondary: …" and has no figure, as the row's figure shows primary muscles only.
* **Sets by muscle** leaves out a muscle with no working sets.
* **Alternatives** read "Bench or adjustable bench", and "A, B or C" for three or more, as drawn.
* **Exercise names** keep their capitals inside a sentence ("Needed for Indoor rowing"), where the boards draw lower case: a name may hold a proper name, or be the user's own. Muscles, equipment and activities start in lower case there, as drawn, unless they start with an acronym.
* **"Needed for"** names only the exercises that can't be done without the item. When only the stricter of two needs is listed, an exercise that also takes something else isn't named under it.

## Filters and finding by muscle (#341, #342)

See [Routine filters](ROUTINE_FILTER_DECISIONS.md).

## Favourites and tags (#343)

* **Any routine the user can open** can be a favourite and take tags: Wellkin's or their own, ready or not, retired or not. Both are private: no capability gives them to anyone else, administrators included.
* **Favourites** shows every one, including a retired routine, marked "Retired", and a Wellkin routine that isn't ready, under "Required details missing". All, Yours, their counts and previous and next from them leave those out.
* **The star** changes at once. If saving fails it goes back, with Core's message and Retry in place of the drawn "Couldn't save that. Try again.".
* **Unmarking under Favourites** takes the row away at once, and focus moves to the count.
* **No favourites:** "No favourites yet. Choose the star on a routine to add it."
* **One set of tags:** typing a tag the user already has, in any case, uses theirs, whether it came from an exercise or a routine. Renaming applies to both. Taking a tag off one exercise or routine leaves it on the rest; no capability removes a tag everywhere yet.
* **Activity and Your tags** offer only what the routines of All, Yours or Favourites, whichever shows, have. One chosen elsewhere narrows nothing here and applies again there. Your tags is absent without any. A routine with any chosen tag is found, and the tags' ids are kept in the address.
* **Adding a tag:** beside existing tags the control is an icon with its name as a tooltip, as on an exercise; with no tags it reads "Add a tag". A tag that fails to save keeps what was typed.
* **Storage:** a routine's favourites and tags are tables of their own, so an exercise's, and their history, are unchanged.

## Retired and changed exercises (#348)

* **On the owner's page** a step says its exercise is retired, updated (naming what changed) or removed, more than one where they apply. Replace opens the editor at that step; changes are reviewed in the editor.
* **On Wellkin's routine** only "Retired from the library. Make a copy to replace it." shows, as the reader can't edit it.
* **A change of name or text** raises no notice: only what a target means does (ADR 0015).
* **A removed exercise** makes a routine not ready, so it lists under "Required details missing" and its page says the same, which boards 21 and 24 don't draw. Its targets stay readable.
* **"Includes a retired exercise"** marks a row, a routine's facts and the filter alike. A removed exercise isn't counted.

## Groups of routines (#351)

* **"Made to go together"** stands above the whole list only: a search, a filter, chosen muscles, Yours and Favourites hide it, and administration never shows it. Groups are in order of name.
* **The address** of a group is the list's own with `?group=`; a routine opened in a group keeps it, so a reload or a shared link stays in the group. Anything that leads out of the group drops it, a copy of the routine included.
* **"Part of"** on a routine's page links each group it is in, but for the one it was opened in, which the way back names already.
* **A routine not in the group its address names** (retired, or taken out) opens as from the list, without a word about the group.
* **A group's time** spans its routines' times as their own rows show them: "About 30 min each", "About 15–50 min each". When any has none, the group reads "No time estimate".
* **A group's muscles** add up the working sets for each primary muscle, most first and then by name; the boards draw ties in another order. A mobility routine does no working sets, so it adds nothing unless every routine is one: then the box reads "Muscles stretched", without counts. A muscle the routines work without working sets, by warm-ups or continuous cardio, is named too, last and without a count; when that is all there is, the heading reads "Primary muscles".
* **Rows on a narrow page** show the diagrams and names too, as "Diagrams on a group" says. **On a phone,** below 640px, a row is its name and facts alone, as board 44 draws it: no diagrams for now, and so no routine names or muscle information either; the group's page has them. (Board 43 draws the diagrams on its cards, but no names; board 62 draws no groups.) The administration list keeps its diagrams on a phone.
* **Only secondary muscles known:** a group's diagram shades them in the lighter tint, so the figure isn't taken for "not specified".
* **The explanation** covers every routine users see in the group, also those behind "+8 more". It says "Unshaded muscles may still be worked." only where the diagrams show. It opens under the names, from their left edge to the button's right. The pointer can move onto it; Escape, a press elsewhere, or a second tap closes it.
* **If the groups fail to load,** the list and a group's page offer Try again; a routine's page opens without its groups. It waits for them only when its address names one; else "Part of" can come a moment after the routine.
* **Reading:** one capability returns every group the user may see, with its routines' summaries. There can be 200 groups; administration enforces that.
