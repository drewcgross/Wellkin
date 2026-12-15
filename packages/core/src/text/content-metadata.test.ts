import { describe, expect, test } from "vitest";
import { checkCatalogues, type DialogPart, Presentation, presentationOf } from "../../index.ts";

const part = (p: DialogPart) =>
  ({ presentation: "dialog", dialog: { group: "remove", part: p } }) as const;

describe("presentationOf", () => {
  test("an entry without a declared presentation type is page text", () => {
    const metadata = {
      entries: { "core.toast.saved": { presentation: Presentation.Notification } },
    };
    expect(presentationOf(metadata, "core.title")).toBe(Presentation.PageText);
    expect(presentationOf(undefined, "core.title")).toBe(Presentation.PageText);
    expect(presentationOf(metadata, "core.toast.saved")).toBe("notification");
  });
});

describe("checkCatalogues with content metadata", () => {
  test("reports metadata for a key the owner's catalogue does not have", () => {
    expect(
      checkCatalogues([
        {
          owner: "core",
          catalogue: { "core.toast.saved": "Saved" },
          metadata: { entries: { "core.toast.removed": { presentation: "notification" } } },
        },
      ]),
    ).toEqual([{ owner: "core", key: "core.toast.removed", problem: "unknown-key" }]);
  });

  const greeting = "Hello, {name}. {count, plural, one {# reading} other {# readings}} today.";

  test("an owner fails for each parameter without a description and a sample", () => {
    expect(
      checkCatalogues([
        {
          owner: "core",
          catalogue: { "core.greeting": greeting },
          metadata: {
            entries: { "core.greeting": { parameters: { name: { description: "Their name" } } } },
          },
        },
      ]),
    ).toEqual([
      { owner: "core", key: "core.greeting", problem: "undescribed-parameter", detail: "name" },
      { owner: "core", key: "core.greeting", problem: "undescribed-parameter", detail: "count" },
    ]);
  });

  test("an owner passes when every parameter has a description and a sample", () => {
    expect(
      checkCatalogues([
        {
          owner: "core",
          catalogue: { "core.greeting": greeting, "core.title": "Home" },
          metadata: {
            entries: {
              "core.greeting": {
                parameters: {
                  name: { description: "Their name", sample: "Ana" },
                  count: { description: "Readings recorded today", sample: 3 },
                },
              },
            },
          },
        },
      ]),
    ).toEqual([]);
  });

  test("an owner without metadata fails for each parameter its wording uses", () => {
    expect(checkCatalogues([{ owner: "core", catalogue: { "core.greeting": greeting } }])).toEqual([
      { owner: "core", key: "core.greeting", problem: "undescribed-parameter", detail: "name" },
      { owner: "core", key: "core.greeting", problem: "undescribed-parameter", detail: "count" },
    ]);
  });

  test("reports metadata for a parameter the default wording does not use", () => {
    expect(
      checkCatalogues([
        {
          owner: "core",
          catalogue: { "core.title": "Home" },
          metadata: {
            entries: {
              "core.title": { parameters: { name: { description: "A name", sample: "Ana" } } },
            },
          },
        },
      ]),
    ).toEqual([{ owner: "core", key: "core.title", problem: "unknown-parameter", detail: "name" }]);
  });

  test("reports a key built at runtime that has no description", () => {
    expect(
      checkCatalogues([
        {
          owner: "core",
          catalogue: { "core.range.1M": "1M", "core.range.1Y": "1Y" },
          metadata: {
            entries: {
              "core.range.1M": { runtime: { description: "A chart range button" } },
              "core.range.1Y": { runtime: { description: " " } },
            },
          },
        },
      ]),
    ).toEqual([{ owner: "core", key: "core.range.1Y", problem: "undescribed-runtime-key" }]);
  });

  const dialogCatalogue = {
    "core.remove.title": "Remove reading?",
    "core.remove.description": "It leaves your history.",
    "core.remove.lastDescription": "It was the last one.",
    "core.remove.confirm": "Remove",
  };

  test("a dialog group with a title, descriptions and an action is complete", () => {
    expect(
      checkCatalogues([
        {
          owner: "core",
          catalogue: dialogCatalogue,
          metadata: {
            entries: {
              "core.remove.title": part("title"),
              "core.remove.description": part("description"),
              "core.remove.lastDescription": part("description"),
              "core.remove.confirm": part("action"),
            },
          },
        },
      ]),
    ).toEqual([]);
  });

  test("reports each entry of a dialog group that lacks a title, a description or an action", () => {
    expect(
      checkCatalogues([
        {
          owner: "core",
          catalogue: dialogCatalogue,
          metadata: {
            entries: { "core.remove.title": part("title"), "core.remove.confirm": part("action") },
          },
        },
      ]),
    ).toEqual([
      {
        owner: "core",
        key: "core.remove.title",
        problem: "incomplete-dialog-group",
        detail: "remove",
      },
      {
        owner: "core",
        key: "core.remove.confirm",
        problem: "incomplete-dialog-group",
        detail: "remove",
      },
    ]);
  });
});
