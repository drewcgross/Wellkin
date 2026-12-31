import type { RoutineGroupItem } from "./routines-query.ts";

/** A group of Wellkin's routines in a story, its routines by name, in order. */
export type StoryGroup = Omit<RoutineGroupItem, "routines"> & { names: readonly string[] };

const idOf = (count: number) => `01963d40-0000-7000-8000-${String(400 + count).padStart(12, "0")}`;

export const FULL_BODY: StoryGroup = {
  id: idOf(1),
  name: "Three-day full body",
  level: "beginner",
  description:
    "Three routines that each work your upper and lower body, with different exercises each day.",
  names: ["Full body one", "Full body two", "Full body three"],
};
export const SPLIT: StoryGroup = {
  id: idOf(2),
  name: "Upper and lower split",
  level: "intermediate",
  description: "One routine for your upper body and one for your lower body.",
  names: ["Upper body strength", "Lower body strength"],
};
const ALONGSIDE: StoryGroup = {
  id: idOf(3),
  name: "Alongside running",
  level: "beginner",
  description: "Short strength routines to go with your runs.",
  names: ["Upper body for runners", "Hips and core"],
};
/** The boards' groups, in the boards' order. */
export const STORY_GROUPS: readonly StoryGroup[] = [FULL_BODY, SPLIT, ALONGSIDE];

/** More routines than there is room for, several of them silent on their muscles. */
export const MANY: StoryGroup = {
  id: idOf(4),
  name: "A bit of everything, one after another",
  level: null,
  description: null,
  names: [
    "First runs",
    "Boxing and core",
    "Hip and shoulder mobility",
    "Easy run",
    "Core basics",
    "Back and core",
    "Deadlift day",
    "Arms and shoulders",
  ],
};
/** One more than there is room for on a wide page, all of them said to work something. */
export const FIVE: StoryGroup = {
  id: idOf(5),
  name: "Five short days",
  level: "advanced",
  description: null,
  names: [
    "Core basics",
    "Back and core",
    "Hips and core",
    "Arms and shoulders",
    "Bodyweight circuit",
  ],
};
