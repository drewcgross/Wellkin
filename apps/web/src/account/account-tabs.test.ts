import { accountWeb } from "@wellkin/account/web";
import type { WebModule } from "@wellkin/core/web";
import { describe, expect, test } from "vitest";
import { accountTabsOf, userMenuOf } from "./account-tabs.ts";

const paths = (entries: readonly { path: string }[]) => entries.map(({ path }) => path);

describe("My account's tabs and the user menu", () => {
  test("list the account module's Personal details before core's Preferences", () => {
    const modules: readonly WebModule[] = [accountWeb];

    expect(paths(accountTabsOf(modules))).toEqual(["/account/personal", "/account/preferences"]);
    expect(paths(userMenuOf(modules))).toEqual(["/account/personal", "/account/preferences"]);
  });

  test("with the account module dark, hold only Preferences, which /account then opens", () => {
    expect(paths(accountTabsOf([]))).toEqual(["/account/preferences"]);
    expect(paths(userMenuOf([]))).toEqual(["/account/preferences"]);
  });
});
