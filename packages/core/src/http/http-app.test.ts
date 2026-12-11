import { describe, expect, test } from "vitest";
import { capabilityPath, statusFor } from "./http-app.ts";

describe("statusFor", () => {
  test.each([
    ["ok", { ok: true, value: {} }, 200],
    ["replayed", { ok: true, value: {}, meta: { outcome: "replayed" } }, 200],
    ["created", { ok: true, value: {}, meta: { outcome: "created" } }, 201],
    ["internal", { ok: false, error: { code: "internal", message: "x" } }, 500],
  ] as const)("%s → %i", (_, result, status) => {
    expect(statusFor(result)).toBe(status);
  });
});

describe("capabilityPath", () => {
  test("replaces every dot in the id with a slash under the prefix", () => {
    expect(capabilityPath("modules.biometrics.logReading")).toBe(
      "/api/capabilities/modules/biometrics/logReading",
    );
  });
});
