import type { MeasureId } from "./catalogue.ts";

/** The check-ins Wellkin provides every user (spec #51), until the user deletes them. */
export const ProvidedCheckIn = { Daily: "daily", Weekly: "weekly", Recovery: "recovery" } as const;
export type ProvidedCheckIn = (typeof ProvidedCheckIn)[keyof typeof ProvidedCheckIn];

/**
 * The check-ins every user starts with, in order, and the measures each starts with
 * (requirements §6: decided in UX). Changing this changes them for users who have not yet
 * changed any of their check-ins, as those are not stored until then.
 */
export const PROVIDED_CHECK_INS: readonly {
  provided: ProvidedCheckIn;
  members: readonly MeasureId[];
}[] = [
  { provided: ProvidedCheckIn.Daily, members: ["weight"] },
  { provided: ProvidedCheckIn.Weekly, members: ["weight", "body-fat", "waist"] },
  { provided: ProvidedCheckIn.Recovery, members: [] },
];

/** The UI text key of a provided check-in's name. */
export const providedNameKey = (provided: ProvidedCheckIn) =>
  `modules.biometrics.checkIn.${provided}` as const;
