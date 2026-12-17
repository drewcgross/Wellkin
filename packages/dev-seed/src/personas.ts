import {
  edgeReadings,
  imperialReadings,
  longHistoryReadings,
  type ReadingStory,
  sparseReadings,
} from "@wellkin/biometrics/seed";
import { edgeGoals, type GoalStory, imperialGoals, longHistoryGoals } from "@wellkin/goals/seed";
import type { SeedAccount } from "@wellkin/account/seed";
import { type NewUser, UnitSystem, uuidV5 } from "@wellkin/core/seed";

export const PersonaKey = {
  New: "new",
  Sparse: "sparse",
  LongHistory: "long-history",
  ImperialFarTz: "imperial-far-tz",
  Edge: "edge",
  Admin: "admin",
} as const;
export type PersonaKey = (typeof PersonaKey)[keyof typeof PersonaKey];

/**
 * One scenario the UI must handle (issue #21, "Personas"): a user and their preferences, with
 * data from module seed builders.
 */
export interface Persona extends NewUser {
  key: PersonaKey;
  /** What this persona exists to show, for the dev user-switcher. */
  purpose: string;
  tags: readonly string[];
  /** Seeds every builder's PRNG. Fixed forever: changing it changes the persona's data. */
  prngSeed: number;
  /** The persona's account and names, in system.account. */
  account: SeedAccount & { firstName: string; lastName: string };
  /** The persona's Biometrics readings; none when absent. */
  readings?: ReadingStory;
  /** The persona's goals; none when absent. */
  goals?: GoalStory;
  /** Granted administrator by the seed (ADR 0008); a plain user when absent. */
  administrator?: true;
}

// The switcher auto-selects the first persona, so the everyday one leads.
export const personas: readonly Persona[] = [
  {
    key: PersonaKey.New,
    account: {
      username: "nova.new",
      email: "nova.new@example.com",
      firstName: "Nova",
      lastName: "New",
    },
    unitSystem: UnitSystem.Metric,
    timeZone: "Europe/London",
    purpose: "First run: no data anywhere, every empty state.",
    tags: ["empty"],
    prngSeed: 1,
  },
  {
    key: PersonaKey.Sparse,
    account: {
      username: "sam.sparse",
      email: "sam.sparse@example.com",
      firstName: "Sam",
      lastName: "Sparse",
    },
    unitSystem: UnitSystem.Metric,
    timeZone: "America/New_York",
    purpose: "A few readings over two weeks and no goals.",
    tags: ["few readings", "no goals"],
    prngSeed: 2,
    readings: sparseReadings,
  },
  {
    key: PersonaKey.LongHistory,
    account: {
      username: "lena.long",
      email: "lena.long@example.com",
      firstName: "Lena",
      lastName: "Long",
      picture: true,
    },
    unitSystem: UnitSystem.Metric,
    timeZone: "Europe/Berlin",
    purpose:
      "About three years of readings with gaps, edits and deletions, closed and active goals, and a picture avatar.",
    tags: ["dense", "edited", "deleted", "goals", "picture"],
    prngSeed: 3,
    readings: longHistoryReadings,
    goals: longHistoryGoals,
  },
  {
    key: PersonaKey.ImperialFarTz,
    account: {
      username: "ike.imperial",
      email: "ike.imperial@example.com",
      firstName: "Ike",
      lastName: "Imperial",
    },
    unitSystem: UnitSystem.Imperial,
    timeZone: "Pacific/Auckland",
    purpose: "Imperial units in a timezone far from UTC.",
    tags: ["far timezone"],
    prngSeed: 4,
    readings: imperialReadings,
    goals: imperialGoals,
  },
  {
    key: PersonaKey.Edge,
    account: {
      username: "edie.edge",
      email: "edie.edge@example.com",
      firstName: "Edie",
      lastName: "Edge",
    },
    unitSystem: UnitSystem.Metric,
    // A half-hour offset with DST, so day boundaries never sit on a whole UTC hour.
    timeZone: "America/St_Johns",
    purpose: "Values at the limits, exact day-boundary readings and long notes.",
    tags: ["limits", "day boundaries", "long notes"],
    prngSeed: 5,
    readings: edgeReadings,
    goals: edgeGoals,
  },
  {
    key: PersonaKey.Admin,
    account: {
      username: "alex.admin",
      email: "alex.admin@example.com",
      firstName: "Alex",
      lastName: "Admin",
    },
    unitSystem: UnitSystem.Metric,
    timeZone: "Europe/Dublin",
    purpose: "An administrator, with the Administration menu, and no wellness data.",
    tags: ["administrator", "empty"],
    prngSeed: 6,
    administrator: true,
  },
];

// Fixed forever: changing it changes every persona's user id.
const PERSONA_NAMESPACE = "5d1f0b7e-3c3a-4f6e-9a57-2f0f6c1d9b40";

/** A persona's user id: the UUIDv5 of its key, so it is the same in every database. */
export function personaUserId(key: PersonaKey): string {
  return uuidV5(key, PERSONA_NAMESPACE);
}
