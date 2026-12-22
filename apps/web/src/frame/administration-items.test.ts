import { contentWeb } from "@wellkin/content/web";
import { Availability, type WebModule } from "@wellkin/core/web";
import { describe, expect, test } from "vitest";
import { administrationItemsOf } from "./administration-items.ts";

const Page = () => null;
// A wellness module administering its own system data, after the system module's tools.
const sleep: WebModule = {
  id: "sleep",
  nav: { path: "/sleep", icon: Page, label: "modules.sleep.name" },
  routes: [],
  administration: [{ label: "modules.sleep.administration", path: "/sleep/administration" }],
  ReportsAvailability: ({ children }) => children,
  messages: { "modules.sleep.name": "Sleep", "modules.sleep.administration": "Sleep" },
};
const modules = [contentWeb, sleep];
const labels = (items: readonly { label: string }[]) => items.map(({ label }) => label);

describe("the Administration menu's items", () => {
  test("list every module's items in registry order", () => {
    expect(labels(administrationItemsOf(modules))).toEqual([
      "system.content.studio",
      "system.content.dock.action",
      "modules.sleep.administration",
    ]);
  });

  test("leave out a dark module's item", () => {
    expect(labels(administrationItemsOf(modules, { sleep: Availability.Dark }))).toEqual([
      "system.content.studio",
      "system.content.dock.action",
    ]);
  });

  test("keep a module's item while it is being checked", () => {
    expect(labels(administrationItemsOf(modules, { sleep: Availability.Checking }))).toContain(
      "modules.sleep.administration",
    );
  });
});
