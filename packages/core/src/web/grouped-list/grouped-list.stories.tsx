import { expect, userEvent } from "storybook/test";
import { demo, withDemoText } from "../../../../../.storybook/demo-text.tsx";
import preview from "../../../../../.storybook/preview.tsx";
import { useText } from "../text/text.tsx";
import { GroupedList, useGroupDisclosure } from "./grouped-list.tsx";

const WEEKS = [
  { key: "this", heading: "This week", nights: ["Monday", "Tuesday"] },
  { key: "last", heading: "Last week", nights: ["Friday"] },
] as const;

/** Nights grouped by week, as a module composes the list: its own groups, items and counts. */
function NightsByWeek({ collapsible = false }: { collapsible?: boolean }) {
  const text = useText();
  const disclosure = useGroupDisclosure("");
  return (
    <nav aria-label="Nights" className="card max-w-sm p-3">
      <GroupedList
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
