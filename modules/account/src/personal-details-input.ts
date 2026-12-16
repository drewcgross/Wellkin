import { userText } from "@wellkin/core";
import { z } from "zod";
import { NAME_MAX, PRONOUNS_MAX } from "./account-terms.ts";

// Every field is replaced: one left out, null or blank is cleared, stored as absent.
const optionalText = (max: number, description: string) =>
  userText({ max }).nullable().optional().meta({ description });

/**
 * Personal details as a user enters them: the update capability's input, less its version, and
 * what the form checks before sending. The capability's check is the one that counts.
 */
export const personalDetailsFields = {
  firstName: optionalText(NAME_MAX, "Up to 100 characters."),
  lastName: optionalText(NAME_MAX, "Up to 100 characters."),
  preferredName: optionalText(
    NAME_MAX,
    "What the user likes to be called; it greets them. Up to 100 characters.",
  ),
  pronouns: optionalText(PRONOUNS_MAX, "Free text, up to 40 characters."),
  dateOfBirth: z.iso.date().nullable().optional().meta({
    description:
      "A calendar date (YYYY-MM-DD): not after today in the user's timezone, nor more than 130 years before it.",
  }),
};

export const personalDetailsInput = z.strictObject(personalDetailsFields);
