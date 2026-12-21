import { randomUUIDv7 } from "node:crypto";
import type { Page } from "@playwright/test";
import type { Invoke } from "./invoke.ts";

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

/**
 * Creates a draft of `owner` described `description` with `entries` customized (null resets one
 * to its default), through the API; its number. A journey starts from it without the page.
 */
export async function draftThroughApi(
  invoke: Invoke,
  owner: string,
  description: string,
  entries: Record<string, string | null>,
): Promise<{ id: string; number: string }> {
  const id = randomUUIDv7();
  const { number } = await invoke("system.content.createDraft", { id, owner, description });
  for (const [key, wording] of Object.entries(entries)) {
    await (wording === null
      ? invoke("system.content.resetEntry", { version: id, key })
      : invoke("system.content.saveEntry", { version: id, key, wording }));
  }
  return { id, number: String(number) };
}
