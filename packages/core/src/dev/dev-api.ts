import { z } from "zod";
import { UnitSystem } from "../user/user.ts";

// The dev-only HTTP surface (issue #21, "Gating"): served only under `WELLKIN_AUTH=dev`, outside
// the registry, OpenAPI and the generated client. Shared by the server and dev-tools, so it
// imports nothing server-side.

export const DEV_API_PREFIX = "/api/dev";
export const DEV_USERS_PATH = `${DEV_API_PREFIX}/users`;

/** One switchable user, as the dev user-switcher lists it. */
export const devUserSchema = z.object({
  id: z.uuid(),
  /** The persona's full name, so the switcher names whom it switches to. */
  name: z.string(),
  /** The persona key the user was seeded from. */
  persona: z.string(),
  purpose: z.string(),
  tags: z.array(z.string()),
  unitSystem: z.enum([UnitSystem.Metric, UnitSystem.Imperial]),
});
export type DevUser = z.infer<typeof devUserSchema>;

export const devUsersSchema = z.array(devUserSchema);
