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
  ["Full body one", "system", "full_body"],
  ["Full body three", "system", "full_body"],
  ["Full body two", "system", "full_body"],
  ["Upper body basics", "system", "upper_body"],
  ["Lower body basics", "system", "lower_body"],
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
  // Wellkin's include the starter routines every migrate imports.
  const others = await routinesOf(PersonaKey.New);
  expect(others).toEqual(expect.arrayContaining(WELLKIN));
  expect(others.filter(([, origin]) => origin !== "system")).toEqual([]);
});

test("every persona sees Wellkin's groups, each with its routines in order", async () => {
  const result = await ctx.dispatcher.invoke(
    "modules.training.listRoutineGroups",
    {},
    ctx.as.user(personaUserId(PersonaKey.New)),
  );
  if (!result.ok) throw new Error(result.error.message);
  const { items } = z
    .object({
      items: z.array(
        z.object({ name: z.string(), routines: z.array(z.object({ name: z.string() })) }),
      ),
    })
    .parse(result.value);

  expect(items.map(({ name, routines }) => [name, ...routines.map((each) => each.name)])).toEqual(
    expect.arrayContaining([
      ["Three-day full body", "Full body one", "Full body two", "Full body three"],
      ["Upper and lower split", "Upper body basics", "Lower body basics"],
    ]),
  );
});
