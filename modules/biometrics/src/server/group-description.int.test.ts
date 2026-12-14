import { createTestContext } from "@wellkin/core/testing";
import { describe, expect, test } from "vitest";
import { z } from "zod";
import { biometricsServer } from "../../server.ts";
import { GROUP_DESCRIPTION_MAX_LENGTH } from "../group-description.ts";

const ctx = await createTestContext({ modules: [biometricsServer] });

const described = z.object({
  id: z.string(),
  description: z.string().nullable(),
  version: z.number(),
});

async function invoke(userId: string, capability: string, input: object) {
  const result = await ctx.dispatcher.invoke(capability, input, ctx.as.user(userId));
  if (!result.ok) throw new Error(`${capability} failed: ${result.error.code}`);
  return result.value;
}

const listOf = async (userId: string, capability: string) =>
  z.object({ items: z.array(described.passthrough()) }).parse(await invoke(userId, capability, {}))
    .items;

describe("a tracking group's description", () => {
  test("is stored trimmed and listed with the group", async () => {
    const user = await ctx.createUser();

    const created = await invoke(user.id, "modules.biometrics.createTrackingGroup", {
      id: ctx.ids.next(),
      name: "Body",
      description: "  How my shape changes  ",
      members: ["weight"],
    });

    expect(created).toMatchObject({ description: "How my shape changes" });
    expect(await listOf(user.id, "modules.biometrics.listTrackingGroups")).toMatchObject([
      { description: "How my shape changes" },
    ]);
  });

  test("may be up to its maximum length once trimmed; longer is refused", async () => {
    const user = await ctx.createUser();
    const create = (description: string) =>
      ctx.dispatcher.invoke(
        "modules.biometrics.createTrackingGroup",
        { id: ctx.ids.next(), name: "Body", description, members: [] },
        ctx.as.user(user.id),
      );

    expect(await create(` ${"a".repeat(GROUP_DESCRIPTION_MAX_LENGTH)} `)).toMatchObject({
      ok: true,
    });
    expect(await create("a".repeat(GROUP_DESCRIPTION_MAX_LENGTH + 1))).toMatchObject({
      ok: false,
      error: { code: "invalid_input" },
    });
  });

  test("left out or empty, the group has none; an edit to empty removes it", async () => {
    const user = await ctx.createUser();
    const none = await invoke(user.id, "modules.biometrics.createTrackingGroup", {
      id: ctx.ids.next(),
      name: "Heart",
      members: [],
    });
    const blank = await invoke(user.id, "modules.biometrics.createTrackingGroup", {
      id: ctx.ids.next(),
      name: "Body",
      description: "   ",
      members: [],
    });
    const { id } = described.parse(
      await invoke(user.id, "modules.biometrics.createTrackingGroup", {
        id: ctx.ids.next(),
        name: "Sleep",
        description: "Nights",
        members: [],
      }),
    );

    const cleared = await invoke(user.id, "modules.biometrics.editTrackingGroup", {
      id,
      description: "",
      expectedVersion: 1,
    });

    expect(none).toMatchObject({ description: null });
    expect(blank).toMatchObject({ description: null });
    expect(cleared).toMatchObject({ name: "Sleep", description: null, version: 2 });
  });
});

describe("a check-in's description", () => {
  test("a provided check-in has its default description, as UI text, until the user describes it", async () => {
    const user = await ctx.createUser();

    expect(await listOf(user.id, "modules.biometrics.listCheckIns")).toMatchObject([
      { description: null, descriptionKey: "modules.biometrics.checkIn.daily.description" },
      { description: null, descriptionKey: "modules.biometrics.checkIn.weekly.description" },
      { description: null, descriptionKey: "modules.biometrics.checkIn.recovery.description" },
    ]);
  });

  test("renaming a provided check-in keeps its default description", async () => {
    const user = await ctx.createUser();
    const [daily] = await listOf(user.id, "modules.biometrics.listCheckIns");
    if (!daily) throw new Error("No daily check-in");

    const renamed = await invoke(user.id, "modules.biometrics.editCheckIn", {
      id: daily.id,
      name: "Mornings",
      expectedVersion: daily.version,
    });

    expect(renamed).toMatchObject({
      description: null,
      descriptionKey: "modules.biometrics.checkIn.daily.description",
    });
  });

  test("the user's own description replaces the default; clearing it leaves none, not the default", async () => {
    const user = await ctx.createUser();
    const [daily] = await listOf(user.id, "modules.biometrics.listCheckIns");
    if (!daily) throw new Error("No daily check-in");

    const own = await invoke(user.id, "modules.biometrics.editCheckIn", {
      id: daily.id,
      description: " Before breakfast ",
      expectedVersion: daily.version,
    });
    const cleared = await invoke(user.id, "modules.biometrics.editCheckIn", {
      id: daily.id,
      description: "",
      expectedVersion: daily.version + 1,
    });

    expect(own).toMatchObject({ description: "Before breakfast", descriptionKey: null });
    expect(cleared).toMatchObject({ description: null, descriptionKey: null });
    expect(await listOf(user.id, "modules.biometrics.listCheckIns")).toContainEqual(
      expect.objectContaining({ id: daily.id, description: null, descriptionKey: null }),
    );
  });

  test("a check-in the user creates has the description given, or none", async () => {
    const user = await ctx.createUser();
    const create = (input: object) =>
      invoke(user.id, "modules.biometrics.createCheckIn", {
        id: ctx.ids.next(),
        name: "Evenings",
        members: [],
        ...input,
      });

    expect(await create({ description: "After dinner" })).toMatchObject({
      description: "After dinner",
      descriptionKey: null,
    });
    expect(await create({})).toMatchObject({ description: null, descriptionKey: null });
    expect(
      await ctx.dispatcher.invoke(
        "modules.biometrics.createCheckIn",
        {
          id: ctx.ids.next(),
          name: "Long",
          members: [],
          description: "a".repeat(GROUP_DESCRIPTION_MAX_LENGTH + 1),
        },
        ctx.as.user(user.id),
      ),
    ).toMatchObject({ ok: false, error: { code: "invalid_input" } });
  });

  test("a retried create with a different description conflicts", async () => {
    const user = await ctx.createUser();
    const id = ctx.ids.next();
    const create = (description: string) =>
      ctx.dispatcher.invoke(
        "modules.biometrics.createCheckIn",
        { id, name: "Evenings", description, members: [] },
        ctx.as.user(user.id),
      );
    await create("After dinner");

    expect(await create("After dinner")).toMatchObject({ ok: true, meta: { outcome: "replayed" } });
    expect(await create("Before bed")).toMatchObject({ ok: false, error: { code: "conflict" } });
  });

  test("a retried create replays whether no description is left out or sent empty", async () => {
    const user = await ctx.createUser();
    const id = ctx.ids.next();
    const create = (input: object) =>
      ctx.dispatcher.invoke(
        "modules.biometrics.createCheckIn",
        { id, name: "Evenings", members: [], ...input },
        ctx.as.user(user.id),
      );
    await create({});

    expect(await create({ description: "" })).toMatchObject({
      ok: true,
      value: { description: null },
      meta: { outcome: "replayed" },
    });
    expect(await create({})).toMatchObject({ ok: true, meta: { outcome: "replayed" } });
  });
});
