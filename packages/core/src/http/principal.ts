import type { Principal } from "../capability/capability.ts";
import { PrincipalKind } from "../capability/capability.ts";
import type { Queryable } from "../db/database.ts";
import { findUserById } from "../user/user-store.ts";

/**
 * Establishes who is calling, from the request alone. `null` means unidentified: the
 * dispatcher answers `unauthenticated` before any capability runs. Swapped for real auth
 * later; nothing else changes.
 */
export type PrincipalResolver = (request: Request) => Promise<Principal | null>;

export const DEV_USER_HEADER = "x-wellkin-dev-user";

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/** Dev only: trusts `X-Wellkin-Dev-User` as the acting user's id, if that user exists. */
export function devPrincipalResolver(db: Queryable): PrincipalResolver {
  return async (request) => {
    const userId = request.headers.get(DEV_USER_HEADER);
    // Checked before querying, so a malformed id is unknown rather than a uuid cast error.
    if (userId === null || !UUID.test(userId)) return null;
    const user = await findUserById(db, userId);
    return user ? { kind: PrincipalKind.User, id: user.id } : null;
  };
}
