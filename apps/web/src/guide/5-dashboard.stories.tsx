// UI_COMPOSITION.md section 5, Dashboard, illustrated for the companion in
// docs/reference/ui-composition. Each story is one image: its play leaves the screen as shot.
import { Dashboard, DashboardCardFrame, DashboardCards, TextLink } from "@wellkin/core/web";
import { expect, within } from "storybook/test";
import preview from "../../../../.storybook/preview.tsx";
import { frameHandlers } from "../frame/app-frame.fixtures.tsx";
import { GuideApp } from "./guide.fixtures.tsx";
import { homeCardHandlers } from "./home.fixtures.ts";

const meta = preview.meta({
  title: "Guide/5 Page composition patterns/Dashboard",
  component: GuideApp,
  parameters: { layout: "fullscreen" },
  args: { path: "/" },
  beforeEach: ({ msw }) => {
    // First match wins: these answer before the frame's empty Biometrics.
    msw.use(...homeCardHandlers(), ...frameHandlers());
  },
});

/**
 * Home: a heading, then each module's card with its latest values and one way in, View all beside
 * its title. Two to a row on a wide screen; stacked in the same order on a narrow one.
 */
export const Correct = meta.story({
  play: async ({ canvas }) => {
    await canvas.findByRole("heading", { level: 1, name: "Hello, Ada" });
    const biometrics = canvas.getByRole("region", { name: "Biometrics" });
    const weight = await within(biometrics).findByRole("link", { name: /Weight/ });
    await expect(weight).toHaveTextContent("81.6 kg");
    await expect(
      within(biometrics).getByRole("link", { name: "View all measurements" }),
    ).toBeVisible();
    const goals = canvas.getByRole("region", { name: "Goals" });
    const goal = await within(goals).findByRole("link", { name: /Weight/ });
    await expect(goal).toHaveTextContent("1.6 kg to go");
  },
});

/** Home with cards that hold nothing but a link. */
function OnlyLinks() {
  return (
    <Dashboard>
      <h1 className="text-3xl">Hello, Ada</h1>
      <DashboardCards columns={2}>
        <li>
          <DashboardCardFrame title="Biometrics">
            <TextLink to="/biometrics" chevron>
              Open Biometrics
            </TextLink>
          </DashboardCardFrame>
        </li>
        <li>
          <DashboardCardFrame title="Goals">
            <TextLink to="/goals" chevron>
              Open Goals
            </TextLink>
          </DashboardCardFrame>
        </li>
      </DashboardCards>
    </Dashboard>
  );
}

/**
 * Avoid: a card that only links, with no summary. Home tells Ada nothing until she leaves it, so
 * the dashboard is a menu, not a glance at what matters now.
 */
export const AvoidCardThatOnlyLinks = meta.story({
  args: { page: <OnlyLinks /> },
  play: async ({ canvas }) => {
    await canvas.findByRole("heading", { level: 1, name: "Hello, Ada" });
    for (const name of ["Biometrics", "Goals"]) {
      const card = canvas.getByRole("region", { name });
      // The card's title and its link are all it holds.
      await expect(card).toHaveTextContent(new RegExp(`^${name}Open ${name}$`));
      await expect(within(card).getAllByRole("link")).toHaveLength(1);
    }
  },
});
