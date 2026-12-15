import { eq } from "drizzle-orm";
import { type Principal, PrincipalKind } from "../capability/capability.ts";
import type { Queryable } from "../db/database.ts";
import { administratorGrant } from "../db/schema.ts";
import type { Clock } from "../time/clock.ts";

/** A user's standing as an administrator (ADR 0008): when it was granted, and by whom. */
export interface AdministratorGrant {
  userId: string;
  grantedAt: Date;
  grantedBy: Principal;
}

/**
 * Makes `userId` an administrator, stamped with the clock's time and the granting principal.
 * Core internal for backend configuration and the dev seed: no capability grants it. A user
 * already granted keeps their first grant. Returns whether a grant was made.
 */
export async function grantAdministrator(
  db: Queryable,
  { clock }: { clock: Clock },
  { userId, grantedBy }: Pick<AdministratorGrant, "userId" | "grantedBy">,
): Promise<boolean> {
  const inserted = await db
    .insert(administratorGrant)
    .values({
      userId,
      grantedAt: clock.now(),
      grantedByKind: grantedBy.kind,
      grantedById: grantedBy.id,
    })
    .onConflictDoNothing({ target: administratorGrant.userId })
    .returning({ userId: administratorGrant.userId });
  return inserted.length > 0;
}

export async function findAdministratorGrant(
  db: Queryable,
  userId: string,
): Promise<AdministratorGrant | null> {
  const [row] = await db
    .select()
    .from(administratorGrant)
    .where(eq(administratorGrant.userId, userId));
  if (!row) return null;
  return {
    userId: row.userId,
    grantedAt: row.grantedAt,
    grantedBy: { kind: row.grantedByKind, id: row.grantedById },
  };
}

/** Whether `principal` is a user holding a grant; never true for any other kind of principal. */
export async function isAdministrator(db: Queryable, principal: Principal): Promise<boolean> {
  if (principal.kind !== PrincipalKind.User) return false;
  return (await findAdministratorGrant(db, principal.id)) !== null;
}
