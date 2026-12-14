import { expect, test } from "@playwright/test";
import { expectNoAxeViolations } from "./axe.ts";
import { biometricsTab } from "./biometrics.ts";

// With no readings of a measure, a user finds it in the catalogue, records it once and sees its
// value and date, with no onboarding first. Specs share one seeded database, so Nova New starts
// from forearm, which no other spec records.
test.describe("start tracking", () => {
  test("find a measure in the catalogue, record it once, see its value and date", async ({
    page,
  }) => {
    await page.goto("/");
    await page.getByRole("link", { name: "Biometrics" }).click();
    await biometricsTab(page, "Measures").click();
    const catalogue = page.getByRole("navigation", { name: "Measures" });
    const search = catalogue.getByRole("searchbox", { name: "Search measures" });
    const withReadings = catalogue.getByRole("checkbox", { name: "Only measures with readings" });
    const forearm = catalogue.getByRole("link", { name: /^Forearm/ });

    // Search matches descriptions: every circumference, forearm among them.
    await search.fill("circumference");
    await catalogue.getByRole("combobox", { name: "Category" }).selectOption("Body circumference");
    await expect(catalogue.getByRole("status")).toHaveText("8 measures");
    await withReadings.check();
    await expect(forearm).toHaveCount(0);
    await expectNoAxeViolations(page);
    await catalogue.getByRole("button", { name: "Clear search and filters" }).click();

    await search.fill("forearm");
    await forearm.click();
    const detail = page.getByRole("region", { name: "Forearm" });
    await expect(detail.getByText("The circumference of your forearm.")).toBeVisible();
    await expect(detail.getByText("No readings yet")).toBeVisible();

    const form = detail.getByRole("form", { name: "Quick log" });
    await form.getByRole("textbox", { name: "Forearm" }).fill("28.5");
    await form.getByRole("button", { name: "Log reading" }).click();

    await expect(form.getByRole("button", { name: "Saved" })).toBeVisible();
    await expect(detail.getByText("28.5 cm", { exact: true }).first()).toBeVisible();
    await expect(detail.getByText(/^Latest, \w{3} \d{1,2}, \d{4}$/)).toBeVisible();
    // The catalogue now lists it as recorded, with the same value and date.
    await withReadings.check();
    await expect(forearm).toContainText(/28\.5 cm · \w{3} \d{1,2}, \d{4}/);
    await expect(
      page.getByRole("region", { name: /Notifications/ }).getByRole("listitem"),
    ).toHaveCSS("opacity", "1");
    await expectNoAxeViolations(page);
  });
});
