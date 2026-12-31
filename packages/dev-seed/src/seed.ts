import { writeSeedAccount } from "@wellkin/account/seed/server";
import { seedMetrics } from "@wellkin/biometrics/seed";
import { writeSeedReadings } from "@wellkin/biometrics/seed/server";
import { writeSeedVersions } from "@wellkin/content/seed";
import { writeSeedGoals } from "@wellkin/goals/seed";
import {
  writeSeedExercises,
  writeSeedRoutineGroups,
  writeSeedRoutines,
} from "@wellkin/training/seed/server";
import {
  type Database,
  fixedClock,
  grantAdministrator,
  type IdGenerator,
  insertUserIfAbsent,
  PrincipalKind,
  randomIds,
  runSeed,
  setTracing,
  type Tracing,
  uuidV5,
} from "@wellkin/core/seed";
import { BIOMETRICS_OWNER, biometricsVersions } from "./content-versions.ts";
import { PersonaKey, personas, personaUserId } from "./personas.ts";
import { groupedRoutines, wellkinGroups } from "./routine-groups.ts";
import { ownRoutines, wellkinRoutines } from "./routines.ts";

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

/**
 * Seeds personas in one transaction as the seed principal. Existing users are skipped. With Admin,
 * also Biometrics' sample content versions, unless Biometrics already has versions. Training's
 * system exercises come from its baseline catalogue on migrate, not from here.
 */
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
      const { key, unitSystem, timeZone, prngSeed, readings, goals } = persona;
      const id = personaUserId(key);
      const isNew = await insertUserIfAbsent(tx, clock, { id, unitSystem, timeZone });
      (isNew ? created : skipped).push(key);
      if (!isNew) continue;
      await writeSeedAccount(tx, id, persona.account, options.anchor);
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
    if (created.includes(PersonaKey.LongHistory)) {
      await writeSeedExercises(
        tx,
        [deficitPushUp(personaUserId(PersonaKey.LongHistory))],
        options.anchor,
      );
      // Wellkin's, and its groups, are written by whichever run comes first, and left alone by the
      // others.
      await writeSeedRoutines(
        tx,
        [
          ...ownRoutines(personaUserId(PersonaKey.LongHistory)),
          ...wellkinRoutines(),
          ...groupedRoutines(),
        ],
        options.anchor,
      );
      await writeSeedRoutineGroups(tx, wellkinGroups(), options.anchor);
    }
    const admin = wanted.find(({ key }) => key === PersonaKey.Admin);
    if (admin) {
      // Attributed to the administrator, as if made in the Content Studio; skipped once seeded.
      const principal = { kind: PrincipalKind.User, id: personaUserId(admin.key) };
      await setTracing(tx, { ...run, principal }, clock.now());
      await writeSeedVersions(
        tx,
        BIOMETRICS_OWNER,
        biometricsVersions(options.anchor, admin.timeZone),
      );
      await setTracing(tx, run, clock.now());
    }
    return { created, skipped };
  });
  return { ...value, tracing };
}

// Fixed forever: changing it changes the id of every exercise the seed writes.
const EXERCISE_NAMESPACE = "5a0f0d5e-6f4e-4e8b-9a39-5f5b2b0e7c11";

/** A seeded exercise's id: the UUIDv5 of its key, so it is the same in every dev database. */
const seedExerciseId = (key: string) => uuidV5(`dev-seed:${key}`, EXERCISE_NAMESPACE);

/** A private exercise of the user's own, beside the library's system exercises. */
const deficitPushUp = (ownerId: string) =>
  ({
    id: seedExerciseId(`exercise:${ownerId}:deficit-push-up`),
    ownerId,
    name: "Deficit push-up",
    description: "A push-up with the hands raised, so the chest goes below them.",
    activity: "strength",
    equipment: { kind: "unknown" },
    performanceFields: ["repetitions", "reps-in-reserve"],
  }) as const;
