# Copy voice

How Wellkin's on-screen text reads: labels, headings, empty states, errors, toasts, dialogs. Vocabulary follows `GLOSSARY.md`. Administration screens follow `ADMIN_COPY_VOICE.md`, which builds on this file.

## Tone

Warm, second person, plain words, short. Speak to the user about their own data; invite, never instruct or nag. A check-in never implies a schedule or an obligation. Plain, not technical or apologetic.

| Write | Not |
|---|---|
| A moment to check in | Ready to check in? |
| {name}: record the measurements that matter to you. Skip any you don't have. | Start {name} to record its measures together. Leave any blank you don't have. |
| Record whichever measurements you have today. | Please complete all fields. |
| Not recorded yet | Not logged yet |
| Your changes couldn't be saved. Try again. | We're so sorry! An error occurred (500). |

Cut words that carry nothing: "Save", not "Save 2 readings"; "When", not "Collected".

## Sentence case

Capitalize the first word and proper names only, in titles, tabs, buttons and links alike.

| Write | Not |
|---|---|
| Start check-in | Start Check-In |
| New measurement | New Measurement |
| Weight over time | Weight Over Time |

A measurement's name keeps its own capitals ("Weight", "BMI") wherever it appears.

## Glossary terms on screen

When a screen names a concept, it uses the glossary term exactly as written. Copy may describe something in plain words without naming it ("what you track: reps, weight"). A different on-screen label for a term is allowed only when its module's list below gives it beside the term. A word the glossary defines for one concept is never used on screen for another in the same module.

Each module lists its terms below. The words-to-avoid table applies to every module; a module may use one of its words only when its list below allows it.

### Biometrics

- **Measurement**: the kind of thing tracked ("Your measurements", "Find a measurement").
- **Reading**: one recorded value ("Record reading", "3 readings entered").
- **Recording**: one occasion of recording readings together; the list of them is "History".
- **Group**: a check-in or a tracking group ("Groups", "Manage groups").
- **Check-in** and **Tracking group**: the two kinds of group ("Start check-in").

Tabs read: Overview / Measurements / History / Groups.

### Training

- **Exercise**: a definition in the library ("Exercises", "Search exercises", "All exercises").
- **System exercise** and **Private exercise**: "Wellkin exercise" and "Your exercise" on an exercise's page; a private exercise is marked "Yours" in the list.
- **Alternate name**: "Also called" beside the name.
- **Activity category**: "Activity", the label for an exercise's one category and the heading of the list's groups.
- **Exercise family**: "Family".
- **Equipment requirement**: "Equipment", the label for what an exercise needs.
- **Laterality**: "Movement", a label for how an exercise is done, never a name for an exercise.
- **Load basis**: "Load recorded", its own label after "Records", as it qualifies the load: "Total load" or "Per implement".
- **Performance field**: "Records", the label for the fields an exercise can record.
- **Muscle group**: "Muscle groups" names the figure and its legend; "Primary" and "Secondary" label the lists of groups an exercise works, head to foot. Never "not worked" for a group left neutral: it is only not classified.
- **Filters**: "Activity", "Family", "Muscle group", "Uses" (equipment an exercise needs, as a need or an alternative) and "Made by", whose choices read "Wellkin" and "You"; and "Your tags".
- **Favourite**: "Favourite", the toggle on an exercise or a routine and the star beside it in the list; "Favourites" beside "All" to show only them.
- **Personal tag**: "Your tags", the label for them on an exercise's or a routine's page and their filter; "tag" alone only in a control beside that label ("Add a tag").
- **Reference link**: "References", the heading on an exercise's page; "link" alone only in a control beside it ("Add a video link", as a new link must be one YouTube or Vimeo video, never a channel or playlist; one stored before stays). "Play here" shows a video on the page; nothing says a link was checked or endorsed.
- **Available equipment**: "Your equipment", the tab and the way to it from the list; "Equipment you can use", its checklist; "Fits my equipment", the list's toggle, and "Fits your equipment" on an exercise. It helps find exercises: never say an exercise suits, is safe for, or is recommended to the user.
- **Reference image**: under "References", after the links; "image" in its controls ("Add an image", "Remove image 2"). Never "photo", "media" or "attachment".

- **Routine**: "Wellkin routine" or "Your routine" under its name; "Yours" marks the user's own in the list. "Required details missing" is the state, never "draft" or "incomplete".
- **Routine group**: "Made to go together" over them in the list, "In this group" and "Part of" before the name of each group a routine is in. Never "program", "plan" or "collection".
- **Routine equipment**: "Fits your equipment", "Additional equipment needed", "Equipment not fully specified", "No equipment", and "Equipment needed" while the user has listed none. What is missing reads "Not in your equipment" on the routine and "You haven't listed: rowing machine" on a step: a fact about the user's list, never that they can't do it.
- **Routine filters**: "Fits my equipment", "Time", "Level", "Activity". What they leave out for want of data is counted: "2 hidden because some equipment isn't specified".
- **Finding by muscle**: "Muscles", with "Work" or "Avoid" ("Work: lower back" on its chip); results read "Primarily works lower back" and "Secondarily works lower back", or "these muscles" for several. They say what a routine contains, never what to train next.
- **Time estimate**: "About 35 min", or "No time estimate"; a routine timed throughout reads as Lengths of time has it, without "About".
- **Sets by muscle**: the control and its list. Muscles nobody recorded are "not specified", never "none"; a mobility routine "Stretches" its muscles.

Tabs read: Exercises / Routines / Your equipment.

## Dates

Drop the year for a date in the current year; show it otherwise. "Current year" is judged against the injected clock, in the user's time zone.

| Case | Write |
|---|---|
| This year | Dec 14 |
| An earlier year | Dec 14, 2025 |
| Beside a field | Last: 80.0 kg · Dec 13 |
| On a card | Last recorded Dec 13 |

A list of recordings shows the date only, with no time.

## Numbers

- No space before "%": "22.5%", not "22.5 %".
- A scale reads "7 / 10", not "7 out of 10"; its accessible name still reads clearly to a screen reader.
- A unitless value is shown bare: BMI "23.8".
- Chart y-axis ticks carry no unit; the headline shows it.
- "·" separates parts of one line: "80.0 kg · Dec 13".

## Lengths of time

How a routine's targets show a length of time, in fields and in text. Recorded times still show as `h:mm:ss` for now.

1. **Whole minutes:** number, space, `min`: `5 min`.
2. **Anything else:** minutes, colon, two-digit seconds, with no unit: `1:30`.
3. **Under a minute:** start with zero: `0:45`.
4. **Range, both ends whole minutes:** `min` once, at the end: `2–3 min`.
5. **Range, either end not whole:** both ends use the colon form, with no unit: `1:00–1:30`.
6. Ranges use an en dash with no spaces, smaller value first. If both ends are equal, show one value.
7. Stay in minutes past an hour: `75 min`, `75:30`. Estimates are the exception: from an hour up, they show hours and minutes to the nearest minute, `1 h 15 min`.
8. **Empty:** a muted `–`, never `0 min` or `0:00`.

| Length | Show | Never show |
|---|---|---|
| 5 minutes | 5 min | 5:00, 5:00 min, 5 mins |
| 1 minute | 1 min | 1:00, 60 sec |
| 90 seconds | 1:30 | 90 sec, 1:30 min, 1.5 min |
| 45 seconds | 0:45 | 45 sec, :45, 0:45 min |
| 2 to 3 minutes | 2–3 min | 2:00–3:00, 2 min–3 min, 2 - 3 min |
| 60 to 90 seconds | 1:00–1:30 | 1 min–1:30, 60–90 sec |
| 90 seconds to 2 minutes | 1:30–2:00 | 1:30–2 min |
| 30 to 45 seconds | 0:30–0:45 | 30–45 sec |
| 75 minutes | 75 min | 1:15, 1:15:00 |

`1:00` appears only as one end of a range. On its own it is `1 min`.

A pace is a time per distance, and keeps its unit beside it: `5:30–6:00 min/km`.

Screen readers hear words: "1 minute 30 seconds", "2 to 3 minutes".

## Words to avoid

| Avoid | Use |
|---|---|
| measure, measures | measurement, measurements |
| metric, stat, biometric | measurement |
| log, logged | record, recorded |
| entry, data point | reading |
| session, submission | recording |
| group, for a single value | reading |
| collected | when, recorded |
