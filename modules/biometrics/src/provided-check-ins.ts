import type { ConfiguredMeasurement, MeasurementId } from "./catalogue.ts";

/** The check-ins Wellkin provides every user, until the user deletes them. */
export const ProvidedCheckIn = { Daily: "daily", Weekly: "weekly", Recovery: "recovery" } as const;
export type ProvidedCheckIn = (typeof ProvidedCheckIn)[keyof typeof ProvidedCheckIn];

/**
 * The check-ins every user starts with, in order, and the measurements each starts with. Changing this
 * changes them for users who have not yet changed any of their check-ins, as those are not stored
 * until then.
 */
export const PROVIDED_CHECK_INS: readonly {
  provided: ProvidedCheckIn;
  members: readonly MeasurementId[];
}[] = [
  { provided: ProvidedCheckIn.Daily, members: ["weight", "resting-heart-rate"] },
  { provided: ProvidedCheckIn.Weekly, members: ["weight", "body-fat", "waist", "hips"] },
  {
    provided: ProvidedCheckIn.Recovery,
    members: ["resting-heart-rate", "heart-rate-variability", "resting-respiratory-rate"],
  },
];

/** The UI text key of a provided check-in's name. */
export const providedNameKey = (provided: ProvidedCheckIn) =>
  `modules.biometrics.checkIn.${provided}` as const;

/** The UI text key of a provided check-in's default description. */
export const providedDescriptionKey = (provided: ProvidedCheckIn) =>
  `modules.biometrics.checkIn.${provided}.description` as const;

/**
 * The provided check-ins as this deployment configures its catalogue: a member the catalogue does
 * not hold is left out, so a check-in never offers a measurement the user cannot record.
 */
export function providedCheckIns(catalogue: readonly ConfiguredMeasurement[]) {
  const configured = new Set<string>(catalogue.map(({ id }) => id));
  return PROVIDED_CHECK_INS.map(({ provided, members }) => ({
    provided,
    members: members.filter((member) => configured.has(member)),
  }));
}
