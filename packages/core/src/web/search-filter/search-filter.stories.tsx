import { type ChangeEvent, useId, useState } from "react";
import { expect, screen, userEvent, waitFor, within } from "storybook/test";
import { demo, withDemoText } from "../../../../../.storybook/demo-text.tsx";
import preview from "../../../../../.storybook/preview.tsx";
import { Select } from "../select/select.tsx";
import { useText } from "../text/text.tsx";
import { FiltersDisclosure, useFiltersOpen } from "./filters-disclosure.tsx";
import { NoMatch } from "./no-match.tsx";
import { ResultsCount } from "./results-count.tsx";
import { SearchField } from "./search-field.tsx";

type Quality = "any" | "restful" | "restless";

const NIGHTS: readonly { name: string; quality: Exclude<Quality, "any"> }[] = [
  { name: "Monday", quality: "restful" },
  { name: "Tuesday", quality: "restless" },
  { name: "Wednesday", quality: "restful" },
];

/**
 * A list of nights searched by name and filtered by quality, as a module composes the Core pieces:
 * the module owns the options and the matching, Core the presentation.
 */
function Nights({
  initialQuality = "any",
  tight = false,
}: {
  initialQuality?: Quality;
  /** Narrow, with a control beside Filters that leaves it just room for its bare label. */
  tight?: boolean;
}) {
  const text = useText();
  const id = useId();
  const [search, setSearch] = useState("");
  const [quality, setQuality] = useState<Quality>(initialQuality);
  const shown = NIGHTS.filter(
    (night) =>
      night.name.toLowerCase().includes(search.trim().toLowerCase()) &&
      (quality === "any" || night.quality === quality),
  );
  const count = text(demo({ key: "demo.nights.count", values: { count: shown.length } }));
  const on = quality === "any" ? 0 : 1;
  const filters = useFiltersOpen(on);
  const clearFilters = () => setQuality("any");
  return (
    <nav
      aria-label="Nights"
      className={`card flex flex-col gap-3 p-3 ${tight ? "w-60" : "max-w-sm"}`}
    >
      <div role="search" className="flex flex-col gap-2">
        <SearchField
          label={demo({ key: "demo.nights.find" })}
          value={search}
          onChange={setSearch}
        />
        <FiltersDisclosure
          on={on}
          results={count}
          onClear={clearFilters}
          state={filters}
          beside={tight && <span data-testid="beside" className="block h-8 w-32" />}
        >
          <div className="flex flex-col gap-1">
            <label htmlFor={`${id}-quality`} className="font-semibold">
              {text(demo({ key: "demo.nights.quality" }))}
            </label>
            <Select
              id={`${id}-quality`}
              value={quality}
              onChange={(event: ChangeEvent<HTMLSelectElement>) => {
                const { value } = event.target;
                setQuality(value === "restful" || value === "restless" ? value : "any");
              }}
            >
              <option value="any">{text(demo({ key: "demo.nights.anyQuality" }))}</option>
              <option value="restful">Restful</option>
              <option value="restless">Restless</option>
            </Select>
          </div>
        </FiltersDisclosure>
      </div>
      <ResultsCount onClearFilters={on > 0 && !filters.inline ? clearFilters : undefined}>
        {count}
      </ResultsCount>
      {shown.length === 0 ? (
        <NoMatch
          message={text(demo({ key: "demo.nights.noMatch" }))}
          onClear={() => {
            setSearch("");
            clearFilters();
          }}
        />
      ) : (
        <ul>
          {shown.map(({ name }) => (
            <li key={name}>{name}</li>
          ))}
        </ul>
      )}
    </nav>
  );
}

const meta = preview.meta({
  title: "Core/Search and filter",
  component: Nights,
  decorators: [withDemoText],
});

type Canvas = ReturnType<typeof within>;
const listed = (canvas: Canvas) =>
  canvas.queryAllByRole("listitem").map((item: HTMLElement) => item.textContent);

/**
 * Nothing narrowed: every night, the count, and no clear action anywhere, since there is nothing
 * to clear.
 */
export const Unfiltered = meta.story({
  play: async ({ canvas }) => {
    await expect(canvas.getByRole("status")).toHaveTextContent("3 nights");
    await expect(listed(canvas)).toEqual(["Monday", "Tuesday", "Wednesday"]);
    await expect(canvas.queryByRole("button", { name: "Clear search" })).toBeNull();
    await expect(canvas.queryByRole("button", { name: "Clear filters" })).toBeNull();
    const filters = canvas.getByRole("button", { name: "Filters" });
    await expect(filters).toHaveAttribute("aria-expanded", "false");
    await expect(filters).toHaveTextContent(/^Filters$/);
    await expect(filters).not.toHaveAccessibleDescription();
  },
});

/**
 * Results update as the user types. The clear icon inside the field clears it and leaves focus in
 * it, ready for another search.
 */
export const SearchClearedFromInside = meta.story({
  play: async ({ canvas }) => {
    const search = canvas.getByRole("searchbox", { name: "Find a night" });
    await userEvent.type(search, "tue");
    await expect(listed(canvas)).toEqual(["Tuesday"]);
    await expect(canvas.getByRole("status")).toHaveTextContent("1 night");
    const clear = canvas.getByRole("button", { name: "Clear search" });
    // Inside the field: its box lies within the field's box.
    const field = search.getBoundingClientRect();
    const icon = clear.getBoundingClientRect();
    await expect(icon.left).toBeGreaterThanOrEqual(field.left);
    await expect(icon.right).toBeLessThanOrEqual(field.right);
    await userEvent.click(clear);
    await expect(search).toHaveValue("");
    await expect(search).toHaveFocus();
    await expect(listed(canvas)).toEqual(["Monday", "Tuesday", "Wednesday"]);
    await expect(canvas.queryByRole("button", { name: "Clear search" })).toBeNull();
  },
});

/** Esc in the field clears the search too, as a native search field does. */
export const SearchClearedWithEscape = meta.story({
  play: async ({ canvas }) => {
    const search = canvas.getByRole("searchbox", { name: "Find a night" });
    await userEvent.type(search, "mon{Escape}");
    await expect(search).toHaveValue("");
    await expect(listed(canvas)).toEqual(["Monday", "Tuesday", "Wednesday"]);
  },
});

/**
 * Wide: Filters opens inline, beside the list. With a filter on, the control reads Filters (1),
 * its description saying what the count is, and it keeps its place. While open, the one quiet
 * Clear filters sits at the top of the filters, in a place kept for it, so nothing moves as it
 * comes; closed again, it sits by the count, and clears them, keeping the search.
 */
export const FiltersInlineWhenWide = meta.story({
  play: async ({ canvas }) => {
    await userEvent.type(canvas.getByRole("searchbox", { name: "Find a night" }), "day");
    const filters = canvas.getByRole("button", { name: "Filters" });
    await userEvent.click(filters);
    await expect(filters).toHaveAttribute("aria-expanded", "true");
    await expect(screen.queryByRole("dialog")).toBeNull();
    const before = filters.getBoundingClientRect();
    const quality = canvas.getByRole("combobox", { name: "Quality" });
    const qualityBefore = quality.getBoundingClientRect();
    const countBefore = canvas.getByRole("status").getBoundingClientRect();
    await userEvent.selectOptions(quality, "Restful");
    await expect(listed(canvas)).toEqual(["Monday", "Wednesday"]);
    const [clear, ...more] = canvas.getAllByRole("button", { name: "Clear filters" });
    await expect(more).toEqual([]);
    await expect(clear?.getBoundingClientRect().bottom).toBeLessThanOrEqual(
      quality.getBoundingClientRect().top,
    );
    await expect(quality.getBoundingClientRect().top).toBe(qualityBefore.top);
    await expect(canvas.getByRole("status").getBoundingClientRect().height).toBe(
      countBefore.height,
    );
    await expect(filters).toHaveTextContent(/^Filters\s*\(1\)$/);
    await expect(filters).toHaveAccessibleName("Filters");
    await expect(filters).toHaveAccessibleDescription("1 filter on");
    await expect(canvas.queryByText("1 filter on")).not.toBeVisible();
    const after = filters.getBoundingClientRect();
    await expect([after.top, after.right]).toEqual([before.top, before.right]);
    await userEvent.click(filters);
    await expect(filters).toHaveAttribute("aria-expanded", "false");
    await expect(canvas.queryByRole("combobox", { name: "Quality" })).toBeNull();
    await expect(filters).toHaveAccessibleDescription("1 filter on");
    await expect(canvas.getAllByRole("button", { name: "Clear filters" })).toHaveLength(1);
    await userEvent.click(canvas.getByRole("button", { name: "Clear filters" }));
    await expect(listed(canvas)).toEqual(["Monday", "Tuesday", "Wednesday"]);
    await expect(canvas.getByRole("searchbox", { name: "Find a night" })).toHaveValue("day");
    await expect(filters).not.toHaveAccessibleDescription();
    await expect(canvas.queryByRole("button", { name: "Clear filters" })).toBeNull();
  },
});

/** Opened filtered, the filters are on show, so what narrows the list is in sight. */
export const OpensFiltered = meta.story({
  args: { initialQuality: "restless" },
  play: async ({ canvas }) => {
    await expect(canvas.getByRole("button", { name: "Filters" })).toHaveAttribute(
      "aria-expanded",
      "true",
    );
    await expect(canvas.getByRole("combobox", { name: "Quality" })).toHaveValue("restless");
    await expect(listed(canvas)).toEqual(["Tuesday"]);
  },
});

/**
 * Narrow: Filters opens a sheet over the list. Choosing narrows the list behind it, as inline; the
 * quiet Clear filters sits at the top of the filters, the footer says how many they leave, and Show
 * results closes it.
 */
export const FiltersInASheetWhenNarrow = meta.story({
  globals: { viewport: { value: "mobile1" } },
  play: async ({ canvas }) => {
    // From the count to the list: Clear filters coming beside the count doesn't move the list.
    const gap = () =>
      (canvas.getAllByRole("listitem")[0]?.getBoundingClientRect().top ?? 0) -
      canvas.getByRole("status").getBoundingClientRect().top;
    const gapBefore = gap();
    await userEvent.click(canvas.getByRole("button", { name: "Filters" }));
    const sheet = within(await screen.findByRole("dialog", { name: "Filters" }));
    await expect(sheet.queryByRole("button", { name: "Clear filters" })).toBeNull();
    const quality = sheet.getByRole("combobox", { name: "Quality" });
    await userEvent.selectOptions(quality, "Restless");
    await expect(sheet.getByText("1 night")).toBeVisible();
    const [clear, ...more] = sheet.getAllByRole("button", { name: "Clear filters" });
    await expect(more).toEqual([]);
    await expect(clear?.getBoundingClientRect().bottom).toBeLessThanOrEqual(
      quality.getBoundingClientRect().top,
    );
    await userEvent.click(sheet.getByRole("button", { name: "Clear filters" }));
    await expect(sheet.getByText("3 nights")).toBeVisible();
    await userEvent.selectOptions(sheet.getByRole("combobox", { name: "Quality" }), "Restful");
    await userEvent.click(sheet.getByRole("button", { name: "Show results" }));
    await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
    await expect(listed(canvas)).toEqual(["Monday", "Wednesday"]);
    const filters = canvas.getByRole("button", { name: "Filters" });
    await expect(filters).toHaveTextContent(/^Filters\s*\(1\)$/);
    await expect(filters).toHaveAccessibleDescription("1 filter on");
    await expect(filters).toHaveFocus();
    await expect(canvas.getByRole("button", { name: "Clear filters" })).toBeVisible();
    await expect(gap()).toBe(gapBefore);
  },
});

/** Narrow and opened filtered: the sheet waits to be asked for; the count says filters are on. */
export const NarrowOpensFilteredClosed = meta.story({
  globals: { viewport: { value: "mobile1" } },
  args: { initialQuality: "restless" },
  play: async ({ canvas }) => {
    await expect(screen.queryByRole("dialog")).toBeNull();
    await expect(canvas.getByRole("button", { name: "Filters" })).toHaveAccessibleDescription(
      "1 filter on",
    );
    await expect(listed(canvas)).toEqual(["Tuesday"]);
  },
});

/** Nothing matches: the list says so and offers one reset of search and filters together. */
export const NoMatchRecovery = meta.story({
  args: { initialQuality: "restless" },
  play: async ({ canvas }) => {
    await userEvent.type(canvas.getByRole("searchbox", { name: "Find a night" }), "mon");
    await expect(canvas.getByText("No nights match your search and filters.")).toBeVisible();
    await expect(canvas.getByRole("status")).toHaveTextContent("0 nights");
    await userEvent.click(canvas.getByRole("button", { name: "Clear search and filters" }));
    await expect(listed(canvas)).toEqual(["Monday", "Tuesday", "Wednesday"]);
    await expect(canvas.getByRole("searchbox", { name: "Find a night" })).toHaveValue("");
    await expect(canvas.queryByRole("button", { name: "Clear search and filters" })).toBeNull();
  },
});

/**
 * Where the row is too tight for Filters and its count beside another control, Filters takes its
 * own row whether or not filters are on: the width decides, never the count.
 */
export const RowDecidedByWidth = meta.story({
  args: { tight: true },
  play: async ({ canvas }) => {
    const filters = canvas.getByRole("button", { name: "Filters" });
    const before = filters.getBoundingClientRect();
    await userEvent.click(filters);
    await userEvent.selectOptions(canvas.getByRole("combobox", { name: "Quality" }), "Restful");
    await expect(filters).toHaveTextContent(/^Filters\s*\(1\)$/);
    const after = filters.getBoundingClientRect();
    await expect([after.top, after.right]).toEqual([before.top, before.right]);
  },
});
