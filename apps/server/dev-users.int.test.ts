import { createTestContext } from "@wellkin/core/testing";
import { coreCapabilities, createApi, createRegistry } from "@wellkin/core/server";
import { describe, expect, test } from "vitest";
import { serverModules } from "./modules.ts";
import { listDevUsers, PersonaKey, personaUserId, seedPersonas } from "@wellkin/dev-seed";

// Seeding writes every module's persona data, so the database carries the server's modules.
const ctx = await createTestContext({ modules: serverModules });
const registry = createRegistry(coreCapabilities);

function api(devUsers?: () => ReturnType<typeof listDevUsers>) {
  return createApi({
    env: { WELLKIN_AUTH: "dev" },
    db: ctx.db,
    registry,
    dispatcher: ctx.dispatcher,
    ...(devUsers ? { devUsers } : {}),
  });
}

describe("GET /api/dev/users", () => {
  test("lists the seeded personas' users in persona order, with no dev user header", async () => {
    await seedPersonas(ctx.db, {
      anchor: ctx.clock.now(),
      personas: [PersonaKey.Edge, PersonaKey.ImperialFarTz],
    });

    const response = await api(() => listDevUsers(ctx.db)).request("/api/dev/users");

    expect(response.status).toBe(200);
    expect(await response.json()).toEqual([
      {
        id: personaUserId(PersonaKey.ImperialFarTz),
        displayName: "Ike Imperial",
        persona: "imperial-far-tz",
        purpose: "Imperial units in a timezone far from UTC.",
        tags: ["far timezone"],
        unitSystem: "imperial",
      },
      {
        id: personaUserId(PersonaKey.Edge),
        displayName: "Edie Edge",
        persona: "edge",
        purpose: "Values at the limits, exact day-boundary readings and long notes.",
        tags: ["limits", "day boundaries", "long notes"],
        unitSystem: "metric",
      },
    ]);
  });

  test("is not served when the composition root mounts no dev users", async () => {
    const response = await api().request("/api/dev/users");

    expect(response.status).toBe(404);
  });
});
