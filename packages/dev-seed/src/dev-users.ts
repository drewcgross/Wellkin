import type { DevUser } from "@wellkin/core/server";
import { type Database, findUsersByIds } from "@wellkin/core/seed";
import { personas, personaUserId } from "./personas.ts";

/** The seeded personas' users that exist, in persona order, for the dev user-switcher. */
export async function listDevUsers(db: Database): Promise<DevUser[]> {
  const users = new Map(
    (
      await findUsersByIds(
        db,
        personas.map((persona) => personaUserId(persona.key)),
      )
    ).map((user) => [user.id, user]),
  );
  return personas.flatMap(({ key, purpose, tags }) => {
    const user = users.get(personaUserId(key));
    return user
      ? [
          {
            id: user.id,
            displayName: user.displayName,
            persona: key,
            purpose,
            tags: [...tags],
            unitSystem: user.unitSystem,
          },
        ]
      : [];
  });
}
