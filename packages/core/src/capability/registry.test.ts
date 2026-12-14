import { describe, expect, test } from "vitest";
import { z } from "zod";
import { defineCapability } from "./capability.ts";
import { createRegistry } from "./registry.ts";

const capability = (id: string) =>
  defineCapability({
    id,
    kind: "query",
    description: "A test capability.",
    input: z.object({}),
    output: z.object({}),
    handler: () => Promise.resolve({}),
  });

describe("capability registry", () => {
  test("finds a capability by id", () => {
    const prefs = capability("core.prefs.get");
    expect(createRegistry([prefs, capability("core.other")]).get("core.prefs.get")).toBe(prefs);
  });

  test("a duplicate id fails at startup", () => {
    expect(() =>
      createRegistry([capability("core.prefs.get"), capability("core.prefs.get")]),
    ).toThrow("Duplicate capability id: core.prefs.get");
  });

  test("a capability declared without a scope is user-scoped", () => {
    expect(capability("core.prefs.get").scope).toBe("user");
  });
});
