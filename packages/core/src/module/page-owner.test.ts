import { describe, expect, test } from "vitest";
import { ownerPagesPath, pageOwnerOf } from "./page-owner.ts";

const REGISTRY = [
  { id: "biometrics" },
  { id: "goals" },
  { id: "content", kind: "system" as const },
];

describe("pageOwnerOf", () => {
  test.each([
    ["/biometrics", "modules.biometrics"],
    ["/biometrics/measurements/weight", "modules.biometrics"],
    ["/goals/new", "modules.goals"],
    ["/system/content", "system.content"],
    ["/system/content/core/0190e7b0", "system.content"],
  ])("a module's page %s belongs to %s", (path, owner) => {
    expect(pageOwnerOf(path, REGISTRY)).toBe(owner);
  });

  test.each(["/", "/account/preferences"])("%s belongs to core", (path) => {
    expect(pageOwnerOf(path, REGISTRY)).toBe("core");
  });

  test("a path that only starts with a module's id belongs to core", () => {
    expect(pageOwnerOf("/goalsetting", REGISTRY)).toBe("core");
  });

  test("a module out of the registry owns no pages", () => {
    expect(pageOwnerOf("/goals", [{ id: "biometrics" }])).toBe("core");
  });
});

describe("ownerPagesPath", () => {
  test.each([
    ["core", "/"],
    ["modules.biometrics", "/biometrics"],
    ["system.content", "/system/content"],
  ])("%s's pages start at %s", (owner, path) => {
    expect(ownerPagesPath(owner)).toBe(path);
    expect(pageOwnerOf(path, REGISTRY)).toBe(owner);
  });
});
