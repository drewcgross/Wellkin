# Copy voice

How Wellkin's on-screen text reads: labels, headings, empty states, errors, toasts, dialogs. Vocabulary follows `GLOSSARY.md`; how text is stored follows the button and link label rule in `CODING_STANDARDS.md`. Administration screens follow `ADMIN_COPY_VOICE.md`, which builds on this file.

## Tone

Warm, second person, plain words, short. Speak to the user about their own data; invite, never instruct or nag. A check-in never implies a schedule or an obligation.

| Write | Not |
|---|---|
| A moment to check in | Ready to check in? |
| {name}: record the measurements that matter to you. Skip any you don't have. | Start {name} to record its measures together. Leave any blank you don't have. |
| Record whichever measurements you have today. | Please complete all fields. |
| Not recorded yet | Not logged yet |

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

Use the glossary term exactly as written, for the thing it names:

- **Measurement**: the kind of thing tracked ("Your measurements", "Find a measurement").
- **Reading**: one recorded value ("Record reading", "3 readings entered").
- **Recording**: one occasion of recording readings together; the list of them is "History".
- **Group**: a check-in or a tracking group ("Groups", "Manage groups").
- **Check-in** and **Tracking group**: the two kinds of group ("Start check-in").

Tabs read: Overview / Measurements / History / Groups.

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

## Labels

A button or link label holds no names, counts or other computed values; they go in a heading or nearby text (see `CODING_STANDARDS.md`). A link that is the name of the item it opens may show that name.

| Write | Not |
|---|---|
| Start check-in, under the heading "Daily check-in" | Start Daily check-in |
| Record reading, on Weight's page | Record Weight |
| Save, above "2 readings entered" | Save 2 readings |

An icon-only control has no visible label, so its accessible name may name its target: a card's bare chevron is "View Weight history" to a screen reader.
