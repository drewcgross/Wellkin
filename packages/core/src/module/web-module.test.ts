import type { ReactNode } from "react";
import { describe, expect, test } from "vitest";
import { assertWebModules, type WebModule, webModuleProblems } from "./web-module.ts";

const Icon = () => null;
const Page = () => null;
const lazy = async () => ({ Component: Page });
const ReportsAvailability = ({ children }: { children: ReactNode }) => children;

function webModule(overrides: Partial<WebModule> = {}): WebModule {
  return {
    id: "sleep",
    nav: { path: "/sleep", icon: Icon, label: "modules.sleep.name" },
    routes: [{ path: "/sleep/:night?", lazy: async () => ({ Component: Page }) }],
    cards: [{ id: "last-night", title: "modules.sleep.name", component: Page }],
    messages: { "modules.sleep.name": "Sleep" },
    ...overrides,
  };
}

function systemWebModule(overrides: Partial<WebModule> = {}): WebModule {
  return {
    kind: "system",
    id: "content",
    routes: [{ path: "/system/content", lazy }],
    administration: [{ label: "system.content.studio", path: "/system/content" }],
    messages: { "system.content.studio": "Content Studio" },
    ...overrides,
  };
}

/** A second system module, beside `systemWebModule`'s. */
function accountWebModule(overrides: Partial<WebModule> = {}): WebModule {
  return systemWebModule({
    id: "account",
    routes: [],
    administration: [],
    messages: { "system.account.details": "Details" },
    ...overrides,
  });
}

describe("webModuleProblems", () => {
  test("a manifest following the contract has none", () => {
    expect(webModuleProblems(webModule())).toEqual([]);
  });

  test("reports metadata that disagrees with its messages", () => {
    expect(
      webModuleProblems(
        webModule({
          messageMetadata: { entries: { "modules.sleep.title": { presentation: "notification" } } },
        }),
      ),
    ).toEqual(["message modules.sleep.title: unknown-key"]);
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

  test("checks the routes nested under a layout route too", () => {
    expect(
      webModuleProblems(
        webModule({
          routes: [
            {
              path: "/sleep",
              lazy,
              children: [
                { path: "/sleep", lazy },
                { path: "/sleep/nights", lazy, children: [{ path: "/goals", lazy }] },
              ],
            },
          ],
        }),
      ),
    ).toEqual(["route /goals is not under /sleep"]);
  });

  test("reports dashboard cards with a repeated or malformed id, or a title it does not own", () => {
    expect(
      webModuleProblems(
        webModule({
          cards: [
            { id: "last-night", title: "modules.sleep.name", component: Page },
            { id: "last-night", title: "modules.sleep.name", component: Page },
            { id: "Trend", title: "modules.sleep.trend", component: Page },
          ],
        }),
      ),
    ).toEqual([
      "card id last-night is repeated",
      "card id Trend is not kebab-case",
      "card Trend: title modules.sleep.trend is not a key of its messages",
    ]);
  });

  test("reports a card's View all link outside the module or with a label it does not own", () => {
    expect(
      webModuleProblems(
        webModule({
          cards: [
            {
              id: "nights",
              title: "modules.sleep.name",
              viewAll: { path: "/sleep/nights", label: "modules.sleep.name" },
              component: Page,
            },
            {
              id: "trend",
              title: "modules.sleep.name",
              viewAll: { path: "/goals", label: "modules.sleep.viewAll" },
              component: Page,
            },
          ],
        }),
      ),
    ).toEqual([
      "card trend: View all /goals is not under /sleep",
      "card trend: View all label modules.sleep.viewAll is not a key of its messages",
    ]);
  });

  test("reports an id that is not kebab-case", () => {
    expect(webModuleProblems(webModule({ id: "Sleep" }))).toContain("id Sleep is not kebab-case");
  });
});

describe("webModuleProblems for a system module", () => {
  test("a system module keeps its routes under /system/<id> and its text under system.<id>", () => {
    expect(webModuleProblems(systemWebModule())).toEqual([]);
  });

  test("reports a rail entry or dashboard cards", () => {
    expect(
      webModuleProblems(
        systemWebModule({
          nav: { path: "/system/content", icon: Icon, label: "system.content.studio" },
          cards: [{ id: "drafts", title: "system.content.studio", component: Page }],
        }),
      ),
    ).toEqual(["a system module has no rail entry", "a system module has no dashboard cards"]);
  });

  test("reports routes and administration items outside its URL prefix or text it does not own", () => {
    expect(
      webModuleProblems(
        systemWebModule({
          routes: [{ path: "/content", lazy }],
          administration: [{ label: "system.content.versions", path: "/goals" }],
        }),
      ),
    ).toEqual([
      "route /content is not under /system/content",
      "administration item /goals is not under /system/content",
      "administration item label system.content.versions is not a key of its messages",
    ]);
  });

  test("an administration item that runs an action needs the module's frame to carry it out", () => {
    const frame = { Provider: ({ children }: { children: ReactNode }) => children };
    const editPage = { label: "system.content.studio", action: "edit-page" };
    expect(webModuleProblems(systemWebModule({ administration: [editPage], frame }))).toEqual([]);
    expect(webModuleProblems(systemWebModule({ administration: [editPage] }))).toEqual([
      "administration item edit-page runs an action, but the module adds nothing to the frame",
    ]);
  });

  test("a wellness module needs a rail entry", () => {
    const { nav: _nav, ...withoutNav } = webModule();
    expect(webModuleProblems(withoutNav)).toEqual(["a wellness module has a rail entry"]);
  });

  test("a wellness module may add one administration item opening one of its own pages", () => {
    const administration = [{ label: "modules.sleep.name", path: "/sleep/administration" }];
    expect(webModuleProblems(webModule({ administration, ReportsAvailability }))).toEqual([]);
  });

  test("reports a wellness module's action item, second item or item under another prefix", () => {
    expect(
      webModuleProblems(
        webModule({
          administration: [
            { label: "modules.sleep.name", action: "edit-page" },
            { label: "modules.sleep.name", path: "/goals" },
          ],
          ReportsAvailability,
        }),
      ),
    ).toEqual([
      "a wellness module contributes at most one administration item",
      "a wellness module's administration item opens a page, never runs an action",
      "administration item edit-page runs an action, but the module adds nothing to the frame",
      "administration item /goals is not under /sleep",
    ]);
  });

  test("a wellness module's administration item needs the module to say when it is dark", () => {
    const administration = [{ label: "modules.sleep.name", path: "/sleep/administration" }];
    expect(webModuleProblems(webModule({ administration }))).toEqual([
      "a wellness module with an administration item reports its availability",
    ]);
  });

  test("only a system module adds to the frame around every page", () => {
    const frame = { Provider: ({ children }: { children: ReactNode }) => children };
    expect(webModuleProblems(systemWebModule({ frame }))).toEqual([]);
    expect(webModuleProblems(webModule({ frame }))).toEqual([
      "a wellness module adds nothing to the frame",
    ]);
  });
});

describe("webModuleProblems for My account", () => {
  const details = { label: "system.content.details", path: "/account/personal", route: lazy };
  const messages = {
    "system.content.studio": "Content Studio",
    "system.content.details": "Details",
  };

  test("a module adds My account tabs and user menu items that open them or its own pages", () => {
    expect(
      webModuleProblems(
        systemWebModule({
          messages,
          accountTabs: [details],
          userMenu: [
            { label: "system.content.details", path: "/account/personal" },
            { label: "system.content.studio", path: "/system/content" },
          ],
        }),
      ),
    ).toEqual([]);
  });

  test("reports a tab outside /account, nested in it, or taking core's Preferences", () => {
    expect(
      webModuleProblems(
        systemWebModule({
          messages,
          accountTabs: [
            { ...details, path: "/system/content/details" },
            { ...details, path: "/account/personal/more" },
            { ...details, path: "/account/preferences" },
          ],
        }),
      ),
    ).toEqual([
      "account tab /system/content/details is not one segment under /account",
      "account tab /account/personal/more is not one segment under /account",
      "account tab /account/preferences is core's",
    ]);
  });

  test("reports tab and menu labels it does not own and menu items opening another's page", () => {
    expect(
      webModuleProblems(
        systemWebModule({
          accountTabs: [details],
          userMenu: [{ label: "system.content.mine", path: "/account/other" }],
        }),
      ),
    ).toEqual([
      "account tab label system.content.details is not a key of its messages",
      "user menu item /account/other opens neither its account tabs nor its pages",
      "user menu item label system.content.mine is not a key of its messages",
    ]);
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

  test("refuses two modules adding the same My account tab or each an avatar", () => {
    const frame = {
      Provider: ({ children }: { children: ReactNode }) => children,
      Avatar: () => null,
    };
    const path = "/account/personal";
    expect(() =>
      assertWebModules([
        systemWebModule({ accountTabs: [{ label: "system.content.studio", path, route: lazy }] }),
        accountWebModule({ accountTabs: [{ label: "system.account.details", path, route: lazy }] }),
      ]),
    ).toThrow("Two modules add the My account tab /account/personal");
    expect(() =>
      assertWebModules([systemWebModule({ frame }), accountWebModule({ frame })]),
    ).toThrow("Two modules add an avatar to the frame");
  });
});
