import type { Locator, Page } from "@playwright/test";

/** One of Biometrics' module tabs, shown on every Biometrics page. */
/**
 * The Measures catalogue, browsing every measure: it opens on Recorded for a user with readings,
 * and specs share Nova's data, so whether Nova has any depends on which specs ran first.
 */
export async function catalogueOfAll(page: Page) {
  const catalogue = page.getByRole("navigation", { name: "Measures" });
  await catalogue.getByRole("button", { name: /^All \d+$/ }).click();
  return catalogue;
}

/** Opens a measure's detail from the catalogue: the Measures tab chooses none for the user. */
export async function openMeasure(page: Page, name: string) {
  const catalogue = await catalogueOfAll(page);
  await catalogue.getByRole("link", { name: new RegExp(`^${name}`) }).click();
}

/** Opens the catalogue's Filters, behind which sit category, origin and tracking group. */
export const openFilters = (catalogue: Locator) =>
  catalogue.getByRole("button", { name: /^Filters/ }).click();

export const biometricsTab = (
  page: Page,
  name: "Overview" | "Measures" | "Recordings" | "Check-ins & tracking groups",
) => page.getByRole("navigation", { name: "Biometrics" }).getByRole("link", { name, exact: true });
