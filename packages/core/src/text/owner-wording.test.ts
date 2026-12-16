import { describe, expect, test } from "vitest";
import { replaceOwnerWording } from "./owner-wording.ts";

const LIVE = {
  "core.home.greeting": "Hello",
  "modules.biometrics.name": "Body",
  "modules.biometrics.record": "Log it",
  "modules.biometricsextra.name": "Extra",
  "modules.goals.name": "Aims",
};

describe("replaceOwnerWording", () => {
  test("replaces only the owner's customizations, keeping every other owner's", () => {
    expect(
      replaceOwnerWording(LIVE, "modules.biometrics", {
        "modules.biometrics.name": "Measurements",
      }),
    ).toEqual({
      "core.home.greeting": "Hello",
      "modules.biometrics.name": "Measurements",
      "modules.biometricsextra.name": "Extra",
      "modules.goals.name": "Aims",
    });
  });

  test("a version with no customizations shows the owner's default wording", () => {
    expect(replaceOwnerWording(LIVE, "core", {})).toEqual({
      "modules.biometrics.name": "Body",
      "modules.biometrics.record": "Log it",
      "modules.biometricsextra.name": "Extra",
      "modules.goals.name": "Aims",
    });
  });
});
