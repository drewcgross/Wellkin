import { and, eq, inArray, sql } from "drizzle-orm";
import type { Queryable } from "../db/database.ts";
import { user } from "../db/schema.ts";
import type { IdGenerator } from "../ids/ids.ts";
import type { Clock } from "../time/clock.ts";
import type { User } from "./user.ts";

/** A new user; preferences not given take their defaults. */
export type NewUser = Pick<User, "displayName" | "unitSystem" | "timeZone"> &
  Partial<Pick<User, DateTimePrefKey>>;

type DateTimePrefKey = "dateFormat" | "timeFormat" | "firstDayOfWeek";

/** Core internal: v1 has no user-create capability; the seed creates users (issue #21). */
export async function insertUser(
  db: Queryable,
  deps: { clock: Clock; ids: IdGenerator },
  input: NewUser,
): Promise<string> {
  const id = deps.ids.next();
  const now = deps.clock.now();
  await db.insert(user).values({ ...input, id, createdAt: now, updatedAt: now });
  return id;
}

export async function findUserById(db: Queryable, id: string): Promise<User | null> {
  const [row] = await db.select().from(user).where(eq(user.id, id));
  return row ?? null;
}

/**
 * Sets the user's prefs only if `expectedVersion` is current, bumping the version. Null when
 * the user is missing or the version is stale; the caller tells the two apart.
 */
export async function updateUserPrefs(
  db: Queryable,
  clock: Clock,
  id: string,
  expectedVersion: number,
  prefs: Pick<User, "unitSystem" | "timeZone" | DateTimePrefKey>,
): Promise<User | null> {
  const [row] = await db
    .update(user)
    .set({ ...prefs, version: sql`${user.version} + 1`, updatedAt: clock.now() })
    .where(and(eq(user.id, id), eq(user.version, expectedVersion)))
    .returning();
  return row ?? null;
}

/**
 * Core internal for the dev seed: stores a user under a caller-chosen id, or does nothing if
 * that id exists. Returns whether the user was created.
 */
export async function insertUserIfAbsent(
  db: Queryable,
  clock: Clock,
  input: NewUser & { id: string },
): Promise<boolean> {
  const now = clock.now();
  const inserted = await db
    .insert(user)
    .values({ ...input, createdAt: now, updatedAt: now })
    .onConflictDoNothing({ target: user.id })
    .returning({ id: user.id });
  return inserted.length > 0;
}

/** The users among `ids` that exist, in no particular order. */
export async function findUsersByIds(db: Queryable, ids: readonly string[]): Promise<User[]> {
  if (ids.length === 0) return [];
  return db
    .select()
    .from(user)
    .where(inArray(user.id, [...ids]));
}
