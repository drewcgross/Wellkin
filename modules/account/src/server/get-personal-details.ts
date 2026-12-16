import { defineCapability } from "@wellkin/core/server";
import { z } from "zod";
import { accountOf } from "./account-row.ts";
import { personalDetailsOf, personalDetailsOutput } from "./personal-details.ts";

/** `system.account.getPersonalDetails`: what the user chose to tell Wellkin about themselves. */
export const getPersonalDetails = defineCapability({
  id: "system.account.getPersonalDetails",
  kind: "query",
  description:
    "Get the user's personal details: their first, last and preferred name, pronouns and date of birth (YYYY-MM-DD), each null when not given, and the version. Also their short name (preferred, else first, else null), which greets them, and their full name (first and last, else the short name). Fails with not_found when the user has no account.",
  input: z.strictObject({}),
  output: personalDetailsOutput,
  async handler(ctx) {
    return personalDetailsOf(await accountOf(ctx));
  },
});
