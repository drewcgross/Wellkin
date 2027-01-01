import { BALANCE } from "./balance.ts";
import type { Baseline } from "./baseline.ts";
import { CARDIO } from "./cardio.ts";
import { MARTIAL_ARTS } from "./martial-arts.ts";
import { MOBILITY } from "./mobility.ts";
import { MOBILITY_YOGA } from "./mobility-yoga.ts";
import { SPORT } from "./sport.ts";
import { STRENGTH } from "./strength.ts";
import { STRENGTH_CORE } from "./strength-core.ts";
import { STRENGTH_HIPS } from "./strength-hips.ts";
import { STRENGTH_LEGS } from "./strength-legs.ts";
import { STRENGTH_PULL } from "./strength-pull.ts";
import { STRENGTH_PUSH } from "./strength-push.ts";
import { EQUIPMENT, FAMILIES } from "./vocabulary.ts";

/**
 * The baseline catalogue Wellkin ships. Every migrate imports what is missing from it. Activity
 * categories are listed in the order the library groups by. Each activity's exercises live in
 * their own file, strength's split by body region; the baseline catalogue's batches add to them.
 */
export const BASELINE: Baseline = {
  activityCategories: [
    { key: "strength", name: "Strength" },
    { key: "cardio", name: "Cardio" },
    { key: "mobility", name: "Mobility" },
    { key: "balance", name: "Balance" },
    { key: "sport", name: "Sport" },
    { key: "martial-arts", name: "Martial arts" },
  ],
  families: FAMILIES,
  equipment: EQUIPMENT,
  exercises: [
    ...STRENGTH,
    ...STRENGTH_LEGS,
    ...STRENGTH_HIPS,
    ...STRENGTH_PUSH,
    ...STRENGTH_PULL,
    ...STRENGTH_CORE,
    ...CARDIO,
    ...MOBILITY,
    ...MOBILITY_YOGA,
    ...BALANCE,
    ...SPORT,
    ...MARTIAL_ARTS,
  ],
};
