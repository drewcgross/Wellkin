import { useState } from "react";
import { createMemoryRouter, NavLink, RouterProvider, useParams } from "react-router";
import { expect, userEvent, within } from "storybook/test";
import { demo, withDemoText } from "../../../../../.storybook/demo-text.tsx";
import preview from "../../../../../.storybook/preview.tsx";
import { ListDetailLayout } from "./list-detail-layout.tsx";

const NIGHTS = ["Monday", "Tuesday", "Wednesday"];

/** A searchable list of nights; the search is the list's own state, to show it survives. */
function NightList() {
  const [search, setSearch] = useState("");
  return (
    <nav aria-label="Nights" className="card flex flex-col gap-2 p-3">
      <label className="flex flex-col gap-1">
        Find a night
        <input
          className="border-border-strong rounded-lg border px-3"
          value={search}
          onChange={(event) => setSearch(event.target.value)}
        />
      </label>
      <ul>
        {NIGHTS.filter((night) => night.toLowerCase().includes(search.toLowerCase())).map(
          (night) => (
            <li key={night}>
              <NavLink to={`/nights/${night}`}>{night}</NavLink>
            </li>
          ),
        )}
      </ul>
    </nav>
  );
}

function NightsPage() {
  const night = useParams().night;
  return (
    <ListDetailLayout
      heading={demo({ key: "demo.tabs.nights" })}
      back={{ to: "/nights", label: demo({ key: "demo.nights.backToList" }) }}
      list={<NightList />}
      placeholder={<p>Choose a night to see it.</p>}
      detail={night && <h3 className="text-2xl">{night}</h3>}
    />
  );
}

function Routed({ path = "/nights" }: { path?: string }) {
  const router = createMemoryRouter([{ path: "/nights/:night?", element: <NightsPage /> }], {
    initialEntries: [path],
  });
  return <RouterProvider router={router} />;
}

const meta = preview.meta({
  title: "Core/ListDetailLayout",
  component: Routed,
  decorators: [withDemoText],
});

/** Wide, with no item chosen: the list, and beside it what choosing one shows. Nothing chosen. */
export const NothingChosen = meta.story({
  play: async ({ canvas }) => {
    await expect(canvas.getByRole("heading", { level: 2, name: "Nights" })).toBeInTheDocument();
    const list = canvas.getByRole("navigation", { name: "Nights" });
    const placeholder = canvas.getByText("Choose a night to see it.");
    await expect(placeholder).toBeVisible();
    await expect(list.getBoundingClientRect().right).toBeLessThanOrEqual(
      placeholder.getBoundingClientRect().left,
    );
    await expect(within(list).queryByRole("link", { current: "page" })).toBeNull();
  },
});

/** Wide: choosing an item shows it beside the list, which keeps its search. No way back needed. */
export const ChoosingAnItem = meta.story({
  play: async ({ canvas }) => {
    const list = canvas.getByRole("navigation", { name: "Nights" });
    await userEvent.type(within(list).getByRole("textbox", { name: "Find a night" }), "tue");
    await userEvent.click(within(list).getByRole("link", { name: "Tuesday" }));
    await expect(await canvas.findByRole("heading", { name: "Tuesday" })).toBeVisible();
    await expect(list).toBeVisible();
    await expect(within(list).getByRole("textbox", { name: "Find a night" })).toHaveValue("tue");
    // Hidden, so no role query finds it.
    await expect(canvas.queryByRole("link", { name: "All nights" })).toBeNull();
  },
});

/** Narrow: the list alone, until an item is chosen. */
export const NarrowList = meta.story({
  globals: { viewport: { value: "mobile1" } },
  play: async ({ canvas }) => {
    await expect(canvas.getByRole("navigation", { name: "Nights" })).toBeVisible();
    await expect(canvas.getByText("Choose a night to see it.")).not.toBeVisible();
  },
});

/** Narrow: the item takes the list's turn, with a way back that finds the list as it was. */
export const NarrowTakingTurns = meta.story({
  globals: { viewport: { value: "mobile1" } },
  play: async ({ canvas }) => {
    const list = canvas.getByRole("navigation", { name: "Nights" });
    await userEvent.type(within(list).getByRole("textbox", { name: "Find a night" }), "day");
    await userEvent.click(within(list).getByRole("link", { name: "Monday" }));
    await expect(await canvas.findByRole("heading", { name: "Monday" })).toBeVisible();
    await expect(list).not.toBeVisible();
    await userEvent.click(canvas.getByRole("link", { name: "All nights" }));
    await expect(list).toBeVisible();
    await expect(within(list).getByRole("textbox", { name: "Find a night" })).toHaveValue("day");
  },
});
