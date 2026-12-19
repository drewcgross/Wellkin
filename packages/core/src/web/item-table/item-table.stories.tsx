import { createMemoryRouter, RouterProvider, useParams } from "react-router";
import { expect, userEvent, within } from "storybook/test";
import { demo, withDemoText } from "../../../../../.storybook/demo-text.tsx";
import preview from "../../../../../.storybook/preview.tsx";
import { ActionMenu } from "../action-menu/action-menu.tsx";
import { Identifier } from "../identifier/identifier.tsx";
import { ItemRow, ItemTable, NarrowPlace } from "./item-table.tsx";

const NIGHTS = [
  {
    id: "mon",
    night: "Monday",
    note: "Woke once around three, back asleep quickly.",
    quality: "Restful",
  },
  { id: "tue", night: "Tuesday", note: "Late dinner.", quality: "Restless" },
];

/** The nights as a table; `menus` gives each a ⋯ menu, otherwise each row shows a chevron. */
function Nights({ menus }: { menus: boolean }) {
  return (
    <ItemTable
      caption={demo({ key: "demo.nights.list" })}
      nameHeading={demo({ key: "demo.nights.night" })}
      columns={[
        { heading: demo({ key: "demo.nights.note" }), narrow: NarrowPlace.Under },
        { heading: demo({ key: "demo.nights.quality" }), fit: true },
      ]}
    >
      {NIGHTS.map(({ id, night, note, quality }) => (
        <ItemRow
          key={id}
          to={`/nights/${id}`}
          name={night}
          // A restless night stands out, as the quality cell says in words.
          marked={quality === "Restless"}
          details={<Identifier>{`sleep.nights.${id}`}</Identifier>}
          cells={[
            note,
            <span key="quality" className="whitespace-nowrap">
              {quality}
            </span>,
          ]}
          menu={
            menus && (
              <ActionMenu
                label={demo({ key: "demo.nights.actions", values: { night } })}
                items={[{ label: demo({ key: "demo.nights.rename" }), onSelect: () => {} }]}
              />
            )
          }
        />
      ))}
    </ItemTable>
  );
}

function Night() {
  return <h1>Night {useParams().night}</h1>;
}

/** `width`: the room the page gives the table. */
function Routed({ width, menus = false }: { width?: number; menus?: boolean }) {
  const router = createMemoryRouter(
    [
      { path: "/nights", element: <Nights menus={menus} /> },
      { path: "/nights/:night", element: <Night /> },
    ],
    { initialEntries: ["/nights"] },
  );
  return (
    <div style={{ width }}>
      <RouterProvider router={router} />
    </div>
  );
}

const meta = preview.meta({
  title: "Core/ItemTable",
  component: Routed,
  decorators: [withDemoText],
});

/** Wide: a column each, the name with its identifier first; anywhere on a row opens its item. */
export const Default = meta.story({
  args: { width: 800 },
  play: async ({ canvas }) => {
    const table = canvas.getByRole("table", { name: "Nights you recorded" });
    await expect(
      within(table)
        .getAllByRole("columnheader")
        .map((heading) => heading.textContent),
    ).toEqual(["Night", "Note", "Quality"]);
    const tint = (night: RegExp) =>
      getComputedStyle(within(table).getByRole("row", { name: night })).backgroundColor;
    await expect(tint(/Tuesday/)).not.toBe(tint(/Monday/));
    const monday = within(table).getByRole("row", { name: /Monday/ });
    await expect(within(monday).getByRole("rowheader")).toHaveTextContent("Mondaysleep.nights.mon");
    await expect(within(monday).getAllByRole("cell")[0]).toHaveTextContent("Woke once");

    // The far end of the row, its chevron, well away from the name, is still the name's link.
    const row = monday.getBoundingClientRect();
    const link = within(monday).getByRole("link", { name: "Monday" });
    await expect(document.elementFromPoint(row.right - 10, row.top + row.height / 2)).toBe(link);
    await userEvent.click(link);
    await expect(await canvas.findByRole("heading", { name: "Night mon" })).toBeVisible();
  },
});

/** With a ⋯ menu on each row, the menu opens without opening the row's item. */
export const WithMenus = meta.story({
  args: { width: 800, menus: true },
  play: async ({ canvas }) => {
    await userEvent.click(canvas.getByRole("button", { name: "Actions for Tuesday" }));
    await expect(within(document.body).getByRole("menuitem", { name: "Rename" })).toBeVisible();
    await expect(canvas.getByRole("table", { name: "Nights you recorded" })).toBeVisible();
    await userEvent.keyboard("{Escape}");
  },
});

/**
 * Narrow: each row reflows rather than squeezing its columns. The quality stays beside the name,
 * the longer note moves under it, and nothing runs off the side. It is still a table of rows.
 */
export const Narrow = meta.story({
  args: { width: 320, menus: true },
  play: async ({ canvas }) => {
    const table = canvas.getByRole("table", { name: "Nights you recorded" });
    // The headings are out of sight but still name each cell for assistive technology.
    const headings = within(table).getAllByRole("columnheader");
    await expect(headings).toHaveLength(3);
    const firstRow = within(table).getAllByRole("row")[1]?.getBoundingClientRect().top ?? 0;
    await expect(firstRow - table.getBoundingClientRect().top).toBeLessThan(2);
    const monday = within(table).getByRole("row", { name: /Monday/ });
    const name = within(monday).getByRole("link", { name: "Monday" }).getBoundingClientRect();
    const note = within(monday)
      .getByText(/Woke once/)
      .getBoundingClientRect();
    const quality = within(monday).getByText("Restful").getBoundingClientRect();
    await expect(note.top).toBeGreaterThan(name.bottom);
    await expect(quality.top).toBeLessThan(name.bottom);
    await expect(quality.left).toBeGreaterThan(name.right);
    // Every row's content, its ⋯ menu included, stays inside the table's card.
    const card = table.parentElement?.getBoundingClientRect().right ?? 0;
    await expect(card).toBeLessThanOrEqual(320);
    for (const button of within(table).getAllByRole("button")) {
      await expect(button.getBoundingClientRect().right).toBeLessThanOrEqual(card);
    }
    await expect(within(monday).getByRole("button", { name: "Actions for Monday" })).toBeVisible();
  },
});
