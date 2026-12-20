import { lazy, useState } from "react";
import { expect, userEvent, within } from "storybook/test";
import preview from "../../../../../.storybook/preview.tsx";
import { DashboardCardEmpty, DashboardCardFrame } from "./dashboard-card.tsx";

/** A failed capability read as a card's query throws it: a `FailedResult` carrying the code. */
function failedRead(code: string) {
  return Object.assign(new Error(`${code} failure`), { failure: { code, message: "" } });
}

function Throws({ error }: { error: Error }): never {
  throw error;
}

const Forever = lazy(() => new Promise<never>(() => {}));

const meta = preview.meta({
  title: "Core/Dashboard/DashboardCardFrame",
  component: DashboardCardFrame,
  args: { title: "Sleep", children: <p>Slept 7h 40m</p> },
});

// The card's content under its title, in a labelled region.
export const Default = meta.story({
  play: async ({ canvas }) => {
    const card = canvas.getByRole("region", { name: "Sleep" });
    await expect(card.querySelector("h2")).toHaveTextContent("Sleep");
    await expect(card).toHaveTextContent("Slept 7h 40m");
  },
});

// A card summarising a collection: an ordinary heading, with its View all link beside it.
export const ViewAll = meta.story({
  args: {
    aside: <a href="/sleep">View all nights</a>,
  },
  play: async ({ canvas }) => {
    const card = canvas.getByRole("region", { name: "Sleep" });
    const heading = within(card).getByRole("heading", { level: 2, name: "Sleep" });
    await expect(within(heading).queryByRole("link")).toBeNull();
    const link = within(card).getByRole("link", { name: "View all nights" });
    await expect(link.getBoundingClientRect().top).toBeLessThan(
      heading.getBoundingClientRect().bottom,
    );
  },
});

// A card sizes to its content: beside a taller card in a row, it keeps its own height.
export const SizesToContent = meta.story({
  render: () => (
    <ul className="grid grid-cols-2 gap-3">
      <li>
        <DashboardCardFrame title="Sleep">
          <p>Slept 7h 40m</p>
        </DashboardCardFrame>
      </li>
      <li>
        <DashboardCardFrame title="Steps">
          <p className="h-96">9,412 steps</p>
        </DashboardCardFrame>
      </li>
    </ul>
  ),
  play: async ({ canvas }) => {
    const sleep = canvas.getByRole("region", { name: "Sleep" }).getBoundingClientRect();
    const steps = canvas.getByRole("region", { name: "Steps" }).getBoundingClientRect();
    await expect(sleep.height).toBeLessThan(steps.height / 2);
  },
});

// The module has nothing to summarise yet: core's empty state with the module's pointer.
export const Empty = meta.story({
  args: { children: <DashboardCardEmpty>Log a night to see it here.</DashboardCardEmpty> },
  play: async ({ canvas }) => {
    await expect(
      canvas.getByRole("region", { name: "Sleep" }).querySelector("p"),
    ).toHaveTextContent("Log a night to see it here.");
  },
});

// Still loading after 300ms: a spinner inside the card; the title stays.
export const Loading = meta.story({
  args: { children: <Forever /> },
  play: async ({ canvas }) => {
    const card = canvas.getByRole("region", { name: "Sleep" });
    await expect(await canvas.findByRole("status", { name: "Loading" })).toBeVisible();
    await expect(card.querySelector("h2")).toHaveTextContent("Sleep");
  },
});

// The module is dark: unavailable, icon plus text, and nothing to retry.
export const Unavailable = meta.story({
  args: { children: <Throws error={failedRead("unavailable")} /> },
  play: async ({ canvas }) => {
    const card = canvas.getByRole("region", { name: "Sleep" });
    await expect(card).toHaveTextContent("Unavailable right now. Your data is safe.");
    await expect(card.querySelector("svg")).toHaveAttribute("aria-hidden", "true");
    await expect(canvas.queryByRole("button")).toBeNull();
  },
});

function FailsOnce({ onRetry }: { onRetry: () => void }) {
  const [failed, setFailed] = useState(false);
  return (
    <DashboardCardFrame
      title="Sleep"
      onReset={() => {
        setFailed(true);
        onRetry();
      }}
    >
      {failed ? <p>Slept 7h 40m</p> : <Throws error={failedRead("internal")} />}
    </DashboardCardFrame>
  );
}

// Any other failure: an error state whose Try again resets the card's queries and re-renders.
export const ErrorThenRetry = meta.story({
  name: "Error + retry",
  render: () => <FailsOnce onRetry={() => {}} />,
  play: async ({ canvas }) => {
    const card = canvas.getByRole("region", { name: "Sleep" });
    await expect(card).toHaveTextContent("Couldn't load this. Your data is safe.");
    await userEvent.click(canvas.getByRole("button", { name: "Try again" }));
    await expect(await canvas.findByText("Slept 7h 40m")).toBeVisible();
    await expect(canvas.queryByRole("button", { name: "Try again" })).toBeNull();
  },
});

// A card that crashes while rendering is contained: its siblings still show.
export const ContainsACrash = meta.story({
  render: () => (
    <div className="flex flex-col gap-4">
      <DashboardCardFrame title="Sleep">
        <Throws error={new TypeError("x is undefined")} />
      </DashboardCardFrame>
      <DashboardCardFrame title="Steps">
        <p>9,412 steps</p>
      </DashboardCardFrame>
    </div>
  ),
  play: async ({ canvas }) => {
    await expect(canvas.getByRole("region", { name: "Sleep" })).toHaveTextContent(
      "Couldn't load this.",
    );
    await expect(canvas.getByRole("region", { name: "Steps" })).toHaveTextContent("9,412 steps");
  },
});
