import { defineCapability } from "@wellkin/core/server";
import { z } from "zod";
import { fullName, shortName } from "../names.ts";
import { accountOf } from "./account-row.ts";

const optionalName = z.string().nullable();

/** `system.account.getPersonalDetails`: what the user chose to tell Wellkin about themselves. */
export const getPersonalDetails = defineCapability({
  id: "system.account.getPersonalDetails",
  kind: "query",
  description:
    "Get the user's personal details: their first, last and preferred name, each null when not given, and the version. Also their short name (preferred, else first, else null), which greets them, and their full name (first and last, else the short name). Fails with not_found when the user has no account.",
  input: z.strictObject({}),
  output: z.object({
    firstName: optionalName,
    lastName: optionalName,
    preferredName: optionalName,
    shortName: optionalName,
    fullName: optionalName,
    version: z.number().int().positive(),
  }),
  async handler(ctx) {
    const { firstName, lastName, preferredName, version } = await accountOf(ctx);
    const names = { firstName, lastName, preferredName };
    return { ...names, shortName: shortName(names), fullName: fullName(names), version };
  },
});
