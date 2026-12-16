import type { Locator, Page } from "@playwright/test";

/** Opens `item` from the banner's user menu. */
export async function openFromUserMenu(page: Page, item: string): Promise<void> {
  await page.getByRole("banner").getByRole("button", { name: "My account" }).click();
  await page.getByRole("menuitem", { name: item }).click();
}

/** The initials an avatar draws: part of the image, so not text in the page. */
export function initialsOf(avatar: Locator): Promise<string> {
  return avatar.evaluate((element) =>
    getComputedStyle(element, "::before").content.replace(/^"|"$/g, ""),
  );
}

/** The picture an avatar draws, as a URL; null when it draws none. */
export function pictureOf(avatar: Locator): Promise<string | null> {
  return avatar.evaluate((element) => {
    const drawn = /^url\("(.*)"\)$/.exec(getComputedStyle(element).backgroundImage);
    return drawn?.[1] ?? null;
  });
}
