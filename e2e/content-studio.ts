import type { Page } from "@playwright/test";

/** Version `number`'s row in an owner's versions table, found by its row heading. */
export const versionRow = (page: Page, number: string) =>
  page
    .getByRole("table", { name: "Versions" })
    .getByRole("row")
    .filter({ has: page.getByRole("rowheader", { name: `v${number}`, exact: true }) });

/** Opens version `number`'s content entries from its owner's versions page. */
export const openVersion = (page: Page, number: string) =>
  versionRow(page, number)
    .getByRole("link", { name: `v${number}`, exact: true })
    .click();
