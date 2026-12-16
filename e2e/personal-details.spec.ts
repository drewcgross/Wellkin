import { expect, type Page, test } from "@playwright/test";
import { initialsOf, openFromUserMenu } from "./account.ts";
import { expectNoAxeViolations } from "./axe.ts";

const BORN = "2000-07-01";

/**
 * The age of someone born on `BORN`, on today as the app's real clock has it in the user's
 * timezone: the latest date of birth its field allows.
 */
async function ageToday(page: Page): Promise<string> {
  const today = await page.getByLabel("Date of birth (optional)").getAttribute("max");
  if (today === null) throw new Error("The date of birth field has no latest date");
  const years = Number(today.slice(0, 4)) - 2000;
  return String(today.slice(5) < BORN.slice(5) ? years - 1 : years);
}

const saved = (page: Page) =>
  page.getByRole("region", { name: /Notifications/ }).getByText("Personal details saved");

test.describe("Personal details", () => {
  test("a user edits and clears their details, and the greeting follows", async ({ page }) => {
    await page.goto("/");
    await expect(page.getByRole("heading", { level: 1, name: "Hello, Nova" })).toBeVisible();

    await openFromUserMenu(page, "Personal details");
    await expect(page).toHaveURL("/account/personal");
    const age = page.getByRole("status", { name: "Age" });
    await expect(page.getByRole("heading", { level: 2, name: "Personal details" })).toBeVisible();
    await expect(page.getByLabel("Username")).toHaveValue("nova.new");
    await expect(page.getByLabel("Username")).toHaveAttribute("readonly");
    await expect(page.getByLabel("Email address")).toHaveValue("nova.new@example.com");
    await expect(page.getByLabel("First name")).toHaveValue("Nova");
    await expect(page.getByLabel("Last name")).toHaveValue("New");
    await expect(age).toHaveText("Add a date of birth to see it");
    await expectNoAxeViolations(page);

    await page.getByLabel("Last name").fill("Orion");
    await page.getByLabel("Preferred name").fill("Nova-Rae");
    await page.getByLabel("Pronouns (optional)").fill("they/them");
    await page.getByLabel("Date of birth (optional)").fill(BORN);
    await expect(age).toHaveText(await ageToday(page));
    await expect(page.getByRole("status").filter({ hasText: "Unsaved changes" })).toBeVisible();
    await page.getByRole("button", { name: "Save", exact: true }).click();
    await expect(saved(page)).toBeVisible();
    await expect(page.getByRole("button", { name: "Save", exact: true })).toBeDisabled();
    await expectNoAxeViolations(page);

    // The banner and the user menu follow the new name; the preferred name never shows there.
    const account = page.getByRole("banner").getByRole("button", { name: "My account" });
    await expect
      .poll(() => initialsOf(account.getByRole("img", { name: "Your avatar" })))
      .toBe("NO");
    await account.click();
    const header = page.getByRole("menu", { name: "My account" }).locator(":scope > :first-child");
    await expect(header).toHaveText("Nova Orion");
    await page.keyboard.press("Escape");

    await page.reload();
    await expect(page.getByLabel("Pronouns (optional)")).toHaveValue("they/them");
    await expect(age).toHaveText(await ageToday(page));
    await page.getByRole("link", { name: "Wellkin" }).click();
    await expect(page.getByRole("heading", { level: 1, name: "Hello, Nova-Rae" })).toBeVisible();

    // Cleared again, as the other journeys expect of this persona.
    await openFromUserMenu(page, "Personal details");
    await page.getByLabel("Last name").fill("New");
    await page.getByLabel("Preferred name").fill("");
    await page.getByLabel("Pronouns (optional)").fill(" ");
    await page.getByLabel("Date of birth (optional)").fill("");
    await expect(age).toHaveText("Add a date of birth to see it");
    await page.getByRole("button", { name: "Save", exact: true }).click();
    await expect(page.getByRole("button", { name: "Save", exact: true })).toBeDisabled();
    await page.reload();
    await expect(page.getByLabel("Pronouns (optional)")).toHaveValue("");
    await expect(page.getByLabel("Preferred name")).toHaveValue("");
    await expect(page.getByLabel("Last name")).toHaveValue("New");
    await page.getByRole("link", { name: "Wellkin" }).click();
    await expect(page.getByRole("heading", { level: 1, name: "Hello, Nova" })).toBeVisible();
  });

  test("a date of birth in the future is refused on its field", async ({ page }) => {
    await page.goto("/account/personal");
    const dateOfBirth = page.getByLabel("Date of birth (optional)");
    await dateOfBirth.fill("2999-01-01");
    await page.getByRole("button", { name: "Save", exact: true }).click();

    await expect(dateOfBirth).toHaveAccessibleDescription("Enter a date that isn't in the future.");
    await expectNoAxeViolations(page);
    await page.getByRole("button", { name: "Discard" }).click();
    await expect(dateOfBirth).toHaveValue("");
    await expect(dateOfBirth).not.toHaveAttribute("aria-invalid");
  });

  test("on a phone the details stack in one column", async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto("/account/personal");
    const first = page.getByLabel("First name");
    const last = page.getByLabel("Last name");
    await expect(first).toHaveValue("Nova");
    const firstBox = await first.boundingBox();
    const lastBox = await last.boundingBox();
    expect(firstBox && lastBox && firstBox.y + firstBox.height <= lastBox.y).toBe(true);
    await expectNoAxeViolations(page);
  });
});
