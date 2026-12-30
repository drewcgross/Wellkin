/* oxlint-disable -- PROTOTYPE (#331): throwaway, never merged. */
// PROTOTYPE (#331). The canvas's figure sprite, copied as drawn: Training's anatomy paths
// (anatomy-regions.ts) as <defs>, plus the simplified thumbnail figure, the Avoid hatch and the
// supporting-step icons. Rendered once per page; figures <use> its parts by id.
import { BACK_DEFS } from "./sprite-back";
import { FRONT_DEFS } from "./sprite-front";
import { THUMB_DEFS } from "./sprite-thumbs";

export const DEFS = FRONT_DEFS + BACK_DEFS + THUMB_DEFS;
export const FRONT = [
  "neck",
  "traps",
  "shoulders",
  "chest",
  "biceps",
  "forearms",
  "abdominals",
  "obliques",
  "hip_flexors",
  "abductors",
  "adductors",
  "quadriceps",
] as const;
export const BACK = [
  "neck",
  "traps",
  "shoulders",
  "upper_back",
  "lats",
  "lower_back",
  "obliques",
  "triceps",
  "forearms",
  "abductors",
  "glutes",
  "adductors",
  "hamstrings",
  "calves",
] as const;
export const THUMB_FRONT = [
  "neck",
  "traps",
  "shoulders",
  "chest",
  "biceps",
  "forearms",
  "abdominals",
  "obliques",
  "hip_flexors",
  "abductors",
  "adductors",
  "quadriceps",
] as const;
export const THUMB_BACK = [
  "neck",
  "traps",
  "shoulders",
  "upper_back",
  "lats",
  "lower_back",
  "obliques",
  "triceps",
  "forearms",
  "abductors",
  "glutes",
  "adductors",
  "hamstrings",
  "calves",
] as const;
