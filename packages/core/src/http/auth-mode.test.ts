import { describe, expect, test } from "vitest";
import { authModeFrom } from "./auth-mode.ts";

describe("authModeFrom", () => {
  test("WELLKIN_AUTH=dev outside production selects dev auth", () => {
    expect(authModeFrom({ WELLKIN_AUTH: "dev", NODE_ENV: "development" })).toBe("dev");
    expect(authModeFrom({ WELLKIN_AUTH: "dev" })).toBe("dev");
  });

  test("dev auth combined with NODE_ENV=production refuses to start", () => {
    expect(() => authModeFrom({ WELLKIN_AUTH: "dev", NODE_ENV: "production" })).toThrow(
      "WELLKIN_AUTH=dev is refused when NODE_ENV=production",
    );
  });

  test.each([
    ["production with no auth configured", { NODE_ENV: "production" }],
    ["no auth configured", {}],
    ["an unknown auth mode", { WELLKIN_AUTH: "oidc" }],
  ])("%s refuses to start", (_, env) => {
    expect(() => authModeFrom(env)).toThrow("No real auth is available");
  });
});
