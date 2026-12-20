import { MemoryRouter } from "react-router";
import { expect, within } from "storybook/test";
import { demo, withDemoText } from "../../../../../.storybook/demo-text.tsx";
import preview from "../../../../../.storybook/preview.tsx";
import { TextLink } from "../link/text-link.tsx";
import { Dashboard, DashboardCards, DashboardSection } from "./dashboard-layout.tsx";

const NIGHTS = [
  { night: "Monday", slept: "7 h 20 min" },
  { night: "Tuesday", slept: "6 h 45 min" },
  { night: "Wednesday", slept: "8 h 5 min" },
];

function SleepDashboard({ columns }: { columns: 2 | 3 }) {
  return (
    <MemoryRouter>
      <Dashboard>
        <DashboardSection
          heading={demo({ key: "demo.nights.recent" })}
          aside={
            <TextLink to="/nights" chevron>
              View all nights
            </TextLink>
          }
        >
          <DashboardCards columns={columns}>
            {NIGHTS.map(({ night, slept }) => (
              <li key={night} className="card flex flex-col gap-1 p-4">
                <h3 className="text-lg">{night}</h3>
                <p className="text-2xl font-bold">{slept}</p>
              </li>
            ))}
          </DashboardCards>
        </DashboardSection>
      </Dashboard>
    </MemoryRouter>
  );
}

const meta = preview.meta({
  title: "Core/Dashboard",
  component: SleepDashboard,
  args: { columns: 3 },
  decorators: [withDemoText],
});

const cardTops = (canvas: HTMLElement) =>
  new Set(
    within(canvas)
      .getAllByRole("listitem")
      .map((card) => card.getBoundingClientRect().top),
  );

/** A section's heading with its way in beside it, then its cards in a row. */
export const ThreeColumns = meta.story({
  play: async ({ canvas, canvasElement }) => {
    const section = canvas.getByRole("region", { name: "Recent nights" });
    const heading = within(section).getByRole("heading", { level: 2, name: "Recent nights" });
    const link = within(section).getByRole("link", { name: "View all nights" });
    await expect(link.getBoundingClientRect().top).toBeLessThan(
      heading.getBoundingClientRect().bottom,
    );
    await expect(cardTops(canvasElement).size).toBe(1);
  },
});

/** Two to a row, for cards that hold a chart. */
export const TwoColumns = meta.story({
  args: { columns: 2 },
  play: async ({ canvasElement }) => {
    await expect(cardTops(canvasElement).size).toBe(2);
  },
});

/** On a narrow screen the cards stack in the same order. */
export const Narrow = meta.story({
  globals: { viewport: { value: "mobile1" } },
  play: async ({ canvas, canvasElement }) => {
    await expect(cardTops(canvasElement).size).toBe(3);
    const [first, , last] = canvas.getAllByRole("listitem");
    await expect(within(first ?? canvasElement).getByText("Monday")).toBeVisible();
    await expect(within(last ?? canvasElement).getByText("Wednesday")).toBeVisible();
  },
});

/** A dashboard whose cards are the page, as Home's are: no section around them, still in a row. */
export const WithoutSection = meta.story({
  render: () => (
    <Dashboard>
      <DashboardCards columns={3}>
        {NIGHTS.map(({ night, slept }) => (
          <li key={night} className="card p-4">
            {`${night}: ${slept}`}
          </li>
        ))}
      </DashboardCards>
    </Dashboard>
  ),
  play: async ({ canvasElement }) => {
    await expect(cardTops(canvasElement).size).toBe(1);
  },
});
