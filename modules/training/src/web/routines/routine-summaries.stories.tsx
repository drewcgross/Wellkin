import { delay, http } from "msw";
import { expect, userEvent, waitFor, within } from "storybook/test";
import preview from "../../../../../.storybook/preview.tsx";
import { hoverForShot } from "../../../../../.storybook/shoot-hover.ts";
import { failure, GET_EQUIPMENT, having } from "../exercises-page.fixtures.tsx";
import {
  DESKTOP,
  focusByKeyboard,
  FRAME,
  opened,
  pageOf,
  PHONE,
  ROUTINES,
  RoutedRoutines,
  routinesApi,
} from "./routines-page.fixtures.tsx";

// What a routine says about its muscles, equipment and time, on its row and on its page.

const meta = preview.meta({
  title: "Training/Routines/Summaries",
  component: RoutedRoutines,
  parameters: FRAME,
  globals: DESKTOP,
  beforeEach: ({ msw }) => {
    msw.use(...routinesApi());
  },
});

type Canvas = Parameters<typeof opened>[0];

/** The list item of the routine called `name`. */
async function rowOf(canvas: Canvas, name: string) {
  const row = (await canvas.findByRole("link", { name })).closest("li");
  if (row === null) throw new Error(`${name} isn't in a list`);
  return row;
}
/** What the page says of the routine's muscles and equipment. */
const support = async (canvas: Canvas) =>
  within(await canvas.findByRole("region", { name: "Muscles and equipment" }));

/** The text with the marks that hold a value on one line taken out. */
const plain = (element: HTMLElement) =>
  element.textContent.replaceAll("\u00a0", " ").replaceAll("\u2060", "");

const NOT_LISTED = routinesApi(ROUTINES, "metric", { kind: "notSetUp" });

// The status opens to what is missing and what the user has, closes again, and never opens the
// routine.
export const RowEquipment = meta.story({
  play: async ({ canvas }) => {
    const row = await rowOf(canvas, "Machines and curls");
    const status = await within(row).findByRole("button", { name: "Additional equipment needed" });
    await expect(status).toHaveAccessibleDescription("Machines and curls");
    await userEvent.click(status);
    await expect(status).toHaveAttribute("aria-expanded", "true");
    await expect(row).toHaveTextContent(
      "Not in your equipment: leg press machine and lat pulldown machine or cable station",
    );
    await expect(row).toHaveTextContent(
      "Bench, adjustable bench or elevated surface and dumbbells",
    );
    await userEvent.click(status);
    await expect(status).toHaveAttribute("aria-expanded", "false");
    await expect(row).not.toHaveTextContent("Not in your equipment");
    await userEvent.click(status);
    await userEvent.click(document.body);
    await expect(row).toHaveTextContent("Not in your equipment");
  },
});

// Unknown is said as unknown, and no figure is drawn for it.
export const RowUnknowns = meta.story({
  play: async ({ canvas }) => {
    const run = await rowOf(canvas, "Saturday long hike");
    await expect(run).toHaveTextContent("Muscles not specified");
    await expect(run).toHaveTextContent("No time estimate");
    await expect(within(run).queryByTestId("muscle-thumbnail")).toBeNull();
    const boxing = await rowOf(canvas, "Boxing and core");
    await expect(boxing).toHaveTextContent("Abdominals and obliques · some not specified");
    await userEvent.click(
      await within(boxing).findByRole("button", { name: "Equipment not fully specified" }),
    );
    await expect(boxing).toHaveTextContent("Some exercises don't say what they need.");
    // Its name, its marks and its star's tooltip, and nothing else.
    await expect(plain(await rowOf(canvas, "Tuesday routine"))).toBe(
      "Tuesday routineYours · Not ready to useFavourite",
    );
  },
});

// Before the user lists their equipment, a row says some is needed, never whether it fits.
export const RowEquipmentNotListed = meta.story({
  beforeEach: ({ msw }) => {
    msw.use(...NOT_LISTED);
  },
  play: async ({ canvas }) => {
    const row = await rowOf(canvas, "Machines and curls");
    await userEvent.click(await within(row).findByRole("button", { name: "Equipment needed" }));
    await expect(row).toHaveTextContent("Leg press machine, lat pulldown machine or cable station");
    await expect(row).not.toHaveTextContent("Not in your equipment");
    await expect(canvas.queryByText("Fits your equipment")).toBeNull();
    await expect(await rowOf(canvas, "Bodyweight circuit")).toHaveTextContent("No equipment");
  },
});

const claimsNothing = async (canvas: Canvas) => {
  await expect(await rowOf(canvas, "Bodyweight circuit")).toHaveTextContent("No equipment");
  await expect(await rowOf(canvas, "Upper body superset")).not.toHaveTextContent(/equipment/i);
};
export const EquipmentLoading = meta.story({
  beforeEach: ({ msw }) => {
    msw.use(http.post(GET_EQUIPMENT, () => delay("infinite")));
  },
  play: ({ canvas }) => claimsNothing(canvas),
});
export const EquipmentFailed = meta.story({
  beforeEach: ({ msw }) => {
    msw.use(http.post(GET_EQUIPMENT, () => failure("internal", 500)));
  },
  play: ({ canvas }) => claimsNothing(canvas),
});

// The page lists what the routine needs, but says nothing of what the user has.
const saysOnlyNeeds = async (canvas: Canvas) => {
  const card = await support(canvas);
  await expect(card.getByText("Leg press machine")).toBeVisible();
  await expect(canvas.queryByText(/in your equipment|fits|needed|haven't listed/i)).toBeNull();
};
export const PageEquipmentLoading = meta.story({
  args: { entries: [pageOf("Machines and curls")] },
  beforeEach: ({ msw }) => {
    msw.use(http.post(GET_EQUIPMENT, () => delay("infinite")));
  },
  play: ({ canvas }) => saysOnlyNeeds(canvas),
});
export const PageEquipmentFailed = meta.story({
  args: { entries: [pageOf("Machines and curls")] },
  beforeEach: ({ msw }) => {
    msw.use(http.post(GET_EQUIPMENT, () => failure("internal", 500)));
  },
  play: ({ canvas }) => saysOnlyNeeds(canvas),
});

const statusButton = async (canvas: Canvas) =>
  within(await rowOf(canvas, "Upper body superset")).findByRole("button", {
    name: "Fits your equipment",
  });
export const RowEquipmentHovered = meta.story({
  play: async ({ canvas }) => hoverForShot(await statusButton(canvas)),
});
export const RowEquipmentFocused = meta.story({
  play: async ({ canvas }) => focusByKeyboard(await statusButton(canvas)),
});

// The figure's muscles are listed in words; the counts open and close.
export const SetsByMuscle = meta.story({
  args: { entries: [pageOf("Upper body superset")] },
  play: async ({ canvas }) => {
    const card = await support(canvas);
    await expect(
      card.getByText("Chest, triceps, upper back, lats, glutes, and quadriceps"),
    ).toBeVisible();
    await userEvent.click(card.getByRole("button", { name: "Sets by muscle" }));
    const hide = card.getByRole("button", { name: "Hide sets by muscle" });
    await expect(card.getAllByRole("listitem")[0]).toHaveTextContent("Chest4 sets");
    await userEvent.click(hide);
    await expect(card.queryByText("4 sets")).toBeNull();
    await userEvent.click(card.getByRole("button", { name: "Sets by muscle" }));
    await userEvent.click(document.body);
    await expect(card.getAllByText(/^\d+ sets?$/)).toHaveLength(6);
  },
});

export const PageFacts = meta.story({
  args: { entries: [pageOf("Upper body superset")] },
  play: async ({ canvas }) => {
    await expect(await canvas.findByText("Fits your equipment")).toBeVisible();
    await expect(plain(await canvas.findByText(/^About/))).toBe("About 35 min");
    const card = await support(canvas);
    await expect(card.getByText("Bench or adjustable bench").closest("dd")).toHaveTextContent(
      "In your equipment: bench.",
    );
    await expect(card.queryByRole("link", { name: "Update your equipment" })).toBeNull();
  },
});

// What is missing is said under the exercise that needs it, beside what it is for, and leads to
// the user's equipment.
export const PageMissingEquipment = meta.story({
  args: { entries: [pageOf("Machines and curls")] },
  play: async ({ canvas }) => {
    await expect(await canvas.findByText("You haven't listed: leg press machine")).toBeVisible();
    await expect(
      canvas.getByText("You haven't listed: lat pulldown machine or cable station"),
    ).toBeVisible();
    await expect(canvas.getAllByText(/^You haven't listed/)).toHaveLength(2);
    const card = await support(canvas);
    await expect(card.getByText("Leg press machine").closest("dd")).toHaveTextContent(
      "Not in your equipment. Needed for Leg press.",
    );
    await expect(card.getByRole("link", { name: "Update your equipment" })).toHaveAttribute(
      "href",
      "/training/equipment",
    );
  },
});

// Someone with no equipment is told what every exercise needs, those in a series too.
export const PageNoEquipmentHeld = meta.story({
  args: { entries: [pageOf("Upper body superset")] },
  beforeEach: ({ msw }) => {
    msw.use(...routinesApi(ROUTINES, "metric", having()));
  },
  play: async ({ canvas }) => {
    await expect(await canvas.findByText("Additional equipment needed")).toBeVisible();
    await expect(
      canvas.getByText(
        "You haven't listed: barbell, bench or adjustable bench, and adjustable squat stand",
      ),
    ).toBeVisible();
    await expect(canvas.getByText("You haven't listed: barbell")).toBeVisible();
    // The squat takes a rack too, so it isn't said to need the stand.
    const card = await support(canvas);
    await expect(card.getByText("Adjustable squat stand").closest("dd")).toHaveTextContent(
      /Needed for Barbell bench press\.$/,
    );
  },
});

export const PageEquipmentNotListed = meta.story({
  args: { entries: [pageOf("Machines and curls")] },
  beforeEach: ({ msw }) => {
    msw.use(...NOT_LISTED);
  },
  play: async ({ canvas }) => {
    await expect(await canvas.findByText("Equipment needed")).toBeVisible();
    const card = await support(canvas);
    await expect(card.getByRole("link", { name: "List your equipment" })).toHaveAttribute(
      "href",
      "/training/equipment",
    );
    await expect(canvas.queryByText(/You haven't listed|Not in your equipment/)).toBeNull();
  },
});

// A run doesn't say which muscles it works: no figure stands for that.
export const PageMusclesUnknown = meta.story({
  args: { entries: [pageOf("Easy run")] },
  play: async ({ canvas }) => {
    const card = await support(canvas);
    await expect(card.getByText("Muscles not specified")).toBeVisible();
    await expect(card.queryByTestId("muscle-figure")).toBeNull();
    await expect(card.queryByRole("button", { name: /sets by muscle/i })).toBeNull();
    await expect(card.getByText("No equipment")).toBeVisible();
  },
});

export const PageStretches = meta.story({
  args: { entries: [pageOf("Hip and shoulder mobility")] },
  play: async ({ canvas }) => {
    const card = await support(canvas);
    await expect(card.getByText("Stretches")).toBeVisible();
    await expect(card.queryByText("Primary")).toBeNull();
    await expect(card.queryByRole("button", { name: "Sets by muscle" })).toBeNull();
  },
});

// Without exercises there is nothing to say.
export const PageWithoutExercises = meta.story({
  args: { entries: [pageOf("Tuesday routine")] },
  play: async ({ canvas }) => {
    await opened(canvas, "Tuesday routine");
    await expect(canvas.queryByRole("region", { name: "Muscles and equipment" })).toBeNull();
    await expect(canvas.queryByRole("button", { name: "Muscles and equipment" })).toBeNull();
  },
});

// Where the card comes after the steps, a control under the facts leads to it.
const wayToSupport = (canvas: Canvas) =>
  canvas.findByRole("button", { name: "Muscles and equipment" });
export const PhoneWayToSupport = meta.story({
  args: { entries: [pageOf("Upper body superset")] },
  globals: PHONE,
  play: async ({ canvas }) => {
    await userEvent.click(await wayToSupport(canvas));
    const card = canvas.getByRole("region", { name: "Muscles and equipment" });
    await expect(card).toHaveFocus();
    await waitFor(() => expect(card.getBoundingClientRect().top).toBeLessThan(window.innerHeight));
  },
});
export const PhoneWayToSupportHovered = meta.story({
  args: { entries: [pageOf("Upper body superset")] },
  globals: PHONE,
  play: async ({ canvas }) => hoverForShot(await wayToSupport(canvas)),
});
export const PhoneWayToSupportFocused = meta.story({
  args: { entries: [pageOf("Upper body superset")] },
  globals: PHONE,
  play: async ({ canvas }) => focusByKeyboard(await wayToSupport(canvas)),
});
