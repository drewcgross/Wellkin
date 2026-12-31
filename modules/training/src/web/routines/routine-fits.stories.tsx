import { delay, http, type HttpHandler } from "msw";
import { expect, fireEvent, userEvent, waitFor, within } from "storybook/test";
import preview from "../../../../../.storybook/preview.tsx";
import { failure, GET_EQUIPMENT } from "../exercises-page.fixtures.tsx";
import { at, listOf, openSheet, panelOf, rows } from "./routine-filters.fixtures.tsx";
import {
  DESKTOP,
  FRAME,
  opened,
  pageOf,
  PHONE,
  RoutedRoutines,
  routinesApi,
  type Canvas,
} from "./routines-page.fixtures.tsx";

// Fits my equipment: what it keeps, what it does without the user's equipment, and the way to it
// from a routine.

const meta = preview.meta({
  title: "Training/Routines/Fits my equipment",
  component: RoutedRoutines,
  parameters: FRAME,
  globals: DESKTOP,
  beforeEach: ({ msw }) => {
    msw.use(...routinesApi());
  },
});

// What doesn't say what it needs isn't claimed to fit, nor dropped unsaid.
export const FitsMyEquipment = meta.story({
  play: async ({ canvas }) => {
    const panel = await panelOf(canvas);
    const list = await listOf(canvas);
    await userEvent.click(await panel.findByRole("checkbox", { name: "Fits my equipment" }));
    await waitFor(() =>
      expect(list.getByRole("status")).toHaveTextContent(
        "22 routines · 2 hidden because some equipment isn't specified",
      ),
    );
    await expect(rows(list)).not.toContain("Machines and curls");
    await expect(rows(list)).not.toContain("Boxing and core");
    // Nothing in it needs equipment, and its row says nothing of equipment either.
    const empty = list.getByRole("link", { name: "Tuesday routine" }).closest("li");
    await expect(empty).toBeVisible();
    await expect(empty).not.toHaveTextContent(/equipment/i);
  },
});

// Nothing is listed as fitting before the user's equipment is known; the rest is there to use.
export const FitsWhileEquipmentLoads = meta.story({
  args: at("?fits=equipment"),
  beforeEach: ({ msw }) => {
    msw.use(http.post(GET_EQUIPMENT, () => delay("infinite")));
  },
  play: async ({ canvas }) => {
    const list = await listOf(canvas);
    await expect(await list.findByRole("status", { name: "Loading" })).toBeVisible();
    await expect(rows(list)).toEqual([]);
    await expect(list.getByRole("button", { name: "Remove Fits my equipment" })).toBeVisible();
  },
});

const equipmentFails = ({ msw }: { msw: { use: (handler: HttpHandler) => void } }) => {
  msw.use(http.post(GET_EQUIPMENT, () => failure("internal", 500)));
};
const failed = async (list: Canvas) => {
  const alert = await list.findByRole("alert");
  await expect(alert).toHaveTextContent("Your equipment couldn't be loaded.");
  await expect(rows(list)).toEqual([]);
  return within(alert).getByRole("button", { name: "Try again" });
};
// Only the results are missing: the filter that needs the equipment can still be turned off.
export const FitsWithoutEquipmentLoaded = meta.story({
  args: at("?fits=equipment&level=beginner"),
  beforeEach: equipmentFails,
  play: async ({ canvas }) => {
    const list = await listOf(canvas);
    await failed(list);
    const panel = await panelOf(canvas);
    await expect(panel.getByRole("checkbox", { name: "Fits my equipment" })).toBeChecked();
    await expect(list.getByRole("button", { name: "Remove Fits my equipment" })).toBeVisible();
    await expect(list.getByRole("button", { name: "Clear filters" })).toBeVisible();
  },
});
export const PhoneFitsWithoutEquipmentLoaded = meta.story({
  args: at("?fits=equipment"),
  globals: PHONE,
  beforeEach: equipmentFails,
  play: async ({ canvas }) => {
    await failed(await listOf(canvas));
  },
});
export const PhoneFitsTurnedOff = meta.story({
  args: at("?fits=equipment"),
  globals: PHONE,
  beforeEach: equipmentFails,
  play: async ({ canvas }) => {
    await failed(await listOf(canvas));
    const sheet = await openSheet(canvas);
    await expect(sheet.getByRole("status")).toHaveTextContent("Your equipment couldn't be loaded.");
    const fits = sheet.getByRole("checkbox", { name: "Fits my equipment" });
    await userEvent.click(fits);
    await waitFor(() => expect(sheet.getByRole("status")).toHaveTextContent("26 routines"));
    await expect(fits).toHaveFocus();
    await expect(fits).not.toBeChecked();
  },
});
export const FitsTurnedOffByChip = meta.story({
  args: at("?fits=equipment"),
  beforeEach: equipmentFails,
  play: async ({ canvas }) => {
    const list = await listOf(canvas);
    await failed(list);
    await userEvent.click(list.getByRole("button", { name: "Remove Fits my equipment" }));
    await waitFor(() => expect(list.getByRole("status")).toHaveTextContent("26 routines"));
    await expect(list.queryByRole("alert")).toBeNull();
  },
});
export const EquipmentLoadedAgain = meta.story({
  args: at("?fits=equipment"),
  beforeEach: ({ msw }) => {
    let asked = 0;
    msw.use(
      http.post(GET_EQUIPMENT, () => {
        asked += 1;
        // Undefined passes the request on to the next handler, which has the equipment.
        return asked === 1 ? failure("internal", 500) : undefined;
      }),
    );
  },
  play: async ({ canvas }) => {
    const list = await listOf(canvas);
    await userEvent.click(await failed(list));
    await waitFor(() => expect(list.getByRole("status")).toHaveTextContent("22 routines"));
    await expect(list.getByRole("status").closest("[tabindex]")).toHaveFocus();
  },
});
// While nothing filters by it, equipment that can't load takes nothing away.
export const EquipmentUnavailable = meta.story({
  beforeEach: equipmentFails,
  play: async ({ canvas }) => {
    const list = await listOf(canvas);
    await expect(list.getByRole("status")).toHaveTextContent("26 routines");
    await expect(list.queryByRole("alert")).toBeNull();
    await userEvent.click(
      (await panelOf(canvas)).getByRole("checkbox", { name: "Fits my equipment" }),
    );
    await failed(list);
  },
});

// From a routine that needs more than the user has: the list from its start, by that alone.
export const FindRoutinesThatFit = meta.story({
  args: {
    entries: [
      {
        pathname: pageOf("Machines and curls"),
        search: "?level=beginner&show=yours",
        state: { routineSearch: "machines", routineResults: [] },
      },
    ],
  },
  play: async ({ canvas }) => {
    await userEvent.click(await canvas.findByRole("link", { name: "Find routines that fit" }));
    const list = await listOf(canvas);
    await expect(list.getByRole("status")).toHaveTextContent("22 routines");
    await expect(list.getByRole("searchbox")).toHaveValue("");
    await expect(list.getByRole("button", { name: "All" })).toHaveAttribute("aria-pressed", "true");
    await expect(list.getByRole("button", { name: "Remove Fits my equipment" })).toBeVisible();
    await expect(canvas.getByRole("region", { name: "Routines" })).toHaveFocus();
  },
});

// The browser would open the tab; the page's own part is all that is tested.
const stay = (event: Event) => event.preventDefault();
// Opened in another tab, it leaves this one's place in the list alone.
export const FindRoutinesInANewTab = meta.story({
  play: async ({ canvas }) => {
    const opener = (await listOf(canvas)).getByRole("link", { name: "Machines and curls" });
    await userEvent.click(opener);
    await opened(canvas, "Machines and curls");
    const find = await canvas.findByRole("link", { name: "Find routines that fit" });
    document.addEventListener("click", stay);
    try {
      await fireEvent.click(find, { ctrlKey: true });
    } finally {
      document.removeEventListener("click", stay);
    }
    await userEvent.click(canvas.getByRole("link", { name: "All routines" }));
    const list = await listOf(canvas);
    await expect(list.getByRole("link", { name: "Machines and curls" })).toHaveFocus();
  },
});
