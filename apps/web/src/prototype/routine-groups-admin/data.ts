/* oxlint-disable -- PROTOTYPE (#331): throwaway, never merged. */
// PROTOTYPE (#331). The canvas sample data: Wellkin routines and groups. Each step comes already
import { ROUTINES_1 } from "./data-routines-1.ts";
import { ROUTINES_2 } from "./data-routines-2.ts";

// formatted by the routine detail screen (#296); the preview only lays it out.
export interface Step {
  n: string;
  t: string;
  v: string[];
  f: string[];
  m: Omit<Step, "m">[];
}
export interface Routine {
  id: string;
  name: string;
  level: string;
  time: string;
  mins: number;
  /** Working sets by primary muscle. */ p: Record<string, number>;
  /** Secondary muscles. */ also: string[];
  mt: string;
  n: number;
  desc: string;
  eq: string;
  steps: Step[];
  timed: string[];
  unk: string[];
  /** "r" retired, "n" not ready. */ st: "" | "r" | "n";
  todo: string;
}
export interface Group {
  id: string;
  name: string;
  level: string;
  desc: string;
  rs: string[];
  ret?: boolean;
}
export const RS: Routine[] = [...ROUTINES_1, ...ROUTINES_2];
export const G0: Group[] = [
  {
    id: "ar",
    name: "Alongside running",
    level: "Beginner",
    desc: "No squats, lunges or calf raises.",
    rs: ["r1", "r2"],
  },
  { id: "bb", name: "Barbell basics", level: "Beginner", desc: "", rs: ["b1", "b2"] },
  {
    id: "fw",
    name: "Full strength and conditioning rotation for experienced lifters",
    level: "Advanced",
    desc: "Twelve routines for four weeks of varied training.\nStart anywhere: each one stands alone.",
    rs: ["d", "s1", "er", "s2", "bk", "cc", "lp", "ts", "ls", "m", "ri", "a"],
  },
  {
    id: "mc",
    name: "Mixed conditioning",
    level: "Intermediate",
    desc: "Lifting, cardio and boxing in one group.",
    rs: ["mx", "x", "cc"],
  },
  { id: "rn", name: "Running routines", level: "Beginner", desc: "", rs: ["ri", "er", "rw"] },
  { id: "mb", name: "Mobility", level: "", desc: "", rs: ["m"] },
  {
    id: "sh",
    name: "Short on time",
    level: "Beginner",
    desc: "",
    rs: ["bk", "r2", "wr"],
    ret: true,
  },
  {
    id: "sb",
    name: "Strength basics",
    level: "Intermediate",
    desc: "Whole-body strength, then more for the upper body.",
    rs: ["f1", "u2", "s1"],
  },
  {
    id: "f",
    name: "Three-day full body",
    level: "Beginner",
    desc: "Three routines that each work your upper and lower body, with different exercises each day.",
    rs: ["f1", "f2", "f3"],
  },
  {
    id: "ur",
    name: "Upper and lower rotation",
    level: "Intermediate",
    desc: "",
    rs: ["s1", "s2", "u2", "l2"],
  },
  {
    id: "ul",
    name: "Upper and lower split",
    level: "Intermediate",
    desc: "One upper body routine and one lower body routine, with heavier loads.",
    rs: ["s1", "s2"],
  },
];
