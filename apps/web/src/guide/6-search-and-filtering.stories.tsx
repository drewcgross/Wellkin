// UI_COMPOSITION_BEHAVIOUR.md section 6, Search and filtering, illustrated for the companion in
// docs/reference/ui-composition. Each story is one image: its play leaves the screen as shot.
import { Button } from "@wellkin/core/web";
import { expect, screen, userEvent, waitFor, within } from "storybook/test";
import preview from "../../../../.storybook/preview.tsx";
import { LAZY_LOAD_TIMEOUT_MS } from "../../../../.storybook/lazy-load.ts";
import { frameHandlers } from "../frame/app-frame.fixtures.tsx";
import { measurementHandlers } from "./biometrics.fixtures.ts";
import { drawn } from "./drawn.fixtures.tsx";
import { GuideApp } from "./guide.fixtures.tsx";

const meta = preview.meta({
  title: "Guide/6 Interaction patterns/Search and filtering",
  component: GuideApp,
  parameters: { layout: "fullscreen" },
  // The list alone, so a narrow screen shows it too.
  args: { path: "/biometrics/measurements" },
  beforeEach: ({ msw }) => {
    // First match wins: Ada's readings answer before the frame's empty Biometrics.
    msw.use(...measurementHandlers(), ...frameHandlers());
  },
});

/** The Measurements list, once the app has drawn it. */
const measurementsList = async (canvas: ReturnType<typeof within>) =>
  within(
    await canvas.findByRole(
      "navigation",
      { name: "Measurements" },
      { timeout: LAZY_LOAD_TIMEOUT_MS },
    ),
  );
type List = Awaited<ReturnType<typeof measurementsList>>;

/** Every measurement searched for `search`, if any, with Filters opened. Returns Filters. */
async function searchAndOpenFilters(list: List, search: string) {
  await userEvent.click(list.getByRole("button", { name: "All" }));
  if (search !== "") {
    await userEvent.type(list.getByRole("searchbox", { name: "Find a measurement" }), search);
  }
  const filters = list.getByRole("button", { name: "Filters" });
  await userEvent.click(filters);
  return filters;
}

/** The open Filters sheet on a narrow screen, or none: on a wide one Filters opens inline. */
const filtersSheet = () => screen.queryByRole("dialog", { name: "Filters" });

/**
 * Every measurement searched for `search`, if any, and narrowed to Body circumference behind Filters, which
 * is then closed again: inline on a wide screen, a sheet on a narrow one. Returns the Filters button.
 */
async function searchBodyCircumference(list: List, search: string) {
  const filters = await searchAndOpenFilters(list, search);
  const sheet = filtersSheet();
  await userEvent.selectOptions(
    (sheet === null ? list : within(sheet)).getByRole("combobox", { name: "Category" }),
    "Body circumference",
  );
  if (sheet === null) await userEvent.click(filters);
  else {
    await userEvent.click(within(sheet).getByRole("button", { name: "Show results" }));
    await waitFor(() => expect(filtersSheet()).toBeNull());
  }
  // The shot shows the list, not where focus was left.
  filters.blur();
  return filters;
}

/** The names of the measurements listed. */
const listed = (list: List) =>
  list.queryAllByRole("link").flatMap((link) => link.querySelector("span")?.textContent ?? []);

/**
 * Biometrics Measurements searched for "arm" in Body circumference: search and Recorded or All sit
 * above the list, the results already updated as Ada typed, with a clear icon inside the search
 * box; the category sits behind Filters, which, closed, reads Filters (1); a quiet Clear
 * filters sits by the count.
 */
export const Correct = meta.story({
  play: async ({ canvas }) => {
    const list = await measurementsList(canvas);
    const filters = await searchBodyCircumference(list, "arm");
    await expect(list.getByRole("button", { name: "All" })).toHaveAttribute("aria-pressed", "true");
    await expect(filters).toHaveAttribute("aria-expanded", "false");
    await expect(filters).toHaveAccessibleDescription("1 filter on");
    await expect(list.getByRole("button", { name: "Clear search" })).toBeVisible();
    await expect(list.getByRole("button", { name: "Clear filters" })).toBeVisible();
    // No full-width reset above the list: that is only for when nothing matches.
    await expect(list.queryByRole("button", { name: "Clear search and filters" })).toBeNull();
    await expect(listed(list)).toEqual(["Upper arm", "Forearm"]);
  },
});

/**
 * Narrow, Filters opens as a sheet over the list: Ada has chosen Body circumference, and the
 * sheet says how many measurements that leaves, with Show results and Clear filters.
 */
export const CorrectFiltersSheet = meta.story({
  globals: { viewport: { value: "mobile1" } },
  play: async ({ canvas }) => {
    const list = await measurementsList(canvas);
    await searchAndOpenFilters(list, "");
    const sheet = filtersSheet();
    if (sheet === null) throw new Error("Narrow, Filters opens a sheet");
    const inSheet = within(sheet);
    await userEvent.selectOptions(
      inSheet.getByRole("combobox", { name: "Category" }),
      "Body circumference",
    );
    await expect(inSheet.getByText("8 measurements")).toBeVisible();
    await expect(inSheet.getByRole("button", { name: "Show results" })).toBeVisible();
    await expect(inSheet.getByRole("button", { name: "Clear filters" })).toBeVisible();
  },
});

/**
 * No results: Ada searched for "weight" in Body circumference. The list says nothing matches, and
 * offers Clear search and filters, the one reset of both together.
 */
export const CorrectNoResults = meta.story({
  play: async ({ canvas }) => {
    const list = await measurementsList(canvas);
    const filters = await searchBodyCircumference(list, "weight");
    await expect(filters).toHaveAccessibleDescription("1 filter on");
    await expect(list.getByText("No measurements match your search and filters.")).toBeVisible();
    await expect(list.getByRole("button", { name: "Clear search and filters" })).toBeVisible();
    await expect(listed(list)).toEqual([]);
  },
});

/**
 * Avoid: hiding that a list is filtered. The list is narrowed to Body circumference behind closed
 * Filters, but nothing on screen says so, so Ada reads it as every measurement there is. The app
 * says how many filters are on in Filters, as Filters (1), and offers Clear filters by the count; the play hides
 * both to draw this.
 */
export const AvoidHidingThatTheListIsFiltered = meta.story({
  play: async ({ canvas }) => {
    const list = await measurementsList(canvas);
    const filters = await searchBodyCircumference(list, "");
    const on = within(filters).getByText("(1)");
    const clear = list.getByRole("button", { name: "Clear filters" });
    filters.removeAttribute("aria-describedby");
    // Hidden, not removed: the app still owns them.
    on.hidden = true;
    clear.hidden = true;
    await expect(on).not.toBeVisible();
    await expect(list.queryByRole("button", { name: "Clear filters" })).toBeNull();
    await expect(filters).not.toHaveAccessibleDescription();
    await expect(filters).toHaveAttribute("aria-expanded", "false");
    await expect(listed(list)).toEqual([
      "Neck",
      "Chest",
      "Waist",
      "Hips",
      "Upper arm",
      "Forearm",
      "Thigh",
      "Calf",
    ]);
  },
});

/** Draws a Search button under `box`, inside `search`, styled as the app's secondary buttons. */
function addSearchButton(search: HTMLElement, box: HTMLElement) {
  const field = [...search.children].find((child) => child.contains(box));
  if (field === undefined) throw new Error("The search box sits in the search");
  field.after(
    drawn(
      <Button variant="secondary" type="submit">
        Search
      </Button>,
    ),
  );
}

/**
 * Avoid: a search button where results could update as Ada types. She has typed "arm", but every
 * measurement still shows until she presses Search. The app's search updates as she types; the play
 * adds the button and sets the text without the list hearing it to draw this.
 */
export const AvoidSearchButton = meta.story({
  play: async ({ canvas }) => {
    const list = await measurementsList(canvas);
    const all = list.getByRole("button", { name: "All" });
    await userEvent.click(all);
    all.blur();
    const search = list.getByRole("search");
    const box = list.getByRole("searchbox", { name: "Find a measurement" });
    if (!(box instanceof HTMLInputElement)) throw new Error("The search box is an input");
    box.value = "arm";
    addSearchButton(search, box);
    await expect(within(search).getByRole("button", { name: "Search" })).toBeVisible();
    await expect(box).toHaveValue("arm");
    await expect(list.getByRole("link", { name: /^Weight/ })).toBeVisible();
  },
});
