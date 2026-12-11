import { describe, expect, test } from "vitest";
import { checkCatalogues } from "../../index.ts";

describe("checkCatalogues", () => {
  test("accepts well-formed catalogues from several owners", () => {
    expect(
      checkCatalogues([
        { owner: "core", catalogue: { "core.actions.dismiss": "Dismiss" } },
        {
          owner: "modules.biometrics",
          catalogue: {
            "modules.biometrics.count": "{count, plural, one {# reading} other {# readings}}",
          },
        },
        { owner: "system.settings", catalogue: { "system.settings.title": "Settings for {name}" } },
      ]),
    ).toEqual([]);
  });

  test("reports a message that is not valid ICU", () => {
    expect(
      checkCatalogues([{ owner: "core", catalogue: { "core.home.greeting": "Hello, {name" } }]),
    ).toEqual([{ owner: "core", key: "core.home.greeting", problem: "invalid-icu" }]);
  });

  test("reports keys outside their owner's namespace", () => {
    expect(
      checkCatalogues([
        {
          owner: "modules.biometrics",
          catalogue: {
            "core.actions.dismiss": "Dismiss",
            "modules.biometricsx.title": "Biometrics",
            "modules.biometrics": "Biometrics",
          },
        },
      ]),
    ).toEqual([
      { owner: "modules.biometrics", key: "core.actions.dismiss", problem: "wrong-owner" },
      { owner: "modules.biometrics", key: "modules.biometricsx.title", problem: "wrong-owner" },
      { owner: "modules.biometrics", key: "modules.biometrics", problem: "wrong-owner" },
    ]);
  });

  test("reports an owner that is not core, a module or a system", () => {
    expect(
      checkCatalogues([{ owner: "plugins.x", catalogue: { "plugins.x.title": "X" } }]),
    ).toEqual([{ owner: "plugins.x", key: "plugins.x.title", problem: "invalid-owner" }]);
  });

  test("reports a key declared more than once", () => {
    expect(
      checkCatalogues([
        { owner: "core", catalogue: { "core.actions.dismiss": "Dismiss" } },
        { owner: "core", catalogue: { "core.actions.dismiss": "Close" } },
      ]),
    ).toEqual([{ owner: "core", key: "core.actions.dismiss", problem: "duplicate-key" }]);
  });

  test("reports messages that format numbers, dates or times themselves", () => {
    expect(
      checkCatalogues([
        {
          owner: "core",
          catalogue: {
            "core.a": "{weight, number} kg",
            "core.b": "Taken {takenAt, date, short}",
            "core.c": "{n, plural, one {at {at, time}} other {never}}",
            "core.d": "<b>{v, number, ::percent}</b>",
          },
        },
      ]),
    ).toEqual([
      { owner: "core", key: "core.a", problem: "formats-value" },
      { owner: "core", key: "core.b", problem: "formats-value" },
      { owner: "core", key: "core.c", problem: "formats-value" },
      { owner: "core", key: "core.d", problem: "formats-value" },
    ]);
  });
});
