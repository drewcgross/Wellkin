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

test("filter routines, open one and come back to the filters", async ({ page }) => {
  const list = await openRoutinesAsLena(page);
  const filters = page.getByRole("region", { name: "Filters" });
  await filters.getByRole("checkbox", { name: "Beginner" }).click();
  await filters.getByRole("checkbox", { name: "Up to 30 min" }).click();
  await expect(page).toHaveURL(/[?&]time=short&level=beginner$/);
  await expect(list.getByRole("link")).toHaveText([
    "Bodyweight circuit",
    "Hip and shoulder mobility",
  ]);
  await expectNoAxeViolations(page);

  await list.getByRole("link", { name: "Bodyweight circuit" }).click();
  await expect(page.getByText("1 of 2")).toBeVisible();
  await page.getByRole("link", { name: "Back to results" }).click();
  await expect(filters.getByRole("checkbox", { name: "Beginner" })).toBeChecked();
  await expect(list.getByRole("link")).toHaveCount(2);

  // The address holds the filters, so a reload keeps them.
  await page.reload();
  await expect(list.getByRole("button", { name: "Remove Beginner" })).toBeVisible();
  await list.getByRole("button", { name: "Clear filters" }).click();
  await expect(list.getByRole("link", { name: "Tuesday routine" })).toBeVisible();
  await expect(page).toHaveURL(/\/training\/routines$/);
});

test("find routines by muscle, by name and from a routine", async ({ page }) => {
  const list = await openRoutinesAsLena(page);
  const muscles = page.getByRole("region", { name: "Muscles" });
  // By name, from the keyboard: the figure takes a pointer only.
  await muscles.getByRole("button", { name: "Choose by name" }).press("Enter");
  await muscles.getByRole("button", { name: "Lower back" }).press("Enter");
  await expect(page).toHaveURL(/[?&]work=lower-back$/);
  await expect(list.getByRole("region", { name: "Secondarily works lower back" })).toBeVisible();
  await expectNoAxeViolations(page);

  await list.getByRole("link", { name: "Upper body superset" }).click();
  await page.getByRole("link", { name: "Back to results" }).click();
  await page.reload();
  await expect(list.getByRole("button", { name: "Remove Work: lower back" })).toBeVisible();

  // From a routine: nothing chosen until the user says what to do with its muscles.
  await list.getByRole("link", { name: "Upper body superset" }).click();
  await page.getByRole("link", { name: "Find routines by muscle" }).click();
  await expect(list.getByRole("link", { name: "Tuesday routine" })).toBeVisible();
  await expectNoAxeViolations(page);
  await muscles.getByRole("button", { name: "Avoid these" }).click();
  await expect(list.getByRole("link", { name: "Upper body superset" })).toHaveCount(0);
  await expect(list.getByRole("link", { name: "Hip and shoulder mobility" })).toBeVisible();
});
