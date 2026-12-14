import type { Page } from "@playwright/test";

/** One of Biometrics' module tabs, shown on every Biometrics page. */
export const biometricsTab = (
  page: Page,
  name: "Overview" | "Measures" | "Recordings" | "Check-ins & tracking groups",
) => page.getByRole("navigation", { name: "Biometrics" }).getByRole("link", { name, exact: true });
