import { expect, type Locator, test } from "@playwright/test";
import { openFromUserMenu } from "./account.ts";
import { expectNoAxeViolations } from "./axe.ts";

/** The initials an avatar draws: part of the image, so not text in the page. */
function initialsOf(avatar: Locator): Promise<string> {
  return avatar.evaluate((element) =>
    getComputedStyle(element, "::before").content.replace(/^"|"$/g, ""),
  );
}

test.describe("My account", () => {
  test("the banner and the user menu show the user's initials; the menu, their full name", async ({
    page,
  }) => {
    await page.goto("/");
    const account = page.getByRole("banner").getByRole("button", { name: "My account" });
    const bannerAvatar = account.getByRole("img", { name: "Your avatar" });
    await expect.poll(() => initialsOf(bannerAvatar)).toBe("NN");

    await account.click();
    const header = page.getByRole("menu", { name: "My account" }).locator(":scope > :first-child");
    await expect(header).toHaveText("Nova New");
    await expect.poll(() => initialsOf(header.locator("[aria-hidden=true]").first())).toBe("NN");
  });

  test("the user menu opens Preferences, where a change saves and stays", async ({ page }) => {
    await page.goto("/");
    await expect(page.getByRole("heading", { level: 1, name: "Hello, Nova" })).toBeVisible();

    const account = page.getByRole("banner").getByRole("button", { name: "My account" });
    await account.click();
    const menu = page.getByRole("menu", { name: "My account" });
    await expect(menu.getByRole("menuitem")).toHaveText(["Preferences"]);
    await expectNoAxeViolations(page);
    await page.keyboard.press("Escape");
    await expect(menu).toHaveCount(0);
    await expect(account).toBeFocused();

    await openFromUserMenu(page, "Preferences");
    await expect(page).toHaveURL("/account/preferences");
    await expect(page.getByRole("heading", { level: 1, name: "My account" })).toBeVisible();
    await expect(page.getByRole("heading", { level: 2, name: "Preferences" })).toBeVisible();
    const tabs = page.getByRole("navigation", { name: "My account" });
    await expect(tabs.getByRole("link", { name: "Preferences" })).toHaveAttribute(
      "aria-current",
      "page",
    );
    await expectNoAxeViolations(page);

    const unitSystem = page.getByRole("group", { name: "Unit system" });
    await unitSystem.getByRole("radio", { name: /Imperial/ }).check();
    await expect(page.getByRole("status").filter({ hasText: "Unsaved changes" })).toBeVisible();
    await page.getByRole("button", { name: "Save" }).click();
    await expect(
      page.getByRole("region", { name: /Notifications/ }).getByText("Preferences saved"),
    ).toBeVisible();

    await page.reload();
    await expect(unitSystem.getByRole("radio", { name: /Imperial/ })).toBeChecked();
    await expect(page.getByRole("button", { name: "Save" })).toBeDisabled();

    // Back to metric, as the other journeys expect of this persona.
    await unitSystem.getByRole("radio", { name: /Metric/ }).check();
    await page.getByRole("button", { name: "Save" }).click();
    await expect(page.getByRole("button", { name: "Save" })).toBeDisabled();
    await expect(page.getByRole("status").filter({ hasText: "Unsaved changes" })).toHaveCount(0);
  });

  test("/account opens the first tab and /settings opens Preferences", async ({ page }) => {
    await page.goto("/account");
    await expect(page).toHaveURL("/account/preferences");
    await expect(page.getByRole("heading", { level: 2, name: "Preferences" })).toBeVisible();

    await page.goto("/settings");
    await expect(page).toHaveURL("/account/preferences");
    await expect(page.getByRole("heading", { level: 2, name: "Preferences" })).toBeVisible();
  });

  test("on a phone the tabs sit above the open tab", async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto("/account/preferences");
    const tabs = page.getByRole("navigation", { name: "My account" });
    const heading = page.getByRole("heading", { level: 2, name: "Preferences" });
    await expect(heading).toBeVisible();
    const tabsBox = await tabs.boundingBox();
    const headingBox = await heading.boundingBox();
    expect(tabsBox && headingBox && tabsBox.y + tabsBox.height <= headingBox.y).toBe(true);
    await expectNoAxeViolations(page);
  });
});
