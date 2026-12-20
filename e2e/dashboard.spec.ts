import { expect, test } from "./fixtures.ts";
import { expectNoAxeViolations } from "./axe.ts";

test.describe("dashboard", () => {
  test("Home shows the Biometrics then the Goals card, from Overview's source; a row opens its measurement", async ({
    page,
  }) => {
    await page.goto("/");
    await page.getByRole("button", { name: /^DEV · / }).click();
    await page
      .getByRole("tabpanel", { name: "Users" })
      .getByRole("button", { name: /Edie Edge/ })
      .click();
    await expect(page.getByRole("heading", { level: 1, name: "Hello, Edie" })).toBeVisible();

    const card = page.getByRole("region", { name: "Biometrics" });
    // Beside the heading, View all leads to every measurement; each row, to its measurement.
    await expect(card.getByRole("link", { name: "View all measurements" })).toHaveAttribute(
      "href",
      "/biometrics/measurements",
    );
    const rows = card.getByRole("listitem").getByRole("link");
    await expect(rows).toHaveCount(3);
    // Overview's source, Recently recorded, newest first: Edge's latest weight is the one taken
    // exactly at the seed anchor, and BMI is calculated from it.
    await expect(rows.nth(0)).toContainText(/^Weight69\.8 kg/);
    await expect(rows.nth(1)).toContainText(/^BMI/);
    await expect(rows.nth(2)).toContainText(/^Waist/);
    // Goals' card follows Biometrics' (registry order); Edge's one active goal is due on the
    // anchor's day, which the server's real clock may have passed.
    await expect(page.getByRole("main").getByRole("region")).toHaveText([/^Biometrics/, /^Goals/]);
    const goals = page
      .getByRole("region", { name: "Goals" })
      .getByRole("listitem")
      .getByRole("link");
    await expect(goals).toHaveCount(1);
    await expect(goals.first()).toContainText(/^WeightAt or below 20\.0 kg · .*Mar 1(, 2026)?/);
    await expectNoAxeViolations(page);

    await rows.nth(2).click();
    await expect(page).toHaveURL("/biometrics/measurements/waist");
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

    await expect(page.getByRole("heading", { level: 1, name: "Hello, Nova" })).toBeVisible();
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
