import { eq } from "drizzle-orm";
import type { Queryable } from "../db/database.ts";
import { user } from "../db/schema.ts";
import type { IdGenerator } from "../ids/ids.ts";
import type { Clock } from "../time/clock.ts";
import type { User } from "./user.ts";

export type NewUser = Pick<User, "displayName" | "unitSystem" | "timeZone">;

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
