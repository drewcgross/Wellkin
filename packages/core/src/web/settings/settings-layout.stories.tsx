import { createMemoryRouter, RouterProvider, useLocation } from "react-router";
import { expect, userEvent, within } from "storybook/test";
import { demo, withDemoText } from "../../../../../.storybook/demo-text.tsx";
import preview from "../../../../../.storybook/preview.tsx";
import { SettingsCard, SettingsPage, SettingsSection } from "./settings-page.tsx";
import { SettingsLayout } from "./settings-layout.tsx";

const PAGES = [
  { label: demo({ key: "demo.personalDetails" }), to: "/account/personal" },
  { label: demo({ key: "demo.tabs.nights" }), to: "/account/nights" },
  { label: demo({ key: "demo.tabs.bedtimes" }), to: "/account/bedtimes" },
];

/** The open page names itself, so a story can tell which page the list opened. */
function OpenPage() {
  const { pathname } = useLocation();
  const page = PAGES.find(({ to }) => to === pathname) ?? PAGES[0];
  return (
    <SettingsPage heading={page?.label ?? demo({ key: "demo.personalDetails" })}>
      <SettingsCard>
        <SettingsSection heading={demo({ key: "demo.weight" })}>
          <p>The open page's fields.</p>
        </SettingsSection>
      </SettingsCard>
    </SettingsPage>
  );
}

function Routed() {
  const router = createMemoryRouter(
    [
      {
        path: "*",
        element: (
          <SettingsLayout title={demo({ key: "demo.tabs" })} pages={PAGES}>
            <OpenPage />
          </SettingsLayout>
        ),
      },
    ],
    { initialEntries: ["/account/personal"] },
  );
  return <RouterProvider router={router} />;
}

const meta = preview.meta({
  title: "Core/Settings/SettingsLayout",
  component: Routed,
  decorators: [withDemoText],
});

/** The area's heading, its list of pages with the open one current, and the open page. */
export const Default = meta.story({
  play: async ({ canvas }) => {
    await expect(canvas.getByRole("heading", { level: 1, name: "Sleep" })).toBeVisible();
    const list = canvas.getByRole("navigation", { name: "Sleep" });
    await expect(within(list).getByRole("link", { name: "Personal details" })).toHaveAttribute(
      "aria-current",
      "page",
    );
    await expect(within(list).getByRole("link", { name: "Nights" })).not.toHaveAttribute(
      "aria-current",
    );
    await expect(canvas.getByRole("heading", { level: 2, name: "Personal details" })).toBeVisible();
    await expect(canvas.getByRole("heading", { level: 3, name: "Weight" })).toBeVisible();
  },
});

/** Choosing a page in the list opens it and marks it current. */
export const ChoosingAPage = meta.story({
  play: async ({ canvas }) => {
    const list = canvas.getByRole("navigation", { name: "Sleep" });
    await userEvent.click(within(list).getByRole("link", { name: "Nights" }));
    await expect(await canvas.findByRole("heading", { level: 2, name: "Nights" })).toBeVisible();
    await expect(within(list).getByRole("link", { name: "Nights" })).toHaveAttribute(
      "aria-current",
      "page",
    );
    await expect(within(list).getByRole("link", { name: "Personal details" })).not.toHaveAttribute(
      "aria-current",
    );
  },
});

/** On a narrow screen the list sits above the page, on one line that scrolls within itself. */
export const Narrow = meta.story({
  globals: { viewport: { value: "mobile1" } },
  play: async ({ canvas }) => {
    const list = canvas.getByRole("navigation", { name: "Sleep" });
    const page = canvas.getByRole("heading", { level: 2, name: "Personal details" });
    await expect(list.getBoundingClientRect().bottom).toBeLessThanOrEqual(
      page.getBoundingClientRect().top,
    );
    const links = within(list).getAllByRole("link");
    const tops = new Set(links.map((link) => link.getBoundingClientRect().top));
    await expect(tops.size).toBe(1);
  },
});
