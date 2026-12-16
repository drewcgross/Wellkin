import { catalogueUnit, MEASUREMENTS } from "../catalogue.ts";
import { valueRuleOf } from "../server/rules.ts";
import { type tellStory, typed } from "./story.ts";

// Every measurement beyond weight, body fat and waist, told after a persona's readings of those so
// they stay exactly as they were.

type Story = ReturnType<typeof tellStory>;

/** A value around `centre`, up to `spread` either side, typed at `step`. */
const around = (story: Story, centre: number, spread: number, step: number) =>
  typed(centre + (story.random() * 2 - 1) * spread, step);

/**
 * Long history's last six months: weekly morning vitals (blood pressure as two readings taken
 * together), weekly body composition, monthly circumferences, a cold's temperatures, height once,
 * long ago, and weekly subjective ratings.
 */
export function logLongHistoryVitals(story: Story, days: number): void {
  story.log("height", { value: 178.4, unit: "cm" }, story.at(story.dayAgo(days - 2), "09:00"));
  for (const [daysAgo, celsius] of [
    [93, 36.7],
    [92, 37.9],
    [91, 38.4],
    [90, 37.6],
    [89, 36.9],
  ] as const) {
    story.log(
      "body-temperature",
      { value: celsius, unit: "celsius" },
      story.at(story.dayAgo(daysAgo), story.time(story.between(7, 21), 0)),
    );
  }
  for (let daysAgo = 26 * 7; daysAgo >= 0; daysAgo -= 7) {
    const day = story.dayAgo(daysAgo);
    const morning = story.at(day, story.time(7, story.between(0, 30)));
    story.log("resting-heart-rate", { value: around(story, 60, 4, 1), unit: "bpm" }, morning);
    story.log("heart-rate-variability", { value: around(story, 55, 12, 1), unit: "ms" }, morning);
    story.log(
      "systolic-blood-pressure",
      { value: around(story, 120, 8, 1), unit: "mmHg" },
      morning,
    );
    story.log(
      "diastolic-blood-pressure",
      { value: around(story, 78, 5, 1), unit: "mmHg" },
      morning,
    );
    story.log(
      "resting-respiratory-rate",
      { value: around(story, 14, 1.5, 0.1), unit: "breaths-per-min" },
      morning,
    );
    story.log(
      "blood-oxygen-saturation",
      { value: around(story, 97, 1, 1), unit: "percent" },
      morning,
    );
    const scale = story.at(day, "08:45");
    story.log("muscle-mass", { value: around(story, 36, 0.6, 0.1), unit: "kg" }, scale);
    story.log("lean-body-mass", { value: around(story, 64, 0.8, 0.1), unit: "kg" }, scale);
    story.log("body-water", { value: around(story, 55, 1, 0.1), unit: "percent" }, scale);
    if (daysAgo % 28 === 0) {
      const evening = story.at(day, "21:15");
      for (const [measurement, centre] of [
        ["neck", 39],
        ["chest", 102],
        ["hips", 100],
        ["upper-arm", 33],
        ["forearm", 28],
        ["thigh", 57],
        ["calf", 38],
      ] as const) {
        story.log(measurement, { value: around(story, centre, 0.8, 0.5), unit: "cm" }, evening);
      }
    }
  }
  logLongHistoryRatings(story);
}

/**
 * Long history's subjective ratings: a weekly evening check of each on its 0–10 scale, pain and
 * soreness flaring for a fortnight. Told after the rest so their values stay as they were.
 */
function logLongHistoryRatings(story: Story): void {
  const unit = "scale:0-10";
  for (let daysAgo = 26 * 7 + 3; daysAgo >= 0; daysAgo -= 7) {
    const evening = story.at(story.dayAgo(daysAgo), story.time(20, story.between(0, 45)));
    const flare = daysAgo >= 60 && daysAgo < 75 ? 4 : 0;
    for (const [measurement, centre] of [
      ["energy", 6],
      ["fatigue", 4],
      ["soreness", 2 + flare],
      ["pain", 1 + flare],
      ["perceived-stress", 4],
    ] as const) {
      const value = Math.min(10, Math.max(0, around(story, centre, 2, 1)));
      story.log(measurement, { value, unit }, evening);
    }
  }
}

/** Imperial far-TZ: height, chest and hips in inches, and a feverish week in °F. */
export function logImperialVitals(story: Story): void {
  story.log("height", { value: 69.5, unit: "in" }, story.at(story.dayAgo(58), "07:00"));
  for (const daysAgo of [56, 28, 0]) {
    const morning = story.at(story.dayAgo(daysAgo), "07:10");
    story.log("chest", { value: around(story, 41, 0.4, 0.25), unit: "in" }, morning);
    story.log("hips", { value: around(story, 40, 0.4, 0.25), unit: "in" }, morning);
  }
  for (const [daysAgo, fahrenheit] of [
    [20, 98.4],
    [19, 100.9],
    [18, 101.6],
    [17, 99.8],
    [16, 98.7],
  ] as const) {
    story.log(
      "body-temperature",
      { value: fahrenheit, unit: "fahrenheit" },
      story.at(story.dayAgo(daysAgo), story.time(8, story.between(0, 59))),
    );
  }
}

/** Edge's own story puts these at their limits. */
const AT_LIMITS_ALREADY: ReadonlySet<string> = new Set(["weight", "body-fat", "waist"]);

/** Edge: every other measurement at both of its default limits (a scale's bounds). */
export function logEdgeVitals(story: Story): void {
  const added = MEASUREMENTS.filter(({ id }) => !AT_LIMITS_ALREADY.has(id));
  for (const [index, entry] of added.entries()) {
    const day = story.dayAgo(20 + index);
    const unit = catalogueUnit(entry);
    const { limits } = valueRuleOf(entry);
    story.log(entry.id, { value: limits.min, unit }, story.at(day, "10:00"));
    story.log(entry.id, { value: limits.max, unit }, story.at(day, "14:00"));
  }
}
