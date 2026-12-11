import { z } from "zod";
import { UnitSystem } from "../user/user.ts";

export const unitSystemSchema = z.enum([UnitSystem.Metric, UnitSystem.Imperial]);

/** What `core.prefs.get` and `core.prefs.update` return. */
export const prefsOutput = z.object({
  unitSystem: unitSystemSchema,
  /** IANA timezone name; the user's day boundaries use it. */
  timeZone: z.string(),
  /** Pass back as `expectedVersion` to update. */
  version: z.number().int(),
});
