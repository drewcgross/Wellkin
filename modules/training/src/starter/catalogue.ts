import { RoutineLevel } from "../routine/routine-document.ts";
import { BOOTCAMP_CONDITIONING } from "./bootcamp-conditioning.ts";
import { BOOTCAMP_MOBILITY } from "./bootcamp-mobility.ts";
import { BOOTCAMP_STRENGTH } from "./bootcamp-strength.ts";
import { CARDIO_ROUTINES } from "./cardio.ts";
import type { Starters } from "./starter.ts";

/** The routines Wellkin ships, and its groups of them. Every migrate imports what is missing. */
export const STARTERS: Starters = {
  routines: [
    ...BOOTCAMP_STRENGTH,
    ...BOOTCAMP_CONDITIONING,
    ...BOOTCAMP_MOBILITY,
    ...CARDIO_ROUTINES,
  ],
  groups: [
    {
      key: "home-strength-bootcamp",
      name: "Home strength bootcamp",
      level: RoutineLevel.Intermediate,
      description:
        "Twelve routines for your whole body at home: strength, jumps, boxing, yoga and stretching. You need dumbbells and a pull-up bar.",
      routines: [
        "legs-and-back",
        "boxing-conditioning",
        "chest-shoulders-and-triceps",
        "stretching",
        "back-and-biceps",
        "jump-training",
        "core",
        "shoulders-and-arms",
        "yoga-and-balance",
        "full-body-core",
        "chest-and-back",
        "cardio-mix",
      ],
    },
    {
      key: "cardio-endurance",
      name: "Cardio endurance",
      level: RoutineLevel.Intermediate,
      description: "Five routines on foot, from an easy walk to a long run. You need no equipment.",
      routines: ["easy-run", "tempo-run", "hill-repeats", "long-run", "recovery-walk"],
    },
  ],
};
