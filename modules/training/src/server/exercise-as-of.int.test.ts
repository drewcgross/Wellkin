import type { Clock } from "@wellkin/core/server";
import { createTestContext } from "@wellkin/core/testing";
import { eq } from "drizzle-orm";
import { describe, expect, test } from "vitest";
import { trainingServer } from "../../server.ts";
import {
  deleteSeedExercise,
  type SeedExercise,
  writeSeedExercises,
  writeSeedVocabulary,
} from "../seed/write-exercises.ts";
import { equipment } from "./schema.ts";

// The clock is moved on between writes, so history stamps each change with its own time.
let now = new Date("2026-01-01T08:00:00Z");
const clock: Clock = { now: () => new Date(now) };
const ctx = await createTestContext({ modules: [trainingServer], clock });
const me = await ctx.createUser();
const someoneElse = await ctx.createUser();

const invoke = (id: string, input: object, userId = me.id) =>
  ctx.dispatcher.invoke(id, input, ctx.as.user(userId));
const asOf = (id: string, instant: string, userId?: string) =>
  invoke("modules.training.getExerciseAsOf", { id, at: instant }, userId);

/** Runs `write` with the clock at `instant`. */
async function at(instant: string, write: () => Promise<unknown>) {
  now = new Date(instant);
  await write();
}

// Mine: created on 1 Feb, renamed on the 2nd, its fields changed on the 3rd, retired on the 4th,
// restored on the 5th.
const mine = ctx.ids.next();
await at("2026-02-01T08:00:00Z", () =>
  invoke("modules.training.createExercise", {
    id: mine,
    name: "Wall sit",
    performanceFields: ["hold"],
  }),
);
await at("2026-02-02T08:00:00Z", () =>
  invoke("modules.training.editExercise", {
    id: mine,
    expectedVersion: 1,
    name: "Wall squat hold",
    performanceFields: ["hold"],
  }),
);
await at("2026-02-03T08:00:00Z", () =>
  invoke("modules.training.editExercise", {
    id: mine,
    expectedVersion: 2,
    name: "Wall squat hold",
    performanceFields: ["load", "hold"],
  }),
);
await at("2026-02-04T08:00:00Z", () =>
  invoke("modules.training.retireExercise", { id: mine, expectedVersion: 3 }),
);
await at("2026-02-05T08:00:00Z", () =>
  invoke("modules.training.restoreExercise", { id: mine, expectedVersion: 4 }),
);

// System ones: written on 1 Apr; their equipment renamed on the 2nd; one deleted outside the
// application on the 3rd.
const BAR = ctx.ids.next();
const pullUp = {
  id: ctx.ids.next(),
  ownerId: null,
  name: "Pull-up",
  activity: "strength",
  equipment: { kind: "needs", needs: [[BAR]] },
  performanceFields: ["repetitions"],
} satisfies SeedExercise;
const removed = { ...pullUp, id: ctx.ids.next(), name: "Kipping pull-up" };
await at("2026-04-01T08:00:00Z", () =>
  ctx.seed(async (tx) => {
    await writeSeedVocabulary(tx, "equipment", [{ id: BAR, name: "Bar" }], now);
    await writeSeedExercises(tx, [pullUp, removed], now);
  }),
);
await at("2026-04-02T08:00:00Z", () =>
  ctx.seed(async (tx) => {
    await tx.update(equipment).set({ name: "Pull-up bar" }).where(eq(equipment.id, BAR));
  }),
);
await at("2026-04-03T08:00:00Z", () => ctx.seed((tx) => deleteSeedExercise(tx, removed.id, now)));

const notFound = { ok: false, error: { code: "not_found" } };

describe("an exercise as of a time", () => {
  test("is the definition it had then, across edits, a field-set change, retiring and restoring", async () => {
    expect(await asOf(mine, "2026-02-01T08:00:00Z")).toMatchObject({
      ok: true,
      value: { name: "Wall sit", performanceFields: ["hold"], retiredAt: null, version: 1 },
    });
    expect(await asOf(mine, "2026-02-02T12:00:00Z")).toMatchObject({
      value: { name: "Wall squat hold", performanceFields: ["hold"], version: 2 },
    });
    expect(await asOf(mine, "2026-02-03T08:00:00Z")).toMatchObject({
      value: { performanceFields: ["load", "hold"], version: 3 },
    });
    expect(await asOf(mine, "2026-03-01T00:00:00Z")).toMatchObject({
      value: { name: "Wall squat hold", retiredAt: null, version: 5 },
    });
  });

  test("retired then, it comes back marked retired", async () => {
    expect(await asOf(mine, "2026-02-04T12:00:00Z")).toMatchObject({
      ok: true,
      value: { name: "Wall squat hold", retiredAt: "2026-02-04T08:00:00.000Z", version: 4 },
    });
  });

  test("is not found before it was created", async () => {
    expect(await asOf(mine, "2026-02-01T07:59:59.999Z")).toMatchObject(notFound);
  });

  test("of a private exercise is its owner's only", async () => {
    expect(await asOf(mine, "2026-03-01T00:00:00Z", someoneElse.id)).toMatchObject(notFound);
  });

  test("of a system exercise is open to every user, naming equipment by its current name", async () => {
    for (const user of [me, someoneElse]) {
      expect(await asOf(pullUp.id, "2026-04-01T12:00:00Z", user.id)).toMatchObject({
        ok: true,
        value: {
          name: "Pull-up",
          origin: "system",
          equipmentRequirement: { kind: "needs", needs: [[{ id: BAR, name: "Pull-up bar" }]] },
        },
      });
    }
  });

  test("deleted outside the application, it reads as removed now and at every time", async () => {
    expect(await invoke("modules.training.getExercise", { id: removed.id })).toMatchObject(
      notFound,
    );
    for (const instant of ["2026-04-01T12:00:00Z", "2026-04-03T12:00:00Z"]) {
      expect(await asOf(removed.id, instant)).toMatchObject(notFound);
    }
  });
});
