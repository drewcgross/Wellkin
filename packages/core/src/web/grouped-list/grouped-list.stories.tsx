import { expect, userEvent } from "storybook/test";
import { demo, withDemoText } from "../../../../../.storybook/demo-text.tsx";
import preview from "../../../../../.storybook/preview.tsx";
import { useText } from "../text/text.tsx";
import { GroupedList, useGroupDisclosure } from "./grouped-list.tsx";

const WEEKS = [
  { key: "this", heading: "This week", nights: ["Monday", "Tuesday"] },
  { key: "last", heading: "Last week", nights: ["Friday"] },
] as const;

const isThisWeek = (key: string) => key === "this";

/** Nights grouped by week, as a module composes the list: its own groups, items and counts. */
function NightsByWeek({
  collapsible = false,
  inPanel = false,
  search = "",
}: {
  collapsible?: boolean;
  inPanel?: boolean;
  search?: string;
}) {
  const text = useText();
  const disclosure = useGroupDisclosure(search, inPanel ? isThisWeek : undefined);
  return (
    <nav aria-label="Nights" className="card max-w-sm p-3">
      <GroupedList
        inPanel={inPanel}
        disclosure={collapsible ? disclosure : undefined}
        groups={WEEKS.map(({ key, heading, nights }) => ({
          key,
          heading,
          count: nights.length,
          countLabel: text(demo({ key: "demo.nights.count", values: { count: nights.length } })),
          children: nights.map((night) => (
            <li key={night} className="px-3 py-2">
              {night}
            </li>
          )),
        }))}
      />
    </nav>
  );
}

const meta = preview.meta({
  title: "Core/Grouped list",
  component: NightsByWeek,
  decorators: [withDemoText],
});

/** Each heading names its group, with how many it holds beside it, said in full to a screen reader. */
export const Grouped = meta.story({
  play: async ({ canvas }) => {
    const thisWeek = canvas.getByRole("region", { name: "This week" });
    await expect(canvas.getByRole("heading", { level: 2, name: "This week" })).toHaveTextContent(
      /^This week$/,
    );
    await expect(thisWeek).toHaveTextContent("2");
    await expect(thisWeek).toHaveTextContent("2 nights");
    await expect(canvas.queryByRole("button")).toBeNull();
  },
});

/** Collapsible: each heading opens and closes its group, all open at first. */
export const Collapsible = meta.story({
  args: { collapsible: true },
  play: async ({ canvas }) => {
    const thisWeek = canvas.getByRole("button", { name: "This week" });
    await expect(thisWeek).toHaveAttribute("aria-expanded", "true");
    await expect(thisWeek).toHaveAccessibleDescription("2 nights");
    await userEvent.click(thisWeek);
    await expect(thisWeek).toHaveAttribute("aria-expanded", "false");
    await expect(canvas.queryByText("Monday")).not.toBeVisible();
    await expect(canvas.getByText("Friday")).toBeVisible();
  },
});

/** In a panel: a rule above each group, h3 headings whose whole line opens them, the first open. */
export const InPanel = meta.story({
  args: { collapsible: true, inPanel: true },
  play: async ({ canvas }) => {
    const lastWeek = canvas.getByRole("button", { name: "Last week" });
    await expect(canvas.getByRole("heading", { level: 3, name: "Last week" })).toBeVisible();
    await expect(canvas.getByText("Monday")).toBeVisible();
    await expect(lastWeek).toHaveAttribute("aria-expanded", "false");

    // Far from the heading's words, on its line.
    const { left, top, width, height } = lastWeek.getBoundingClientRect();
    const at = document.elementFromPoint(left + width + 100, top + height / 2);
    await expect(at).toBe(lastWeek);
    await userEvent.click(lastWeek);
    await expect(canvas.getByText("Friday")).toBeVisible();
  },
});

/** A search opens every group, those closed at first too. */
export const InPanelSearched = meta.story({
  args: { collapsible: true, inPanel: true, search: "fri" },
  play: async ({ canvas }) => {
    await expect(canvas.getByRole("button", { name: "Last week" })).toHaveAttribute(
      "aria-expanded",
      "true",
    );
    await userEvent.click(canvas.getByRole("button", { name: "Last week" }));
    await expect(canvas.queryByText("Friday")).not.toBeVisible();
  },
});
