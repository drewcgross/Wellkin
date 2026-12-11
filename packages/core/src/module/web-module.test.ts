import { describe, expect, test } from "vitest";
import { assertWebModules, type WebModule, webModuleProblems } from "./web-module.ts";

const Icon = () => null;
const Page = () => null;

function webModule(overrides: Partial<WebModule> = {}): WebModule {
  return {
    id: "sleep",
    nav: { path: "/sleep", icon: Icon, label: "modules.sleep.name" },
    routes: [{ path: "/sleep/:night?", lazy: async () => ({ Component: Page }) }],
    messages: { "modules.sleep.name": "Sleep" },
    ...overrides,
  };
}

describe("webModuleProblems", () => {
  test("a manifest following the contract has none", () => {
    expect(webModuleProblems(webModule())).toEqual([]);
  });

  test("reports routes and nav outside the module's URL prefix and text it does not own", () => {
    expect(
      webModuleProblems(
        webModule({
          nav: { path: "/sleeping", icon: Icon, label: "modules.sleep.title" },
          routes: [{ path: "/goals", lazy: async () => ({ Component: Page }) }],
        }),
      ),
    ).toEqual([
      "nav path /sleeping is not under /sleep",
      "route /goals is not under /sleep",
      "nav label modules.sleep.title is not a key of its messages",
    ]);
  });

  test("reports an id that is not kebab-case", () => {
    expect(webModuleProblems(webModule({ id: "Sleep" }))).toContain("id Sleep is not kebab-case");
  });
});

describe("assertWebModules", () => {
  test("refuses a module registered twice or breaking the contract", () => {
    expect(() => assertWebModules([webModule(), webModule()])).toThrow(
      "Duplicate web module id: sleep",
    );
    expect(() =>
      assertWebModules([
        webModule({ routes: [{ path: "/x", lazy: async () => ({ Component: Page }) }] }),
      ]),
    ).toThrow("Module sleep breaks the module contract: route /x is not under /sleep");
  });
});
