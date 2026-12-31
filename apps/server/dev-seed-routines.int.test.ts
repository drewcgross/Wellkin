import { createTestContext } from "@wellkin/core/testing";
import { PersonaKey, personaUserId, seedPersonas } from "@wellkin/dev-seed";
import { expect, test } from "vitest";
import { z } from "zod";
import { serverModules } from "./modules.ts";

const ANCHOR = new Date("2026-03-01T09:30:00Z");
const ctx = await createTestContext({ now: ANCHOR, modules: serverModules });
await seedPersonas(ctx.db, { anchor: ANCHOR, ids: ctx.ids });

const listed = z.object({
  items: z.array(z.object({ name: z.string(), origin: z.string(), group: z.string() })),
});
async function routinesOf(key: PersonaKey) {
  const result = await ctx.dispatcher.invoke(
    "modules.training.listRoutines",
    {},
    ctx.as.user(personaUserId(key)),
  );
  if (!result.ok) throw new Error(result.error.message);
  return listed.parse(result.value).items.map(({ name, origin, group }) => [name, origin, group]);
}

const WELLKIN = [
  ["Bodyweight circuit", "system", "full_body"],
  ["Hip and shoulder mobility", "system", "mobility"],
];

test("a persona has routines of every kind, one of them not ready; the rest have Wellkin's", async () => {
  expect(await routinesOf(PersonaKey.LongHistory)).toEqual(
    expect.arrayContaining([
      ...WELLKIN,
      ["Upper body superset", "private", "upper_body"],
      ["Lower body strength", "private", "lower_body"],
      ["Run/walk intervals", "private", "cardio"],
      ["Saturday long hike", "private", "cardio"],
      ["MMA rounds", "private", "mixed"],
      ["Tuesday routine", "private", "not_ready"],
    ]),
  );
  expect(await routinesOf(PersonaKey.New)).toEqual(WELLKIN);
});
