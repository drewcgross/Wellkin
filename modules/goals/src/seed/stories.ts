import { instantAt, plainDateIn, seededRandom, seededUuidV7 } from "@wellkin/core";
import { Direction } from "../goal-terms.ts";
import { NOTE_MAX_LENGTH } from "../server/rules.ts";
import type { SeedGoal } from "./seed-goal.ts";

// The Goals side of each persona (spec #21 "Personas"). Targets are set against the persona's
// Biometrics story, so met and not-met show; whether a goal is met is derived on every read.

/** What a goal story is told relative to: the same context always tells the same story. */
export interface GoalStoryContext {
  /** The seed's "now": every goal is set and changed at or before it. */
  anchor: Date;
  /** The user's timezone: days and times of day are on their calendar. */
  timeZone: string;
  /** Seeds the story's pseudo-random choices; fixed per persona. */
  seed: number;
}

/** A seed builder: the goals one scenario holds. */
export type GoalStory = (context: GoalStoryContext) => SeedGoal[];

const DAY_MS = 86_400_000;
const WEIGHT = "modules.biometrics.weight";
const BODY_FAT = "modules.biometrics.body-fat";
const WAIST = "modules.biometrics.waist";

function tellGoalStory({ anchor, timeZone, seed }: GoalStoryContext) {
  const random = seededRandom(seed);
  const today = Date.parse(plainDateIn(anchor, timeZone));
  /** The calendar date `daysAgo` days before the anchor's, in the user's timezone. */
  const dayAgo = (daysAgo: number) => new Date(today - daysAgo * DAY_MS).toISOString().slice(0, 10);
  /** The instant `time` ("07:15") on the day `daysAgo` days before the anchor's. */
  const at = (daysAgo: number, time: string) => instantAt(dayAgo(daysAgo), time, timeZone);
  /** A goal set at `createdAt`, before any edit or close. */
  const goal = (
    fields: Omit<SeedGoal, "id" | "edits" | "closed"> & Partial<Pick<SeedGoal, "edits" | "closed">>,
  ): SeedGoal => ({
    id: seededUuidV7(fields.createdAt, random),
    edits: [],
    closed: null,
    ...fields,
  });
  return { dayAgo, at, goal };
}

/**
 * Long history: two closed goals (one met before closing, one not, past its deadline) and two
 * active ones (one met, one not met and past a deadline it was edited to).
 */
export function longHistoryGoals(context: GoalStoryContext): SeedGoal[] {
  const { dayAgo, at, goal } = tellGoalStory(context);
  return [
    goal({
      metricId: WEIGHT,
      direction: Direction.AtMost,
      target: { value: 87, unit: "kg" },
      deadline: dayAgo(820),
      createdAt: at(1000, "20:00"),
      edits: [{ at: at(900, "21:10"), target: { value: 89, unit: "kg" } }],
      closed: { at: at(640, "19:30"), note: "Got there and kept it off." },
    }),
    goal({
      metricId: WAIST,
      direction: Direction.AtMost,
      target: { value: 85, unit: "cm" },
      deadline: dayAgo(240),
      createdAt: at(540, "21:30"),
      closed: { at: at(180, "21:05"), note: null },
    }),
    goal({
      metricId: WEIGHT,
      direction: Direction.AtMost,
      target: { value: 78, unit: "kg" },
      deadline: dayAgo(150),
      createdAt: at(420, "08:30"),
      edits: [{ at: at(160, "07:45"), deadline: dayAgo(30) }],
    }),
    goal({
      metricId: BODY_FAT,
      direction: Direction.AtMost,
      target: { value: 25, unit: "percent" },
      deadline: null,
      createdAt: at(300, "09:00"),
    }),
  ];
}

/** Imperial far-TZ: one active weight goal, its target typed in pounds, due in three months. */
export function imperialGoals(context: GoalStoryContext): SeedGoal[] {
  const { dayAgo, at, goal } = tellGoalStory(context);
  return [
    goal({
      metricId: WEIGHT,
      direction: Direction.AtMost,
      target: { value: 175, unit: "lb" },
      deadline: dayAgo(-90),
      createdAt: at(40, "06:45"),
    }),
  ];
}

/** A closing note of exactly the maximum characters (code points), with accents and emoji. */
function longestNote(): string {
  const phrase = "Hit the café-to-summit ride target 🚵‍♀️, so closing this one.\n";
  const characters = Array.from(phrase.repeat(NOTE_MAX_LENGTH)).slice(0, NOTE_MAX_LENGTH);
  // Notes are stored trimmed, so end on a character that is not whitespace.
  characters[NOTE_MAX_LENGTH - 1] = ".";
  return characters.join("");
}

/**
 * Edge: an active goal at a metric's lower limit, set at exactly local midnight and due today,
 * and a goal at the upper limit closed exactly at the anchor with a full-length note.
 */
export function edgeGoals(context: GoalStoryContext): SeedGoal[] {
  const { dayAgo, at, goal } = tellGoalStory(context);
  return [
    goal({
      metricId: WEIGHT,
      direction: Direction.AtMost,
      target: { value: 20, unit: "kg" },
      deadline: dayAgo(0),
      createdAt: at(5, "00:00"),
    }),
    goal({
      metricId: WAIST,
      direction: Direction.AtLeast,
      target: { value: 250, unit: "cm" },
      deadline: null,
      createdAt: at(20, "12:00"),
      closed: { at: context.anchor, note: longestNote() },
    }),
  ];
}
