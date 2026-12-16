import { NOTE_MAX_LENGTH } from "@wellkin/core";
import type { SeedReading } from "./seed-reading.ts";
import { type StoryContext, tellStory, typed } from "./story.ts";
import { logEdgeVitals, logImperialVitals } from "./vitals.ts";

// The Biometrics side of each persona (spec #21 "Personas"). Long history has its own file.

/** Sparse: a few weight and waist readings over the last two weeks. */
export function sparseReadings(context: StoryContext): SeedReading[] {
  const story = tellStory(context);
  for (const daysAgo of [13, 10, 8, 5, 3, 1]) {
    const takenAt = story.at(story.dayAgo(daysAgo), story.time(7, story.between(0, 45)));
    story.log(
      "weight",
      { value: typed(74.6 + daysAgo * 0.05 + story.random(), 0.1), unit: "kg" },
      takenAt,
    );
  }
  for (const daysAgo of [11, 2]) {
    const takenAt = story.at(story.dayAgo(daysAgo), story.time(21, story.between(0, 30)));
    story.log("waist", { value: typed(81 + story.random(), 0.5), unit: "cm" }, takenAt);
  }
  return story.readings;
}

/**
 * Imperial far-TZ: two months entered in pounds, inches and °F, early mornings in Auckland.
 */
export function imperialReadings(context: StoryContext): SeedReading[] {
  const story = tellStory(context);
  for (let daysAgo = 60; daysAgo >= 0; daysAgo -= story.between(1, 3)) {
    const day = story.dayAgo(daysAgo);
    const pounds = 178 + daysAgo * 0.12 + story.random() * 1.5;
    story.log(
      "weight",
      { value: typed(pounds, 0.2), unit: "lb" },
      story.at(day, story.time(6, story.between(30, 59))),
    );
    if (daysAgo % 7 === 0) {
      story.log(
        "waist",
        { value: typed(36.5 + daysAgo * 0.015 + story.random() * 0.25, 0.25), unit: "in" },
        story.at(day, story.time(7, story.between(0, 20))),
      );
    }
  }
  for (const daysAgo of [52, 31, 9]) {
    story.log(
      "body-fat",
      { value: typed(24 + daysAgo * 0.03 + story.random(), 0.1), unit: "percent" },
      story.at(story.dayAgo(daysAgo), "07:30"),
    );
  }
  logImperialVitals(story);
  return story.readings;
}

/** A note of exactly the maximum characters (code points), with accents, emoji and line breaks. */
function longestNote(): string {
  const phrase = "Weighed after a long café ride 🚴‍♀️, then again before dinner.\n";
  const characters = Array.from(phrase.repeat(NOTE_MAX_LENGTH)).slice(0, NOTE_MAX_LENGTH);
  // Notes are stored trimmed, so end on a character that is not whitespace.
  characters[NOTE_MAX_LENGTH - 1] = ".";
  return characters.join("");
}

/**
 * Edge: every measurement at both limits, readings on the exact first and last instants of a local
 * day, one taken exactly at the anchor, and notes at the length limit.
 */
export function edgeReadings(context: StoryContext): SeedReading[] {
  const story = tellStory(context);
  const limits = [
    ["weight", "kg", 20, 400],
    ["body-fat", "percent", 0, 100],
    ["waist", "cm", 40, 250],
  ] as const;
  for (const [index, [measurement, unit, min, max]] of limits.entries()) {
    story.log(measurement, { value: min, unit }, story.at(story.dayAgo(10 + index), "12:00"));
    story.log(measurement, { value: max, unit }, story.at(story.dayAgo(7 + index), "12:00"));
  }
  // The first instant of a local day, and the last millisecond of the one before.
  const midnight = story.at(story.dayAgo(3), "00:00");
  story.log("weight", { value: 70, unit: "kg" }, midnight, "Exactly midnight.");
  story.log(
    "weight",
    { value: 70.4, unit: "kg" },
    new Date(midnight.getTime() - 1),
    "One ms early.",
  );
  story.log("weight", { value: 69.8, unit: "kg" }, context.anchor, longestNote());
  story.log(
    "waist",
    { value: 88.25, unit: "cm" },
    story.at(story.dayAgo(2), "23:59"),
    longestNote(),
  );
  logEdgeVitals(story);
  return story.readings;
}
