import { seedMetrics, writeSeedReadings } from "@wellkin/biometrics/seed";
import { writeSeedGoals } from "@wellkin/goals/seed";
import {
  type Database,
  fixedClock,
  grantAdministrator,
  type IdGenerator,
  insertUserIfAbsent,
  randomIds,
  runSeed,
  type Tracing,
} from "@wellkin/core/seed";
import { type PersonaKey, personas, personaUserId } from "./personas.ts";

export interface SeedOptions {
  /** Every seeded instant is relative to it, so one anchor always yields the same rows. */
  anchor: Date;
  /** Defaults to every persona. */
  personas?: readonly PersonaKey[];
  /** Issues the run's invocation and correlation ids. */
  ids?: IdGenerator;
}

export interface SeedReport {
  created: PersonaKey[];
  /** Personas whose user already existed; their data is left untouched. */
  skipped: PersonaKey[];
  tracing: Tracing;
}

/** Seeds personas in one transaction as the seed principal. Existing users are skipped. */
export async function seedPersonas(db: Database, options: SeedOptions): Promise<SeedReport> {
  const clock = fixedClock(options.anchor);
  const wanted = personas.filter(
    (persona) => options.personas === undefined || options.personas.includes(persona.key),
  );
  const { tracing, value } = await runSeed(db, options.ids ?? randomIds, clock, async (tx, run) => {
    const created: PersonaKey[] = [];
    const skipped: PersonaKey[] = [];
    // Sequential: a handful of personas in the same transaction, each user before their data.
    for (const persona of wanted) {
      const { key, displayName, unitSystem, timeZone, prngSeed, readings, goals } = persona;
      const id = personaUserId(key);
      const isNew = await insertUserIfAbsent(tx, clock, { id, displayName, unitSystem, timeZone });
      (isNew ? created : skipped).push(key);
      if (!isNew) continue;
      if (persona.administrator) {
        await grantAdministrator(tx, { clock }, { userId: id, grantedBy: run.principal });
      }
      const context = { anchor: options.anchor, timeZone, seed: prngSeed };
      if (readings) await writeSeedReadings(tx, id, readings(context), options.anchor);
      if (goals) {
        await writeSeedGoals(tx, id, goals(context), {
          now: options.anchor,
          timeZone,
          metrics: seedMetrics(),
        });
      }
    }
    return { created, skipped };
  });
  return { ...value, tracing };
}
