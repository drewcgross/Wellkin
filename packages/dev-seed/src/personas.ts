import { type NewUser, UnitSystem } from "@wellkin/core/seed";
import { uuidV5 } from "./uuid-v5.ts";

export const PersonaKey = {
  New: "new",
  Sparse: "sparse",
  LongHistory: "long-history",
  ImperialFarTz: "imperial-far-tz",
  Edge: "edge",
} as const;
export type PersonaKey = (typeof PersonaKey)[keyof typeof PersonaKey];

/**
 * One scenario the UI must handle (issue #21, "Personas"). A persona composes module seed
 * builders for its data; until modules exist it is a user and their preferences only.
 */
export interface Persona extends NewUser {
  key: PersonaKey;
  /** What this persona exists to show, for the dev user-switcher. */
  purpose: string;
  tags: readonly string[];
}

// The switcher auto-selects the first persona, so the everyday one leads.
export const personas: readonly Persona[] = [
  {
    key: PersonaKey.New,
    displayName: "Nova New",
    unitSystem: UnitSystem.Metric,
    timeZone: "Europe/London",
    purpose: "First run: no data anywhere, every empty state.",
    tags: ["empty"],
  },
  {
    key: PersonaKey.Sparse,
    displayName: "Sam Sparse",
    unitSystem: UnitSystem.Metric,
    timeZone: "America/New_York",
    purpose: "A few readings over two weeks and no goals.",
    tags: ["few readings", "no goals"],
  },
  {
    key: PersonaKey.LongHistory,
    displayName: "Lena Long",
    unitSystem: UnitSystem.Metric,
    timeZone: "Europe/Berlin",
    purpose: "About three years of readings with gaps, edits, deletions and closed goals.",
    tags: ["dense", "edited", "deleted", "goals"],
  },
  {
    key: PersonaKey.ImperialFarTz,
    displayName: "Ike Imperial",
    unitSystem: UnitSystem.Imperial,
    timeZone: "Pacific/Auckland",
    purpose: "Imperial units in a timezone far from UTC.",
    tags: ["far timezone"],
  },
  {
    key: PersonaKey.Edge,
    displayName: "Edie Edge",
    unitSystem: UnitSystem.Metric,
    // A half-hour offset with DST, so day boundaries never sit on a whole UTC hour.
    timeZone: "America/St_Johns",
    purpose: "Values at the limits, exact day-boundary readings and long notes.",
    tags: ["limits", "day boundaries", "long notes"],
  },
];

// Fixed forever: changing it changes every persona's user id.
const PERSONA_NAMESPACE = "5d1f0b7e-3c3a-4f6e-9a57-2f0f6c1d9b40";

/** A persona's user id: the UUIDv5 of its key, so it is the same in every database. */
export function personaUserId(key: PersonaKey): string {
  return uuidV5(key, PERSONA_NAMESPACE);
}
