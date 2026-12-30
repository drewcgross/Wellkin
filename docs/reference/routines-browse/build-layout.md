# Routines browse and detail: layout

Layout glue per width, from the board source. Spacing is `calc(var(--spacing) * n)`: the number given is n. Values with px are the board's raw values. Components: [build-handoff.md](build-handoff.md).

## Page, every width

- Main padding: 1440/820 `6 8 10`, gap 6; phone `6 4 10`, gap 4. No rail on phone.
- Not available (55/61): h2 text-2xl, p, link; nothing else.

## Finding, 1440 (boards 41–43, 48, 50–52)

- Row: flex gap 6. Left panel 288px: surface, 1px border, radius-2xl, padding 4, column gap 4.
- **Muscles** (column gap 3): h3 text-lg "Muscles" + Work/Avoid toggle; hint text-sm muted: "Choose the muscles you want to work." / "Choose muscles to leave out. Routines that primarily work them are hidden."
- **Context box** (48, from a routine's "Find routines by muscle"): bg `--wk-bg`, border, radius-xl, padding 3, text-sm; 12px secondary swatch radius 2px; "Primary muscles in" + routine name link + muscles; close `.nb` (margin -12px -12px 0 0) "Stop showing these muscles"; links "Work these" / "Avoid these", gap 4, padding-left 20px.
- **Figures**: front and back 102×224 (viewBox `0 0 200 440`), gap 12px, labels text-xs muted gap 1. Fills: Work primary `--wk-figure-primary`; Avoid hatch (9×9 at 45°, surface + 4px text-strong stripe); context `--wk-figure-secondary`; else `--wk-figure-neutral`. Region stroke surface 1.8. Pointer only; hover `brightness(.8)`.
- "Choose by name" (gh2 disclosure): pills gap 2, padding-top 1.
- Divider: border-top, padding-top 3, column gap 2. Fits my equipment label (600, gap 2, min-h 32); facets as fieldsets, legend gh2, options grid `repeat(auto-fill, minmax(112px, 1fr))` column-gap 2px, labels gap 6px min-h 32. Then padding-top 1: "Includes a retired exercise", "Show retired routines".
- **Results**: flex 1; card surface, padding 5, radius-2xl, max-width 896px. Header column gap 3: row gap 4 (search 300px, toggle, New routine at margin-left auto); chips row gap 2; count. Spacer 4.
- **Made to go together** (plain view only: no search, filters or muscles): h3 text-lg; sub text-sm muted "Wellkin routines planned as a group." margin-bottom 3; grid 3 columns gap 3 of cards; margin-bottom 6. Card thumbnails gap 3, padding-top 3, a pair 4px apart.
- **Groups**: column gap 4. Group heading as in build-handoff.
- **Row** `li.wr`: border-top 1px border; grid `74px minmax(0, 1fr) 124px 214px 44px`, column-gap 4, padding `2.5 0 2.5 2`.
  - Col 1: thumbnail pair 35×84, gap 4px.
  - Col 2: name; activities text-sm muted (only when more than one); muscles text-sm (4 then "+2"; "· some not specified"; mobility "Stretches …"); with Work chosen 600 primary "12 sets for lower back" or 600 "Secondarily works lower back"; mark 600 muted "Yours · Not ready to use" / "Retired" / "Includes a retired exercise".
  - Col 3: time, level, text-sm muted. Col 4: equipment status text-sm, disclosure body padding-top 1. Col 5: star.
- **No routines yet** (52): card padding 6, max-width 560px; h2 text-xl; p margin `1 0 2` "A routine is a list of exercises in order, with sets, times and rest, that you can use again."; New routine link button.

## Group, 1440 (35)

- Back to "All routines". h2 text-3xl, line-height 1.25; muted "Wellkin · level · n routines · About n min" (values in the board); description text-lg max 65ch.
- Box: bg `--wk-bg`, radius-2xl, padding 4, flex gap 8: figures 80×176 gap 10px; h3 text-sm 500 muted "Primary muscles, working sets in total"; list 2 columns column-gap 6, items space-between gap 2 padding 2px 0, counts muted tabular.
- Section gap 3, padding-bottom 4. Rows in the group's order, no headings.

## Routine page, 1440 (01–03, 07–10, 15–17, 21–23, 27–29, 33–34, 36)

- Wrapper max-width 1120px.
- Top row space-between: back link; previous, "3 of 11" text-sm muted, next.
- In a group (36): nav "In this group" text-sm muted + pills gap 2, padding-bottom 3.
- Copied banner: accent-surface, radius-xl, padding `2 2 2 4`, margin-bottom 3, gap 2, 20px icon, Dismiss.
- Column gap 4. Header: column gap 3, border-bottom 1px border, padding-bottom 5.
  - Top: flex-wrap space-between, gap `2 4`. Name h2 text-3xl line-height 1.25 + star, gap 1. Actions flex-wrap gap 2.
  - "Your routine · Intermediate" / "Wellkin routine" muted; Wellkin, in a group: link "Part of …".
  - Description text-lg max 65ch.
  - Retired line: gap 2, 20px icon, "Retired: it isn’t listed with your routines. Restore it to bring it back."
  - Facts: flex-wrap gap `1 5` muted; each gap 1.5 with 18px icon: activities, "4 exercises", "About 35 min", equipment status (fits: primary; doesn't: text 600), "Includes a retired exercise" (text).
- Body: flex gap 6; steps flex 1; support 344px.
- Note: accent-surface, radius-xl, padding `3 4`, margin-bottom 3, gap 2; icon padding-top 2px; h3 inherit size 600 "Note"; p 65ch.
- Steps header: min-h 44, margin-bottom 1; h3 text-xl "Steps"; "View all sets" / "Hide all sets" when more than one exercise has its own sets.
- Not ready (16): padding-bottom 2, icon gap 2, "**Not ready to use yet** · 2 things to finish"; links row gap `0 5`, padding-left 7: one link per thing, in step order: "Add an exercise to series 1", "Write the instruction".
- Steps list: column gap 2.

## Steps, every width

- **Supporting step**: flex gap 3 (phone 2), padding `1.5 3` (phone `1.5 1`); icon cell width 7; label width 24 (phone 22) 600; value tabular. Note row: text-sm, gap 1.5, padding-top 1, 16px muted icon, sr-only "Note: ".
- **Series**: `.surface-brand`, bg `--wk-brand-surface`, colour `--wk-on-brand-surface`, radius-2xl, padding 5 (phone 4). Head gap 2: number width 6 accent-border 600; h4 heading font text-lg line-height 1.35. Note indented 8 (phone 0).
  - Wide body: flex row gap 8, margin-top 3, padding-left 8. Left column 212px, gap 4, sticky top 24px (long series, 28): rounds heading font text-5xl (phone 4xl) 700 line-height 1.1 + "rounds" text-xl; hint accent-border; "Recovery between rounds" accent-border + value heading font text-2xl 700 line-height 1.3.
  - Members: border-bottom and each border-top 1px `color-mix(in oklab, var(--wk-on-brand-surface) 22%, transparent)`, padding 3 0. Row space-between baseline gap `1 3`: "1a" width 6 accent-border 600; h5 heading font text-base 700 line-height 1.35, linked (removed exercise: plain); "Each side" pill (1px accent-border, radius full, padding 0 2, text-sm); value right, tabular. By round (09): lines gap 3, "Round 1" accent-border, value min-width 116px nowrap.
  - Member body padding-left 8: text-sm padding-top 2px "You haven’t listed: …"; warning row gap 1.5 padding `1 0`, 16px icon, text, "Replace" link min-h 24 (your routine); estimate text-sm accent-border, right (phone left).
  - Phone: column gap 4; members stacked, value padding-left 8, left-aligned. Over six members (31): closing p margin-top 3 accent-border "Then recover for 1:30 and start the next round."
  - Empty: "No exercises in this series yet."
- **Exercise step**: surface, border, radius-2xl, padding `4 5` (phone `4 4`). Head gap 2: number width 6 muted 600; name h4 text-lg 700; "Each side" pill (border-strong); text-sm muted "2 warm-up sets · 3 working sets"; warnings: "Retired from the library. It stays here until you replace it." (Wellkin: "Make a copy to replace it."), "This exercise was removed. Its targets are kept."; View sets link min-h 32, margin -4px 0, `aria-expanded`, label "View sets for Barbell back squat". Only when sets differ.
  - Closed body padding `1 0 0 8`: lines tabular "3 × 8 reps · 60 kg · 2 RIR"; "No targets" muted; estimate text-sm muted "Estimated duration: 25:00–27:30"; footer text-sm muted gap `0 4`: "Recovery 1:30 between sets" / "Recovery varies by set", note count with icon gap 1.
  - Sets open (02, 05): padding `1 0 0 8` (phone 0). Table width 100%, fixed, border-spacing 0, text-base (phone text-sm), tabular. Column headers text-sm 500 muted, padding `2 2 2 0` (phone `2 1 2 0`). Widths 1440: 24/20/18/12/26%; phone 26/21.5/21.5/10.5/20.5%. Row header 600, warm-ups muted. Rules 1px `--wk-border`, 1px `--wk-border-strong` after the last warm-up, none after the last row. Set note row: colspan 4, padding `0 2 2 0`, text-sm "**Set 2 note** …".
- **Muscles and equipment** (`id="support"`): surface, border, radius-2xl, padding 5 (phone 4), column gap 3; h3 text-lg. Figures 91×200 gap 20px. Legend rows gap 2. "Muscles not specified" muted; text-sm muted "1 of 6 exercises doesn’t say which muscles it works: Turkish get-up." (23). "Sets by muscle" / "Hide sets by muscle" opens a list "Lower back 12 sets". "Find routines by muscle". Equipment `dl`: border-top, padding-top 3; dt text-sm muted; dd padding-top 1. Tags: border-top, padding-top 3; "Your tags" text-sm muted padding-bottom 1; flex-wrap gap `1 3` text-sm. With no exercises (15): tags alone in a card, padding 5.

## 820 (62, 63)

- Rail kept; main as 1440.
- Listing: one card, padding 5, gap 3. Search fills. Row: toggle + 260px box of Muscles / Filters buttons, gap 2.
- Made to go together: rows, h3 text-base padding 2 0.
- Row grid `74px minmax(0, 1fr) 208px 44px`: time, level and equipment share one column.
- Sheets: padding 5, gap 4; figures 136×300 gap 20px; footer "Show 8 routines".
- Routine: no max-width. "Muscles and equipment" link under the header (margin-top -8px); support after the steps, inside a grid `1fr 1fr` gap 8; Next card at the end. Note cut at 90.

## 390 (04–06, 11–14, 18–20, 24–26, 30–32, 37–40, 44–47, 49, 56–61)

- Listing card padding 3, gap 3, in order: search, toggle, Muscles / Filters buttons (gap 2), chips, count with New routine (space-between, gap 2, margin -8px 0).
- Made to go together: rows.
- Row: flex gap 1: open area `.nr` (`aria-current` on the routine just open) with 74px thumbnail pair (35×84), name, activities, up to 3 muscles, Work line, "time · level" muted, equipment status muted, mark; then star.
- Sheets: padding 4, gap 4; h2 text-xl + Close; figures 136×300; footer full width "Show 8 routines".
- Routine: column gap 3; header padding-bottom 3; previous/next as 1440; "Muscles and equipment" link margin-top -8px; support after the steps; Next card ("Next" text-sm muted, name, 20px chevron).

## 320 (64–66)

- As 390, no thumbnails anywhere (row grid drops the 74px column), equipment status only in results, sets table header "Recovery", smaller type. Below 360px, rules in build-handoff States.
