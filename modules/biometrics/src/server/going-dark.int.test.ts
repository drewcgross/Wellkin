import { createTestContext } from "@wellkin/core/testing";
import { expect, test } from "vitest";
import { biometricsServer } from "../../server.ts";

// Now is 2026-03-01T09:30:00Z.
const ctx = await createTestContext({ modules: [biometricsServer] });

test("unregistering Biometrics keeps its readings: re-registered, they are all still there", async () => {
  const user = await ctx.createUser();
  const id = ctx.ids.next();
  const logged = await ctx.dispatcher.invoke(
    "modules.biometrics.recordReadings",
    {
      id,
      takenAt: "2026-02-28T07:30:00Z",
      readings: [{ id: ctx.ids.next(), measurement: "weight", value: { value: 82.4, unit: "kg" } }],
    },
    ctx.as.user(user.id),
  );
  expect(logged.ok).toBe(true);

  const dark = ctx.registering([]);
  expect(
    await dark.dispatcher.invoke(
      "modules.biometrics.listReadings",
      { measurement: "weight" },
      ctx.as.user(user.id),
    ),
  ).toMatchObject({ ok: false, error: { code: "unavailable" } });

  const back = ctx.registering([biometricsServer]);
  expect(
    await back.dispatcher.invoke(
      "modules.biometrics.listReadings",
      { measurement: "weight" },
      ctx.as.user(user.id),
    ),
  ).toMatchObject({
    ok: true,
    value: { items: [{ recording: { id }, value: { value: 82.4, unit: "kg" } }], nextCursor: null },
  });
});
