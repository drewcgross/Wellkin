import { grantAdministrator } from "@wellkin/core/server";
import { createTestContext } from "@wellkin/core/testing";
import { expect, test } from "vitest";
import { z } from "zod";
import { serverModules } from "./modules.ts";

// Measurement names are content entries of Biometrics only when Wellkin supplies them: a user's own
// custom measurement names are their text, never the Content Studio's.
const ctx = await createTestContext({ modules: serverModules });

const CUSTOM_NAME = "Glasses of water";
const CUSTOM_DESCRIPTION = "Water I drink in a day";

const measurements = z.object({
  items: z.array(
    z.object({
      origin: z.string(),
      nameKey: z.string().optional(),
      descriptionKey: z.string().optional(),
    }),
  ),
});
const draft = z.object({ id: z.string() });
const entries = z.object({ items: z.array(z.object({ key: z.string(), wording: z.string() })) });

async function invokeOk<T>(
  schema: z.ZodType<T>,
  capabilityId: string,
  input: unknown,
  as: Parameters<typeof ctx.dispatcher.invoke>[2],
): Promise<T> {
  const result = await ctx.dispatcher.invoke(capabilityId, input, as);
  if (!result.ok) throw new Error(`${capabilityId} failed: ${result.error.code}`);
  return schema.parse(result.value);
}

test("Biometrics entries hold every standard measurement's name and description, never a custom measurement's", async () => {
  const administrator = await ctx.createUser();
  await grantAdministrator(ctx.db, ctx, {
    userId: administrator.id,
    grantedBy: { kind: "system", id: "operator" },
  });
  const asUser = ctx.as.user(administrator.id);
  await invokeOk(
    z.unknown(),
    "modules.biometrics.createMeasurement",
    { id: ctx.ids.next(), name: CUSTOM_NAME, description: CUSTOM_DESCRIPTION, dimension: "count" },
    asUser,
  );
  const { items: listedMeasurements } = await invokeOk(
    measurements,
    "modules.biometrics.listMeasurements",
    {},
    asUser,
  );
  const asAdministrator = {
    principal: { kind: "user", id: administrator.id },
    subject: { kind: "global" },
  } as const;
  const created = await invokeOk(
    draft,
    "system.content.createDraft",
    { id: ctx.ids.next(), owner: "modules.biometrics" },
    asAdministrator,
  );

  const { items } = await invokeOk(
    entries,
    "system.content.listEntries",
    { version: created.id },
    asAdministrator,
  );

  const keys = new Set(items.map(({ key }) => key));
  const standardKeys = listedMeasurements
    .filter(({ origin }) => origin === "standard")
    .flatMap(({ nameKey, descriptionKey }) => [nameKey, descriptionKey]);
  expect(standardKeys.length).toBeGreaterThan(0);
  expect(standardKeys.filter((key) => key === undefined || !keys.has(key))).toEqual([]);
  expect(listedMeasurements.some(({ origin }) => origin === "custom")).toBe(true);
  const wordings = items.map(({ wording }) => wording);
  expect(wordings).not.toContain(CUSTOM_NAME);
  expect(wordings).not.toContain(CUSTOM_DESCRIPTION);
});
