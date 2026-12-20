import { http } from "msw";
import { expect, userEvent, waitFor, within } from "storybook/test";
import preview from "../../../../.storybook/preview.tsx";
import {
  Cards,
  api,
  cardOf,
  failure,
  shape,
  weights,
} from "./overview-measurement-cards.fixtures.tsx";
import { API, ok } from "./overview-page.fixtures.tsx";

const meta = preview.meta({
  title: "Biometrics/Overview measurement cards/Source reads",
  component: Cards,
});

// In every story the handlers listed before `api`'s answer first.

/** The section's failure in place of its cards; View all still leads on. */
const failedSection = async (canvas: ReturnType<typeof within>) => {
  const region = await canvas.findByRole("region", { name: "Your measurements" });
  await within(region).findByRole("alert");
  await expect(region).toHaveTextContent("Couldn't load this. Your data is safe.");
  await expect(within(region).queryByRole("link", { name: /^Weight/ })).toBeNull();
  await expect(within(region).queryByRole("combobox")).toBeNull();
  await expect(within(region).getByRole("link", { name: "View all measurements" })).toBeVisible();
  return region;
};

// The source can't be read: never taken for Recently recorded, which a user who never chose or
// whose group was deleted sees. The section says so, with Try again, and no picker states a choice
// it couldn't read. Each press of Try again reads it again: a second failure says so again, and a
// read that succeeds brings the cards and the picker.
export const SourceReadFails = meta.story({
  args: { readings: weights },
  beforeEach: ({ msw }) => {
    let reads = 0;
    msw.use(
      http.post(`${API}/getOverviewSource`, () =>
        ++reads <= 2 ? failure() : ok({ trackingGroup: null }),
      ),
      ...api(weights, weights, [shape]),
    );
  },
  play: async ({ canvas }) => {
    let region = await failedSection(canvas);
    await userEvent.click(within(region).getByRole("button", { name: "Try again" }));
    region = await failedSection(canvas);
    await userEvent.click(within(region).getByRole("button", { name: "Try again" }));
    await expect(await cardOf(canvas, "Weight")).toHaveTextContent("81.6 kg");
    await expect(await within(region).findByRole("combobox")).toHaveDisplayValue(
      "Recently recorded",
    );
    await expect(within(region).queryByRole("alert")).toBeNull();
  },
});

// The source names a group, but the groups can't be read: which cards to show isn't known, so the
// section fails rather than show Recently recorded in the group's place.
export const GroupsReadFailForAChosenGroup = meta.story({
  args: { readings: weights },
  beforeEach: ({ msw }) => {
    msw.use(
      http.post(`${API}/getOverviewSource`, () => ok({ trackingGroup: shape.id })),
      http.post(`${API}/listTrackingGroups`, () => failure()),
      ...api(weights),
    );
  },
  play: async ({ canvas }) => {
    const region = await failedSection(canvas);
    await expect(within(region).getByRole("button", { name: "Try again" })).toBeVisible();
  },
});

/** How often GroupsReadFailForRecentlyRecorded's groups were asked for. */
let groupReads = 0;

// Recently recorded needs no groups: when they can't be read its cards still show, and only the
// picker, which lists them, waits for them. The user has a group, so a read that worked would show
// the picker (as SourceReadFails' last step does).
export const GroupsReadFailForRecentlyRecorded = meta.story({
  args: { readings: weights },
  beforeEach: ({ msw }) => {
    groupReads = 0;
    msw.use(
      http.post(`${API}/listTrackingGroups`, () => {
        groupReads += 1;
        return failure();
      }),
      ...api(weights, weights, [shape]),
    );
  },
  play: async ({ canvas }) => {
    await expect(await cardOf(canvas, "Weight")).toHaveTextContent("81.6 kg");
    await waitFor(() => expect(groupReads).toBeGreaterThan(0));
    const region = canvas.getByRole("region", { name: "Your measurements" });
    await expect(within(region).queryByRole("combobox")).toBeNull();
    await expect(within(region).queryByRole("alert")).toBeNull();
  },
});
