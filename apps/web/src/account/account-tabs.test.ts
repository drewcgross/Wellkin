import { accountWeb } from "@wellkin/account/web";
import { Availability, type WebModule } from "@wellkin/core/web";
import { describe, expect, test } from "vitest";
import { accountIndexOf, accountTabsOf, userMenuOf } from "./account-tabs.ts";

const paths = (entries: readonly { path: string }[]) => entries.map(({ path }) => path);
const modules: readonly WebModule[] = [accountWeb];

describe("My account's tabs and the user menu", () => {
  test("list the account module's Personal details before core's Preferences", () => {
    expect(paths(accountTabsOf(modules))).toEqual(["/account/personal", "/account/preferences"]);
    expect(paths(userMenuOf(modules))).toEqual(["/account/personal", "/account/preferences"]);
    expect(accountIndexOf(modules)).toBe("/account/personal");
  });

  test("with the account module unregistered, hold only Preferences, which /account then opens", () => {
    expect(paths(accountTabsOf([]))).toEqual(["/account/preferences"]);
    expect(paths(userMenuOf([]))).toEqual(["/account/preferences"]);
    expect(accountIndexOf([])).toBe("/account/preferences");
  });

  test("with the account module dark at runtime, hold only Preferences, which /account then opens", () => {
    const dark = { account: Availability.Dark };

    expect(paths(accountTabsOf(modules, dark))).toEqual(["/account/preferences"]);
    expect(paths(userMenuOf(modules, dark))).toEqual(["/account/preferences"]);
    expect(accountIndexOf(modules, dark)).toBe("/account/preferences");
  });

  test("while the account module is being checked, list its tab but open no tab yet", () => {
    const checking = { account: Availability.Checking };

    expect(paths(accountTabsOf(modules, checking))).toEqual([
      "/account/personal",
      "/account/preferences",
    ]);
    expect(accountIndexOf(modules, checking)).toBeNull();
  });

  test("with the account module available, open its tab", () => {
    expect(accountIndexOf(modules, { account: Availability.Available })).toBe("/account/personal");
  });
});
