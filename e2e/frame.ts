import type { Page } from "@playwright/test";

/**
 * The app frame's global navigation. A module's name also titles its card on Home, so a link to
 * the module is found here.
 */
export const rail = (page: Page) => page.getByRole("navigation", { name: "Main", exact: true });
