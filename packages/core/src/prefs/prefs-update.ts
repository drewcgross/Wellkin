import { z } from "zod";
import { defineCapability } from "../capability/capability.ts";
import { CapabilityError, ErrorCode } from "../capability/result.ts";
import { isIanaTimeZone } from "../time/time-zone.ts";
import { findUserById, updateUserPrefs } from "../user/user-store.ts";
import {
  dateFormatSchema,
  prefsOf,
  prefsOutput,
  timeFormatSchema,
  unitSystemSchema,
  weekdaySchema,
} from "./prefs.ts";

export const prefsUpdate = defineCapability({
  id: "core.prefs.update",
  kind: "command",
  description:
    "Change the user's preferences: the unit system they see and enter measurements in (stored readings are never converted) their IANA timezone, which sets their day boundaries, how dates and times are written (display only), and the first day of their week. Fails with conflict if expectedVersion is not the current version.",
  input: z.strictObject({
    unitSystem: unitSystemSchema,
    timeZone: z.string().refine(isIanaTimeZone, "Not an IANA timezone name"),
    dateFormat: dateFormatSchema,
    timeFormat: timeFormatSchema,
    firstDayOfWeek: weekdaySchema,
    expectedVersion: z.number().int().positive(),
  }),
  output: prefsOutput,
  async handler(ctx, { expectedVersion, ...prefs }) {
    const updated = await updateUserPrefs(ctx.db, ctx.clock, ctx.userId, expectedVersion, prefs);
    if (updated) return prefsOf(updated);
    const current = await findUserById(ctx.db, ctx.userId);
    if (!current) throw new CapabilityError(ErrorCode.NotFound, "Subject user not found");
    throw new CapabilityError(ErrorCode.Conflict, "Preferences changed since expectedVersion", {
      currentVersion: current.version,
    });
  },
});
