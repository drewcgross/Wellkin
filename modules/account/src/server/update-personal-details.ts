import { CapabilityError, ErrorCode, plainDateIn } from "@wellkin/core";
import { type CapabilityContext, defineCapability } from "@wellkin/core/server";
import { and, eq } from "drizzle-orm";
import { z } from "zod";
import { NAME_MAX, PRONOUNS_MAX } from "../account-terms.ts";
import { DATE_OF_BIRTH_MAX_YEARS, dateOfBirthViolation } from "../date-of-birth.ts";
import { personalDetailsFields } from "../personal-details-input.ts";
import { accountOf } from "./account-row.ts";
import { personalDetailsOf, personalDetailsOutput } from "./personal-details.ts";
import { account } from "./schema.ts";

const input = z.strictObject({
  ...personalDetailsFields,
  expectedVersion: z.number().int().positive(),
});

const prefs = z.object({ timeZone: z.string() });

/** Today's date in the user's timezone, which says whether a date of birth is in the future. */
async function userToday(ctx: CapabilityContext<"user">): Promise<string> {
  const result = await ctx.invoke("core.prefs.get", {});
  if (!result.ok) throw new Error(`core.prefs.get failed with ${result.error.code}`);
  return plainDateIn(ctx.clock.now(), prefs.parse(result.value).timeZone);
}

/** `system.account.updatePersonalDetails`: the user changes what they tell Wellkin about themselves. */
export const updatePersonalDetails = defineCapability({
  id: "system.account.updatePersonalDetails",
  kind: "command",
  description: `Replace the user's personal details: first, last and preferred name (each up to ${NAME_MAX} characters), pronouns (up to ${PRONOUNS_MAX}) and date of birth. Every field is optional; one left out, null or blank is cleared. Text is normalized (NFC, trimmed) and refused with invalid_input if it holds control or bidirectional control characters. Returns the details as getPersonalDetails does. Fails with conflict if expectedVersion is not the current version, and with rule_violation on \`dateOfBirth\` when it is after today in the user's timezone (\`in_future\`) or more than ${DATE_OF_BIRTH_MAX_YEARS} years before it (\`too_long_ago\`).`,
  input,
  output: personalDetailsOutput,
  async handler(ctx, { expectedVersion, dateOfBirth = null, ...textDetails }) {
    if (dateOfBirth !== null) {
      const rule = dateOfBirthViolation(dateOfBirth, await userToday(ctx));
      if (rule) {
        throw new CapabilityError(ErrorCode.RuleViolation, "The date of birth breaks a rule", {
          violations: [{ field: "dateOfBirth", rule }],
        });
      }
    }
    const [updated] = await ctx.db
      .update(account)
      .set({
        firstName: textDetails.firstName ?? null,
        lastName: textDetails.lastName ?? null,
        preferredName: textDetails.preferredName ?? null,
        pronouns: textDetails.pronouns ?? null,
        dateOfBirth,
        version: expectedVersion + 1,
        updatedAt: ctx.clock.now(),
      })
      .where(and(eq(account.id, ctx.userId), eq(account.version, expectedVersion)))
      .returning();
    if (updated) return personalDetailsOf(updated);
    const current = await accountOf(ctx);
    throw new CapabilityError(
      ErrorCode.Conflict,
      "Personal details changed since expectedVersion",
      {
        currentVersion: current.version,
      },
    );
  },
});
