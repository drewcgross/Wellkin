import { describe, expect, test } from "vitest";
import { createTranslator, type TextFallback } from "../../index.ts";

const bundled = {
  "core.actions.dismiss": "Dismiss",
  "core.home.greeting": "Hello, {name}",
  "core.readings.count": "{count, plural, one {# reading} other {# readings}} since {since}",
} as const;

describe("createTranslator", () => {
  test("resolves a key from the bundled catalogue", () => {
    const t = createTranslator({ bundled });
    expect(t("core.actions.dismiss")).toBe("Dismiss");
  });

  test("interpolates string params", () => {
    const t = createTranslator({ bundled });
    expect(t("core.home.greeting", { name: "Ana" })).toBe("Hello, Ana");
  });

  test("selects plural categories in en-US while the caller passes formatted text", () => {
    const t = createTranslator({ bundled });
    expect(t("core.readings.count", { count: 1, since: "3 Mar" })).toBe("1 reading since 3 Mar");
    expect(t("core.readings.count", { count: 4, since: "3 Mar" })).toBe("4 readings since 3 Mar");
  });

  test("types keys and params from the catalogue", () => {
    const t = createTranslator({ bundled });
    // @ts-expect-error an unknown key is rejected
    expect(() => t("core.nope")).toThrow("Unknown UI text key: core.nope");
    // @ts-expect-error a message with params requires them
    expect(() => t("core.home.greeting")).toThrow('"name" was not provided');
    // @ts-expect-error a param of the wrong type is rejected
    t("core.home.greeting", { name: 1 });
    // @ts-expect-error a missing param is rejected
    expect(() => t("core.readings.count", { count: 1 })).toThrow('"since" was not provided');
  });
});

function recordingWarn() {
  const warnings: TextFallback[] = [];
  return { warnings, warn: (fallback: TextFallback) => warnings.push(fallback) };
}

describe("override sources", () => {
  test("the first override that has the key wins over later sources and bundled", () => {
    const { warnings, warn } = recordingWarn();
    const t = createTranslator({
      bundled,
      overrides: [
        { id: "custom", messages: { "core.actions.dismiss": "Close" } },
        { id: "other", messages: { "core.actions.dismiss": "Hide" } },
      ],
      warn,
    });
    expect(t("core.actions.dismiss")).toBe("Close");
    expect(warnings).toEqual([]);
  });

  test("a later override supplies a key the earlier one lacks", () => {
    const { warnings, warn } = recordingWarn();
    const t = createTranslator({
      bundled,
      overrides: [
        { id: "custom", messages: {} },
        { id: "other", messages: { "core.home.greeting": "Hi {name}" } },
      ],
      warn,
    });
    expect(t("core.home.greeting", { name: "Ana" })).toBe("Hi Ana");
    expect(warnings).toEqual([]);
  });

  test("falls back to bundled per key with a warning when no override has it", () => {
    const { warnings, warn } = recordingWarn();
    const t = createTranslator({
      bundled,
      overrides: [{ id: "custom", messages: { "core.actions.dismiss": "Close" } }],
      warn,
    });
    expect(t("core.home.greeting", { name: "Ana" })).toBe("Hello, Ana");
    expect(t("core.actions.dismiss")).toBe("Close");
    expect(warnings).toEqual([{ key: "core.home.greeting", reason: "missing" }]);
  });

  test("falls back to bundled with a warning when an override message is broken", () => {
    const { warnings, warn } = recordingWarn();
    const t = createTranslator({
      bundled,
      overrides: [
        { id: "custom", messages: { "core.home.greeting": "Hi {name" } },
        { id: "other", messages: { "core.home.greeting": "Hey {nickname}" } },
      ],
      warn,
    });
    expect(t("core.home.greeting", { name: "Ana" })).toBe("Hello, Ana");
    expect(warnings).toEqual([
      { key: "core.home.greeting", reason: "invalid", sourceId: "custom" },
      { key: "core.home.greeting", reason: "invalid", sourceId: "other" },
    ]);
  });
});
