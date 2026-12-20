import { MemoryRouter } from "react-router";
import { expect, within } from "storybook/test";
import preview from "../../../../../.storybook/preview.tsx";
import { DashboardCardRow, DashboardCardRows } from "./dashboard-card-rows.tsx";

function Nights() {
  return (
    <MemoryRouter>
      <div className="max-w-md">
        <DashboardCardRows>
          <DashboardCardRow to="/sleep/monday" title="Monday" detail="7 h 20 min · Dec 15">
            Restful
          </DashboardCardRow>
          <DashboardCardRow to="/sleep/tuesday" title="Tuesday" detail="6 h 45 min · Dec 16">
            Restless
          </DashboardCardRow>
        </DashboardCardRows>
      </div>
    </MemoryRouter>
  );
}

const meta = preview.meta({ title: "Core/Dashboard/DashboardCardRows", component: Nights });

const rowsOf = (canvas: HTMLElement) => within(canvas).getAllByRole("link");

/**
 * Each row leads to its item: its title, a detail line and its trailing summary, then a chevron.
 * A subtle line separates the rows.
 */
export const Default = meta.story({
  play: async ({ canvasElement }) => {
    const [monday, tuesday] = rowsOf(canvasElement);
    if (!monday || !tuesday) throw new Error("no rows");
    await expect(monday).toHaveAttribute("href", "/sleep/monday");
    await expect(monday).toHaveTextContent("Monday7 h 20 min · Dec 15Restful");
    // The chevron is the row's last element, decorative beside the row's own name.
    await expect(monday.lastElementChild?.tagName.toLowerCase()).toBe("svg");
    await expect(monday.lastElementChild).toHaveAttribute("aria-hidden", "true");
    const [first, second] = within(canvasElement).getAllByRole("listitem");
    // One line between the two rows, none after the last.
    await expect(getComputedStyle(first ?? monday).borderBottomWidth).toBe("1px");
    await expect(getComputedStyle(second ?? monday).borderBottomWidth).toBe("0px");
  },
});

/** Where the row is wide, its summary sits across from the title; the chevron stays at the end. */
export const Wide = meta.story({
  play: async ({ canvas, canvasElement }) => {
    const [monday] = rowsOf(canvasElement);
    const title = canvas.getByText("Monday");
    const summary = canvas.getByText("Restful");
    await expect(summary.getBoundingClientRect().top).toBeLessThan(
      title.getBoundingClientRect().bottom,
    );
    await expect(monday?.lastElementChild?.getBoundingClientRect().left).toBeGreaterThan(
      summary.getBoundingClientRect().right,
    );
  },
});

/** On a narrow screen the summary moves under the title, never squeezing it. */
export const Narrow = meta.story({
  globals: { viewport: { value: "mobile1" } },
  render: () => (
    <MemoryRouter>
      <div className="w-56">
        <DashboardCardRows>
          <DashboardCardRow to="/sleep/monday" title="Monday" detail="7 h 20 min · Dec 15">
            Restful
          </DashboardCardRow>
        </DashboardCardRows>
      </div>
    </MemoryRouter>
  ),
  play: async ({ canvas }) => {
    const detail = canvas.getByText("7 h 20 min · Dec 15");
    const summary = canvas.getByText("Restful");
    await expect(summary.getBoundingClientRect().top).toBeGreaterThanOrEqual(
      detail.getBoundingClientRect().bottom,
    );
  },
});

/** A measurement's row leads with its value: larger than its name, its date beside it. */
export const WithValue = meta.story({
  render: () => (
    <MemoryRouter>
      <div className="max-w-md">
        <DashboardCardRows>
          <DashboardCardRow to="/biometrics/weight" title="Weight" value="80.0 kg" detail="Dec 19">
            Trend
          </DashboardCardRow>
        </DashboardCardRows>
      </div>
    </MemoryRouter>
  ),
  play: async ({ canvas }) => {
    const title = canvas.getByText("Weight");
    const value = canvas.getByText("80.0 kg");
    const date = canvas.getByText("Dec 19");
    await expect(Number.parseFloat(getComputedStyle(value).fontSize)).toBeGreaterThan(
      Number.parseFloat(getComputedStyle(title).fontSize),
    );
    await expect(date.getBoundingClientRect().top).toBeLessThan(
      value.getBoundingClientRect().bottom,
    );
  },
});
