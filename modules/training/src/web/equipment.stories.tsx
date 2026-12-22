import { delay, http } from "msw";
import { expect, userEvent, waitFor, within } from "storybook/test";
import preview from "../../../../.storybook/preview.tsx";
import { STORY_EQUIPMENT } from "../../seed.ts";
import {
  equipmentApi,
  failure,
  having,
  RoutedPage,
  SET_EQUIPMENT,
} from "./exercises-page.fixtures.tsx";

const equipmentNamed = (name: string) => {
  const found = STORY_EQUIPMENT.find((item) => item.name === name);
  if (!found) throw new Error(`No story equipment named ${name}`);
  return found;
};
const DUMBBELLS = equipmentNamed("Dumbbells");
const KETTLEBELLS = equipmentNamed("Kettlebells");
const RINGS = {
  id: "01963d40-0000-7000-8000-000000000199",
  name: "Gymnastic rings",
  retired: true,
};

const meta = preview.meta({
  title: "Training/Your equipment",
  component: RoutedPage,
  args: { path: "/training/equipment" },
});

const formOf = async (canvas: ReturnType<typeof within>) =>
  within(await canvas.findByRole("form", { name: "Your equipment" }));

// Never set up: the tab offers to choose equipment or say there is none, and nothing is saved
// until the user does. Choosing opens the checklist; ticking an item and saving confirms it.
export const NotSetUp = meta.story({
  beforeEach: ({ msw }) => {
    msw.use(...equipmentApi());
  },
  play: async ({ canvas }) => {
    const form = await formOf(canvas);
    await expect(
      form.getByText(
        "List the equipment you can use, at home or elsewhere, to find exercises that fit it.",
      ),
    ).toBeVisible();
    await expect(form.queryByRole("button", { name: "Clear equipment preferences" })).toBeNull();
    await expect(form.getByRole("button", { name: "Save" })).toBeDisabled();
    await expect(
      canvas.getByText(
        "Only you see this. It helps you find exercises; it doesn't say whether one suits you.",
      ),
    ).toBeVisible();

    await userEvent.click(form.getByRole("button", { name: "Choose equipment" }));
    const dumbbellBox = form.getByRole("checkbox", { name: "Dumbbells" });
    await expect(form.getAllByRole("checkbox")[0]).toHaveFocus();
    await userEvent.click(dumbbellBox);
    await userEvent.click(form.getByRole("button", { name: "Save" }));
    await expect(await form.findByText("Equipment saved")).toBeVisible();
    await expect(dumbbellBox).toBeChecked();
  },
});

// "I have no equipment" is a choice to save like any other.
export const SayNoEquipment = meta.story({
  beforeEach: ({ msw }) => {
    msw.use(...equipmentApi());
  },
  play: async ({ canvas }) => {
    const form = await formOf(canvas);
    await userEvent.click(form.getByRole("button", { name: "I have no equipment" }));
    await expect(
      form.getByText("You have no equipment. Fits my equipment shows exercises that need none."),
    ).toBeVisible();
    await userEvent.click(form.getByRole("button", { name: "Save" }));
    await expect(await form.findByText("Equipment saved")).toBeVisible();
  },
});

// No equipment saved: says so, and offers to add some.
export const NoEquipment = meta.story({
  beforeEach: ({ msw }) => {
    msw.use(...equipmentApi({ kind: "none" }));
  },
  play: async ({ canvas }) => {
    const form = await formOf(canvas);
    await expect(
      await form.findByText(
        "You have no equipment. Fits my equipment shows exercises that need none.",
      ),
    ).toBeVisible();
    await userEvent.click(form.getByRole("button", { name: "Add equipment" }));
    await expect(form.getByRole("checkbox", { name: "Kettlebells" })).not.toBeChecked();
  },
});

// Items listed: the checklist directly, the saved items ticked. Unticking the last says saving
// records no equipment, and points to clearing instead.
export const EquipmentListed = meta.story({
  beforeEach: ({ msw }) => {
    msw.use(...equipmentApi(having(KETTLEBELLS)));
  },
  play: async ({ canvas }) => {
    const form = await formOf(canvas);
    const box = await form.findByRole("checkbox", { name: "Kettlebells" });
    await expect(box).toBeChecked();
    await expect(
      form.getByText("Include what you can use elsewhere, such as at a gym."),
    ).toBeVisible();
    await userEvent.click(box);
    await expect(
      form.getByText(/Nothing ticked: saving records that you have no equipment\./),
    ).toBeVisible();
    await userEvent.click(form.getByRole("button", { name: "Save" }));
    await expect(
      await form.findByText(
        "You have no equipment. Fits my equipment shows exercises that need none.",
      ),
    ).toBeVisible();
  },
});

// Clear equipment preferences is a quiet action at the footer's left, staged: its consequence shows
// once chosen, Discard undoes it, and saving goes back to not set up without "Equipment saved".
export const ClearPreferences = meta.story({
  beforeEach: ({ msw }) => {
    msw.use(...equipmentApi(having(DUMBBELLS)));
  },
  play: async ({ canvas }) => {
    const form = await formOf(canvas);
    await userEvent.click(await form.findByRole("button", { name: "Clear equipment preferences" }));
    await expect(
      form.getByText(
        "Saving clears your equipment preferences. Fits my equipment is hidden until you list equipment again.",
      ),
    ).toBeVisible();
    await expect(form.getByRole("button", { name: "Choose equipment" })).toHaveFocus();
    await userEvent.click(form.getByRole("button", { name: "Discard" }));
    await expect(form.getByRole("checkbox", { name: "Dumbbells" })).toBeChecked();

    await userEvent.click(form.getByRole("button", { name: "Clear equipment preferences" }));
    await userEvent.click(form.getByRole("button", { name: "Save" }));
    await expect(
      await form.findByText(
        "List the equipment you can use, at home or elsewhere, to find exercises that fit it.",
      ),
    ).toBeVisible();
    await expect(form.queryByText("Equipment saved")).toBeNull();
  },
});

// A retired item stays ticked where already listed, marked retired; it isn't offered otherwise.
export const RetiredEquipmentStays = meta.story({
  beforeEach: ({ msw }) => {
    msw.use(...equipmentApi(having(DUMBBELLS, RINGS)));
  },
  play: async ({ canvas }) => {
    const form = await formOf(canvas);
    const rings = await form.findByRole("checkbox", { name: "Gymnastic rings Retired" });
    await expect(rings).toBeChecked();
  },
});

// A failed save keeps the draft and offers Try again.
export const SaveFails = meta.story({
  beforeEach: ({ msw }) => {
    msw.use(
      http.post(SET_EQUIPMENT, () => failure("internal", 500)),
      ...equipmentApi(),
    );
  },
  play: async ({ canvas }) => {
    const form = await formOf(canvas);
    await userEvent.click(form.getByRole("button", { name: "I have no equipment" }));
    await userEvent.click(form.getByRole("button", { name: "Save" }));
    await expect(await form.findByRole("button", { name: "Try again" })).toBeEnabled();
    await expect(form.getByText(/You have no equipment\./)).toBeVisible();
  },
});

export const Loading = meta.story({
  beforeEach: ({ msw }) => {
    msw.use(
      http.post(/getAvailableEquipment/, () => delay("infinite")),
      ...equipmentApi(),
    );
  },
  play: async ({ canvas }) => {
    await expect(await canvas.findByRole("status", { name: "Loading" })).toBeVisible();
  },
});

// On a phone the checklist takes one column and the footer's actions wrap below its status.
export const Narrow = meta.story({
  globals: { viewport: { value: "mobile1" } },
  beforeEach: ({ msw }) => {
    msw.use(...equipmentApi(having(DUMBBELLS)));
  },
  play: async ({ canvas }) => {
    const form = await formOf(canvas);
    await waitFor(() =>
      expect(form.getByRole("button", { name: "Clear equipment preferences" })).toBeVisible(),
    );
  },
});
