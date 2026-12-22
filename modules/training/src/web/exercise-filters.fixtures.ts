import { ACTIVITIES, exerciseOf } from "../../seed.ts";
import { MUSCLE_GROUPS } from "../vocabulary/muscle-groups.ts";
import type { StoryTag } from "./exercises-page.fixtures.tsx";

// A library as full as the shipped catalogue is expected to be, so the expanded filters can be
// judged at a realistic density: every activity and muscle group, a gym's worth of equipment, the
// common movement families, and a handful of the user's own tags. Names are plausible, not
// authored catalogue text.

const EQUIPMENT_NAMES = [
  "Ab wheel",
  "Barbell",
  "Battle ropes",
  "Bench",
  "Bike",
  "Box",
  "Cable machine",
  "Dip station",
  "Dumbbells",
  "EZ bar",
  "Foam roller",
  "Gymnastic rings",
  "Jump rope",
  "Kettlebells",
  "Landmine",
  "Leg press",
  "Medicine ball",
  "Parallettes",
  "Pull-up bar",
  "Resistance band",
  "Rowing machine",
  "Sandbag",
  "Sled",
  "Slider discs",
  "Squat rack",
  "Stability ball",
  "Suspension trainer",
  "Treadmill",
  "Trap bar",
  "Weight plate",
];

const FAMILY_NAMES = [
  "Bridge",
  "Carry",
  "Crunch",
  "Curl",
  "Deadlift",
  "Dip",
  "Fly",
  "Hinge",
  "Lunge",
  "Plank",
  "Press",
  "Pull-up",
  "Push-up",
  "Raise",
  "Row",
  "Squat",
  "Step-up",
  "Stretch",
];

const id = (block: number, index: number) =>
  `01963d40-0000-7000-8000-${String(block * 1000 + index).padStart(12, "0")}`;
const item = (block: number) => (name: string, index: number) => ({
  id: id(block, index),
  name,
  retired: false,
});

const equipment = EQUIPMENT_NAMES.map(item(5));
const families = FAMILY_NAMES.map(item(6));
const activities = Object.values(ACTIVITIES);
const muscles = MUSCLE_GROUPS.map(({ id: muscle }) => muscle);

/** 90 exercises, cycling through every family, item, activity and muscle group. */
export const REALISTIC_LIBRARY = Array.from({ length: 90 }, (_, index) => {
  const family = families[index % families.length];
  const uses = equipment[index % equipment.length];
  return exerciseOf({
    id: id(7, index),
    name: `${uses?.name ?? ""} ${family?.name.toLowerCase() ?? ""} ${index + 1}`,
    origin: index % 9 === 0 ? "private" : "system",
    activityCategory: activities[index % activities.length] ?? null,
    family: family ?? null,
    equipmentRequirement:
      index % 7 === 6 || uses === undefined ? { kind: "none" } : { kind: "needs", needs: [[uses]] },
    muscleGroups: {
      primary: [muscles[index % muscles.length] ?? "chest"],
      secondary: [muscles[(index + 7) % muscles.length] ?? "lats"],
    },
  });
});

/** The user's own tags, each on a few exercises. */
export const REALISTIC_TAGS: readonly StoryTag[] = [
  "Warm-up",
  "Rehab",
  "Travel",
  "Morning",
  "Home gym",
  "Finisher",
].map((name, index) => ({
  id: id(8, index),
  name,
  exercises: [id(7, index), id(7, index + 10)],
}));
