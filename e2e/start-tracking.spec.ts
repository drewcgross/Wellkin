import { expect, test } from "./fixtures.ts";
import { expectNoAxeViolations } from "./axe.ts";
import {
  biometricsTab,
  catalogueOfAll,
  latestValue,
  openFilters,
  recordFromDetail,
  latestDate,
} from "./biometrics.ts";
import { rail } from "./frame.ts";

// With no readings of a measurement, a user finds it in the catalogue, records it once and sees its
// value and date, with no onboarding first. Specs share one seeded database, so Nova New starts
// from forearm, which no other spec records.
test.describe("start tracking", () => {
  test("find a measurement in the catalogue, record it once, see its value and date", async ({
    page,
  }) => {
    await page.goto("/");
    await rail(page).getByRole("link", { name: "Biometrics" }).click();
    await biometricsTab(page, "Measurements").click();
    const catalogue = await catalogueOfAll(page);
    const search = catalogue.getByRole("searchbox", { name: "Find a measurement" });
    const recorded = catalogue.getByRole("button", { name: "Recorded" });
    const forearm = catalogue.getByRole("link", { name: /^Forearm/ });

    // Search matches descriptions: every circumference, forearm among them.
    await search.fill("circumference");
    await openFilters(catalogue);
    await catalogue.getByRole("combobox", { name: "Category" }).selectOption("Body circumference");
    await expect(catalogue.getByRole("status")).toHaveText("8 measurements");
    await recorded.click();
    await expect(forearm).toHaveCount(0);
    await expectNoAxeViolations(page);
    // The filters clear by the count, the search from inside its box.
    await catalogue.getByRole("button", { name: "Clear filters" }).click();
    await catalogue.getByRole("button", { name: "Clear search", exact: true }).click();
    await expect(search).toHaveValue("");

    // Among recorded measurements, forearm is not found; the catalogue offers to search them all.
    await search.fill("forearm");
    await expect(catalogue.getByText("None of your recorded measurements match.")).toBeVisible();
    await catalogue.getByRole("button", { name: "Search all measurements" }).click();
    await forearm.click();
    const detail = page.getByRole("region", { name: "Forearm" });
    await expect(detail.getByText("The circumference of your forearm.")).toBeVisible();
    await expect(detail.getByText("No readings yet")).toBeVisible();

    await recordFromDetail(page, "Forearm", "28.5");

    await expect(latestValue(detail)).toHaveText("28.5 cm");
    // Taken today, so in the current year: its date is written without one.
    await expect(latestDate(detail)).toHaveText(/^\w{3} \d{1,2}$/);
    // The catalogue now lists it as recorded, with the same value.
    await recorded.click();
    await expect(forearm).toHaveText("Forearm28.5 cm");
    await expect(
      page.getByRole("region", { name: /Notifications/ }).getByRole("listitem"),
    ).toHaveCSS("opacity", "1");
    await expectNoAxeViolations(page);
  });
});
