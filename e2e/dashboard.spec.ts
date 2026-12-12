import { expect, test } from "@playwright/test";
import { expectNoAxeViolations } from "./axe.ts";

test.describe("dashboard", () => {
  test("Home shows the Biometrics card; a row opens its measure", async ({ page }) => {
    await page.goto("/");
    await expect(page.getByRole("heading", { level: 1, name: "Hello, Nova New" })).toBeVisible();

    const card = page.getByRole("region", { name: "Biometrics" });
    await expect(card.getByRole("link")).toHaveText([
      "WeightNot logged yet",
      "Body fatNot logged yet",
      "WaistNot logged yet",
    ]);
    await expectNoAxeViolations(page);

    await card.getByRole("link", { name: /^Body fat/ }).click();
    await expect(page).toHaveURL("/biometrics/body-fat");
  });

  test("a dark module shows unavailable and the rest of Home still works", async ({ page }) => {
    // Unregistering a module needs a server restart; instead, send Biometrics' capability calls
    // to ids the real server does not register, which it answers exactly as a dark module's.
    await page.route("**/api/capabilities/modules/biometrics/**", (route) =>
      route.continue({
        url: route.request().url().replace("/modules/biometrics/", "/modules/biometrics-dark/"),
      }),
    );
    await page.goto("/");

    await expect(page.getByRole("heading", { level: 1, name: "Hello, Nova New" })).toBeVisible();
    // The client retries a failed read before the card gives up on it.
    await expect(page.getByRole("region", { name: "Biometrics" })).toContainText(
      "Unavailable right now. Your data is safe.",
      { timeout: 15_000 },
    );
    await expect(page.getByRole("navigation", { name: "Main" }).getByRole("link")).not.toHaveCount(
      0,
    );
    await expectNoAxeViolations(page);
  });
});
