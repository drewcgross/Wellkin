import type { Page } from "@playwright/test";

/** Opens `item` from the banner's user menu. */
export async function openFromUserMenu(page: Page, item: string): Promise<void> {
  await page.getByRole("banner").getByRole("button", { name: "My account" }).click();
  await page.getByRole("menuitem", { name: item }).click();
}
