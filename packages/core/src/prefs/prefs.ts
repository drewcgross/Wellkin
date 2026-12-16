import { z } from "zod";
import { DateFormat, TimeFormat, Weekday } from "../time/date-time-format.ts";
import type { User } from "../user/user.ts";
import { UnitSystem } from "../user/user.ts";

export const unitSystemSchema = z.enum([UnitSystem.Metric, UnitSystem.Imperial]);
export const dateFormatSchema = z.enum(Object.values(DateFormat));
export const timeFormatSchema = z.enum(Object.values(TimeFormat));
export const weekdaySchema = z.enum(Object.values(Weekday));

/** What `core.prefs.get` and `core.prefs.update` return. */
export const prefsOutput = z.object({
  unitSystem: unitSystemSchema,
  /** IANA timezone name; the user's day boundaries use it. */
  timeZone: z.string(),
  /** How dates are written: "Dec 16, 2026", "16 Dec 2026" or "2026-12-16". */
  dateFormat: dateFormatSchema,
  /** How times of day are written: "7:15 PM" or "19:15". */
  timeFormat: timeFormatSchema,
  /** The day the user's week starts; stored for weekly views, which do not exist yet. */
  firstDayOfWeek: weekdaySchema,
  /** Pass back as `expectedVersion` to update. */
  version: z.number().int(),
});

/** A user's preferences as the capabilities return them. */
export const prefsOf = (user: User): z.infer<typeof prefsOutput> => ({
  unitSystem: user.unitSystem,
  timeZone: user.timeZone,
  dateFormat: user.dateFormat,
  timeFormat: user.timeFormat,
  firstDayOfWeek: user.firstDayOfWeek,
  version: user.version,
});
