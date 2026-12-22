import { HttpResponse, http } from "msw";
import { expect, screen, userEvent, waitFor, within } from "storybook/test";
import preview from "../../../../.storybook/preview.tsx";
import { LAZY_LOAD_TIMEOUT_MS } from "../../../../.storybook/lazy-load.ts";
import {
  ACCOUNT_GET,
  ADA_ID,
  administratorHandler,
  AVATAR_GET,
  frameHandlers,
  LIST_OWNERS,
  LIST_VOCABULARIES,
  LIST_VERSIONS,
  PERSONAL_DETAILS_GET,
  RoutedApp,
  unavailable,
  USER_GET,
} from "./app-frame.fixtures.tsx";

const meta = preview.meta({
  title: "App/Frame",
  component: RoutedApp,
  parameters: { layout: "fullscreen" },
  beforeEach: ({ msw }) => {
    msw.use(...frameHandlers());
  },
});

export const OnHome = meta.story({
  args: { path: "/" },
  play: async ({ canvas }) => {
    await canvas.findByRole("heading", { level: 1, name: "Hello, Ada" });
    await expect(canvas.getByRole("banner")).toBeVisible();
    await expect(canvas.getByRole("navigation", { name: "Main" })).toBeVisible();
    await expect(canvas.getByRole("main")).toBeVisible();
    await expect(canvas.getAllByRole("heading", { level: 1 })).toHaveLength(1);

    const home = canvas.getByRole("link", { name: "Home" });
    await expect(home).toHaveAttribute("aria-current", "page");
    await expect(within(home).getByText("Home")).toHaveClass("font-bold");
    // Only administrators see the Administration menu.
    await expect(canvas.queryByRole("button", { name: "Administration" })).toBeNull();
  },
});

// An administrator gets the Administration menu in the banner, before the user menu, listing the tools
// system modules contribute. Edit this page opens the page editor dock beside the page; the
// Content Studio opens its owners overview, where the page editor isn't offered.
export const ForAnAdministrator = meta.story({
  args: { path: "/" },
  beforeEach: ({ msw }) => {
    msw.use(
      http.post(USER_GET, () =>
        HttpResponse.json({ ok: true, value: { id: ADA_ID, administrator: true } }),
      ),
      http.post(LIST_OWNERS, () =>
        HttpResponse.json({
          ok: true,
          value: {
            items: [
              { owner: "core", name: "core.name", entries: 60, liveVersion: null, drafts: 0 },
            ],
          },
        }),
      ),
      http.post(LIST_VERSIONS, () =>
        HttpResponse.json({ ok: true, value: { items: [], nextCursor: null } }),
      ),
    );
  },
  play: async ({ canvas }) => {
    await canvas.findByRole("heading", { level: 1, name: "Hello, Ada" });
    const banner = canvas.getByRole("banner");
    const administration = within(banner).getByRole("button", { name: "Administration" });
    await expect(administration).toHaveAttribute("aria-haspopup", "menu");

    await userEvent.click(administration);
    // Queried via `screen`: the menu is not a descendant of the trigger.
    const menu = await screen.findByRole("menu");
    await expect(
      within(menu)
        .getAllByRole("menuitem")
        .map((item) => item.textContent),
    ).toEqual(["Training catalogue", "Content Studio", "Edit this page"]);

    await userEvent.keyboard("{Escape}");
    await expect(administration).toHaveFocus();
    await userEvent.tab();
    await expect(canvas.getByRole("button", { name: "My account" })).toHaveFocus();

    await userEvent.click(administration);
    await userEvent.click(await screen.findByRole("menuitem", { name: "Edit this page" }));
    const dock = await canvas.findByRole(
      "complementary",
      { name: "Page editor" },
      { timeout: LAZY_LOAD_TIMEOUT_MS },
    );
    await expect(await within(dock).findByText("Owner: Core")).toBeVisible();

    await userEvent.click(administration);
    await userEvent.click(await screen.findByRole("menuitem", { name: "Content Studio" }));
    await canvas.findByRole("heading", { level: 1, name: "Content Studio" });
    await expect(canvas.getByRole("heading", { level: 2, name: /Core/ })).toBeVisible();
    await expect(canvas.queryByRole("complementary", { name: "Page editor" })).toBeNull();
    await userEvent.click(administration);
    await expect(
      within(await screen.findByRole("menu"))
        .getAllByRole("menuitem")
        .map((item) => item.textContent),
    ).toEqual(["Training catalogue", "Content Studio"]);
  },
});

// While Training is dark (its catalogue read answers unavailable), the Administration menu leaves
// out the Training catalogue; the system modules' tools stay.
export const TrainingDarkForAnAdministrator = meta.story({
  args: { path: "/" },
  beforeEach: ({ msw }) => {
    msw.use(administratorHandler(), http.post(LIST_VOCABULARIES, unavailable));
  },
  play: async ({ canvas }) => {
    await canvas.findByRole("heading", { level: 1, name: "Hello, Ada" });
    await userEvent.click(
      within(canvas.getByRole("banner")).getByRole("button", { name: "Administration" }),
    );
    await waitFor(async () =>
      expect(
        within(await screen.findByRole("menu"))
          .getAllByRole("menuitem")
          .map((item) => item.textContent),
      ).toEqual(["Content Studio", "Edit this page"]),
    );
  },
});

// A wellness module's rail entry comes from its web manifest and stays active on its sub-pages,
// which render inside the module's own layout.
export const OnModulePage = meta.story({
  args: { path: "/biometrics/measurements/waist" },
  play: async ({ canvas }) => {
    await canvas.findByRole(
      "heading",
      { level: 2, name: "Measurements" },
      { timeout: LAZY_LOAD_TIMEOUT_MS },
    );
    await expect(canvas.getAllByRole("heading", { level: 1 }).map((h) => h.textContent)).toEqual([
      "Biometrics",
    ]);
    const tabs = canvas.getByRole("navigation", { name: "Biometrics" });
    await expect(within(tabs).getByRole("link", { name: "Measurements" })).toHaveAttribute(
      "aria-current",
      "page",
    );
    const rail = canvas.getByRole("navigation", { name: "Main" });
    const biometrics = within(rail).getByRole("link", { name: "Biometrics" });
    await expect(biometrics).toHaveAttribute("href", "/biometrics");
    await expect(biometrics).toHaveAttribute("aria-current", "page");
    await expect(within(rail).getByRole("link", { name: "Home" })).not.toHaveAttribute(
      "aria-current",
    );
  },
});

// A module's own path opens the page its layout lists first.
export const OnModuleOverview = meta.story({
  args: { path: "/biometrics" },
  play: async ({ canvas }) => {
    // The layout and the page load lazily, one after the other; the first visit compiles both.
    await canvas.findByRole(
      "heading",
      { level: 1, name: "Biometrics" },
      { timeout: LAZY_LOAD_TIMEOUT_MS },
    );
    const tabs = canvas.getByRole("navigation", { name: "Biometrics" });
    await expect(within(tabs).getByRole("link", { name: "Overview" })).toHaveAttribute(
      "aria-current",
      "page",
    );
  },
});

// The skip link is the first stop and moves focus past the frame into the page.
export const SkipToMain = meta.story({
  args: { path: "/" },
  play: async ({ canvas }) => {
    await canvas.findByRole("heading", { level: 1 });
    await userEvent.tab();
    const skip = canvas.getByRole("link", { name: "Skip to main content" });
    await expect(skip).toHaveFocus();
    await expect(skip).toBeVisible();
    await userEvent.keyboard("{Enter}");
    await expect(canvas.getByRole("main")).toHaveFocus();
  },
});

// Tab order follows reading order: skip link, wordmark, the user menu, then the rail. The user
// menu lists Preferences, which opens My account on that tab.
export const KeyboardToPreferences = meta.story({
  args: { path: "/" },
  play: async ({ canvas }) => {
    await canvas.findByRole("heading", { level: 1 });
    await userEvent.tab();
    await userEvent.tab();
    await expect(canvas.getByRole("link", { name: "Wellkin" })).toHaveFocus();
    await userEvent.tab();
    const account = canvas.getByRole("button", { name: "My account" });
    await expect(account).toHaveFocus();
    await userEvent.tab();
    await expect(canvas.getByRole("link", { name: "Home" })).toHaveFocus();

    await userEvent.tab({ shift: true });
    await userEvent.keyboard("{Enter}");
    const menu = await screen.findByRole("menu", { name: "My account" });
    await expect(
      within(menu)
        .getAllByRole("menuitem")
        .map((item) => item.textContent),
    ).toEqual(["Personal details", "Preferences"]);
    await userEvent.keyboard("{ArrowDown}");
    await userEvent.keyboard("{Enter}");

    await canvas.findByRole("heading", { level: 2, name: "Preferences" });
    await expect(canvas.getAllByRole("heading", { level: 1 }).map((h) => h.textContent)).toEqual([
      "My account",
    ]);
    const tabs = canvas.getByRole("navigation", { name: "My account" });
    await expect(within(tabs).getByRole("link", { name: "Preferences" })).toHaveAttribute(
      "aria-current",
      "page",
    );
    await expect(canvas.getByRole("link", { name: "Home" })).not.toHaveAttribute("aria-current");
  },
});

// The user menu, opened from the banner and left open: the user's name heads it, above Personal
// details and Preferences. It ends open so `pnpm shoot --story` can show the open menu.
export const UserMenuOpen = meta.story({
  args: { path: "/" },
  play: async ({ canvas }) => {
    await canvas.findByRole("heading", { level: 1, name: "Hello, Ada" });
    await userEvent.click(canvas.getByRole("button", { name: "My account" }));
    const menu = await screen.findByRole("menu", { name: "My account" });
    await expect(menu).toHaveTextContent(/^Ada/);
    await expect(
      within(menu)
        .getAllByRole("menuitem")
        .map((item) => item.textContent),
    ).toEqual(["Personal details", "Preferences"]);
  },
});

// My account's own path opens its first tab, the account module's; the old Settings path opens
// Preferences.
export const AccountOpensFirstTab = meta.story({
  args: { path: "/account" },
  play: async ({ canvas }) => {
    await canvas.findByRole(
      "heading",
      { level: 2, name: "Personal details" },
      { timeout: LAZY_LOAD_TIMEOUT_MS },
    );
    await expect(await canvas.findByRole("textbox", { name: "First name" })).toHaveValue("Ada");
    const tabs = canvas.getByRole("navigation", { name: "My account" });
    await expect(
      within(tabs)
        .getAllByRole("link")
        .map((link) => link.textContent),
    ).toEqual(["Personal details", "Preferences"]);
  },
});

// With the account module dark (its server half unregistered, so its capabilities answer
// unavailable), its tab and user menu item disappear and My account opens Preferences.
export const AccountModuleDark = meta.story({
  args: { path: "/account" },
  beforeEach: ({ msw }) => {
    msw.use(
      http.post(PERSONAL_DETAILS_GET, unavailable),
      // The default response wait keeps a second read (the menu's avatar mounting retries the
      // failed one) pending while the tabs and menu are checked.
      http.post(AVATAR_GET, unavailable),
      http.post(ACCOUNT_GET, unavailable),
    );
  },
  play: async ({ canvas }) => {
    await canvas.findByRole(
      "heading",
      { level: 2, name: "Preferences" },
      { timeout: LAZY_LOAD_TIMEOUT_MS },
    );
    const tabNames = () =>
      within(canvas.getByRole("navigation", { name: "My account" }))
        .getAllByRole("link")
        .map((link) => link.textContent);
    await expect(tabNames()).toEqual(["Preferences"]);

    // Opening the menu asks the dark module again; its tab and item stay hidden meanwhile.
    await userEvent.click(canvas.getByRole("button", { name: "My account" }));
    const menu = await screen.findByRole("menu", { name: "My account" });
    await expect(
      within(menu)
        .getAllByRole("menuitem")
        .map((item) => item.textContent),
    ).toEqual(["Preferences"]);
    await expect(tabNames()).toEqual(["Preferences"]);
  },
});

export const SettingsOpensPreferences = meta.story({
  args: { path: "/settings" },
  play: async ({ canvas }) => {
    await canvas.findByRole("heading", { level: 2, name: "Preferences" });
    const tabs = canvas.getByRole("navigation", { name: "My account" });
    await expect(within(tabs).getByRole("link", { name: "Preferences" })).toHaveAttribute(
      "href",
      "/account/preferences",
    );
  },
});

// Only the content area scrolls: a long page leaves the top bar and rail in place.
export const OnlyContentScrolls = meta.story({
  args: { path: "/" },
  play: async ({ canvas }) => {
    await canvas.findByRole("heading", { level: 1 });
    const main = canvas.getByRole("main");
    const filler = document.createElement("div");
    filler.style.height = "4000px";
    main.append(filler);

    main.scrollTop = 1000;
    await expect(main.scrollTop).toBeGreaterThan(0);
    await expect(document.scrollingElement?.scrollTop ?? 0).toBe(0);
    await expect(canvas.getByRole("banner").getBoundingClientRect().top).toBe(0);
    filler.remove();
  },
});

// WCAG 1.4.12 text-spacing overrides plus doubled text (what 200% zoom does to a 640px-wide
// window): the frame grows instead of clipping, and nothing forces a horizontal scroll.
export const TextSpacingAndZoom = meta.story({
  args: { path: "/" },
  play: async ({ canvas }) => {
    await canvas.findByRole("heading", { level: 1 });
    const override = document.createElement("style");
    override.textContent = `html { font-size: 200%; }
      * { line-height: 1.5 !important; letter-spacing: 0.12em !important;
          word-spacing: 0.16em !important; }
      p { margin-bottom: 2em !important; }`;
    document.head.append(override);
    try {
      const header = canvas.getByRole("banner");
      const home = canvas.getByRole("link", { name: "Home" });
      await expect(header.scrollHeight).toBeLessThanOrEqual(header.clientHeight);
      await expect(home.scrollWidth).toBeLessThanOrEqual(home.clientWidth);
      const page = document.scrollingElement;
      await expect(page?.scrollWidth).toBeLessThanOrEqual(page?.clientWidth ?? 0);
    } finally {
      override.remove();
    }
  },
});
