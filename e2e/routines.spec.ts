import { expect, type Page, test } from "./fixtures.ts";
import { expectNoAxeViolations } from "./axe.ts";
import { rail } from "./frame.ts";

async function openRoutinesAsLena(page: Page) {
  await page.goto("/");
  await page.getByRole("button", { name: /^DEV · / }).click();
  await page
    .getByRole("tabpanel", { name: "Users" })
    .getByRole("button", { name: /Lena Long/ })
    .click();
  await expect(page.getByRole("heading", { level: 1, name: "Hello, Lena" })).toBeVisible();
  await rail(page).getByRole("link", { name: "Training" }).click();
  await page.getByRole("link", { name: "Routines" }).click();
  await expect(page).toHaveURL(/\/training\/routines$/);
  return page.getByRole("region", { name: "Routines" });
}

test("search routines, open one, go to the next and come back to the search", async ({ page }) => {
  const list = await openRoutinesAsLena(page);
  // Her own beside Wellkin's, and the one she hasn't finished.
  await expect(list.getByRole("link", { name: "Bodyweight circuit" })).toBeVisible();
  await expect(list.getByRole("link", { name: "Tuesday routine" })).toBeVisible();
  await expectNoAxeViolations(page);

  const search = list.getByRole("searchbox", { name: "Search routines" });
  await search.fill("body");
  await expect(list.getByRole("link")).toHaveText([
    "Bodyweight circuit",
    "Upper body superset",
    "Lower body strength",
  ]);

  await list.getByRole("link", { name: "Upper body superset" }).click();
  await expect(page.getByRole("heading", { level: 2, name: "Upper body superset" })).toBeVisible();
  await expect(page.getByText("2 of 3")).toBeVisible();
  await expect(page.getByText(/^About 20\smin$/)).toBeVisible();
  await expect(page.getByRole("heading", { name: "Muscles and equipment" })).toBeVisible();
  await page.getByRole("button", { name: "Sets by muscle" }).click();
  await expect(page.getByRole("button", { name: "Hide sets by muscle" })).toBeVisible();
  await expectNoAxeViolations(page);

  await page.getByRole("button", { name: "Next routine" }).click();
  await expect(page.getByRole("heading", { level: 2, name: "Lower body strength" })).toBeVisible();
  await expect(page.getByText("3 of 3")).toBeVisible();

  // The browser's Back retraces a routine at a time; the page's own goes to the results.
  await page.goBack();
  await expect(page.getByText("2 of 3")).toBeVisible();
  await page.getByRole("link", { name: "Back to results" }).click();
  await expect(search).toHaveValue("body");
  await expect(list.getByRole("link")).toHaveCount(3);
});
