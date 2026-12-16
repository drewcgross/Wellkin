import { z } from "zod";
import { fullName, shortName } from "../names.ts";
import type { account } from "./schema.ts";

const optionalText = z.string().nullable();

/** Personal details as the module's capabilities return them. */
export const personalDetailsOutput = z.object({
  firstName: optionalText,
  lastName: optionalText,
  preferredName: optionalText,
  pronouns: optionalText,
  /** A calendar date (YYYY-MM-DD). */
  dateOfBirth: optionalText,
  shortName: optionalText,
  fullName: optionalText,
  version: z.number().int().positive(),
});

/** The personal details an account row holds, with the names derived from them. */
export function personalDetailsOf(
  row: typeof account.$inferSelect,
): z.input<typeof personalDetailsOutput> {
  const { firstName, lastName, preferredName, pronouns, dateOfBirth, version } = row;
  const names = { firstName, lastName, preferredName };
  return {
    ...names,
    pronouns,
    dateOfBirth,
    shortName: shortName(names),
    fullName: fullName(names),
    version,
  };
}
