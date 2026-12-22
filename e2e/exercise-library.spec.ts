import { expect, test } from "./fixtures.ts";
import { expectNoAxeViolations } from "./axe.ts";
import { rail } from "./frame.ts";

test.describe("exercise library", () => {
  test("search by another name, open an exercise and come back to the search", async ({ page }) => {
    await page.goto("/");
    await page.getByRole("button", { name: /^DEV · / }).click();
    await page
      .getByRole("tabpanel", { name: "Users" })
      .getByRole("button", { name: /Lena Long/ })
      .click();
    await expect(page.getByRole("heading", { level: 1, name: "Hello, Lena" })).toBeVisible();

    await rail(page).getByRole("link", { name: "Training" }).click();
    await expect(page).toHaveURL(/\/training\/exercises$/);
    const library = page.getByRole("navigation", { name: "Exercises" });
    // Lena's own exercise is listed beside the library's, marked as hers.
    await expect(library.getByRole("link", { name: /^Deficit push-up/ })).toContainText("Yours");

    const search = library.getByRole("searchbox", { name: "Search exercises" });
    await search.fill("press-up");
    await expect(library.getByRole("status")).toHaveText("1 exercise");
    await library.getByRole("link", { name: /^Push-up/ }).click();

    const detail = page.getByRole("region", { name: "Push-up" });
    await expect(detail.getByRole("heading", { level: 2, name: "Push-up" })).toBeVisible();
    await expect(detail.getByText("Also called Press-up")).toBeVisible();
    await expect(detail.getByRole("listitem")).toHaveCount(3);
    await expectNoAxeViolations(page);

    // Away to another module, then the browser's Back: the search is as it was.
    await rail(page).getByRole("link", { name: "Goals" }).click();
    await expect(page).toHaveURL(/\/goals$/);
    await page.goBack();
    await expect(detail).toBeVisible();
    await expect(search).toHaveValue("press-up");
    await expect(library.getByRole("listitem")).toHaveCount(1);
  });
});
