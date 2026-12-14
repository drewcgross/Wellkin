import type { SeedReading } from "./seed-reading.ts";
import { type StoryContext, tellStory, typed } from "./story.ts";
import { logLongHistoryVitals } from "./vitals.ts";

const DAYS = 3 * 365;
const HOUR_MS = 3_600_000;
const NOTES = ["After the gym", "New scale", "Feeling bloated", "Holiday week", "Before breakfast"];

// A slow loss with a seasonal swing; `progress` runs 0 → 1 over the story.
function trend(daysAgo: number, start: number, end: number, swing: number): number {
  const progress = 1 - daysAgo / DAYS;
  return start + (end - start) * progress + swing * Math.sin(progress * 6 * Math.PI);
}

/**
 * Long history: about three years of weight, weekly body fat and fortnightly waist, with a few
 * multi-week gaps, days with several readings, and some readings later edited or deleted; then
 * six months of vitals, body composition and circumferences.
 */
export function longHistoryReadings(context: StoryContext): SeedReading[] {
  const story = tellStory(context);
  const gaps = Array.from({ length: 4 }, () => {
    const start = story.between(30, DAYS - 60);
    return { from: start, to: start - story.between(15, 45) };
  });
  const inGap = (daysAgo: number) => gaps.some(({ from, to }) => daysAgo <= from && daysAgo > to);
  const noteOrNull = () =>
    story.random() < 0.05 ? (NOTES[story.between(0, NOTES.length - 1)] ?? null) : null;

  for (let daysAgo = DAYS; daysAgo >= 0; daysAgo -= 1) {
    if (inGap(daysAgo)) continue;
    const day = story.dayAgo(daysAgo);
    const kg = () => typed(trend(daysAgo, 92, 80, 1.2) + (story.random() - 0.5) * 1.2, 0.1);
    if (story.random() < 0.65) {
      const morning = story.time(story.between(6, 8), story.between(0, 59));
      story.log("weight", { value: kg(), unit: "kg" }, story.at(day, morning), noteOrNull());
      if (story.random() < 0.1) {
        const evening = story.time(story.between(19, 22), story.between(0, 59));
        story.log("weight", { value: kg(), unit: "kg" }, story.at(day, evening), noteOrNull());
      }
    }
    if (daysAgo % 7 === 0 && story.random() < 0.85) {
      const percent = typed(trend(daysAgo, 28, 22, 0.8) + (story.random() - 0.5), 0.1);
      story.log("body-fat", { value: percent, unit: "percent" }, story.at(day, "08:45"));
    }
    if (daysAgo % 14 === 0 && story.random() < 0.8) {
      const cm = typed(trend(daysAgo, 98, 90, 1) + (story.random() - 0.5), 0.5);
      story.log("waist", { value: cm, unit: "cm" }, story.at(day, "21:15"));
    }
  }
  reviseSome(story, story.readings);
  logLongHistoryVitals(story, DAYS);
  return story.readings;
}

/**
 * Edits and deletes a few of the older readings, each a few hours after it was logged: typo
 * fixes, notes added, times moved and duplicates removed.
 */
function reviseSome(story: ReturnType<typeof tellStory>, readings: SeedReading[]): void {
  // Older than the last month, so every change is long before the anchor.
  const older = readings.slice(0, Math.max(0, readings.length - 40));
  const pick = () => older[story.between(0, older.length - 1)];
  for (let index = 0; index < 12; index += 1) {
    const reading = pick();
    if (!reading || reading.edits.length > 0 || reading.deletedAt) continue;
    const at = new Date(reading.loggedAt.getTime() + story.between(1, 6) * HOUR_MS);
    switch (index % 3) {
      case 0:
        reading.edits.push({
          at,
          entered: { ...reading.entered, value: typed(reading.entered.value - 1, 0.1) },
        });
        break;
      case 1:
        reading.edits.push({ at, note: "Added later: after a big dinner" });
        break;
      default:
        reading.edits.push({ at, takenAt: new Date(reading.takenAt.getTime() - HOUR_MS) });
    }
  }
  for (let index = 0; index < 6; index += 1) {
    const reading = pick();
    if (!reading || reading.deletedAt) continue;
    const lastChange = reading.edits.at(-1)?.at ?? reading.loggedAt;
    reading.deletedAt = new Date(lastChange.getTime() + 10 * 60_000);
  }
}
