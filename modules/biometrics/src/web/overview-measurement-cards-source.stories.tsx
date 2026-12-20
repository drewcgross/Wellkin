import { http } from "msw";
import { expect, userEvent, within } from "storybook/test";
import preview from "../../../../.storybook/preview.tsx";
import {
  API,
  Cards,
  api,
  cardOf,
  failure,
  ok,
  weights,
} from "./overview-measurement-cards.fixtures.tsx";

const meta = preview.meta({
  title: "Biometrics/Overview measurement cards/Source reads",
  component: Cards,
});

/** The section's failure in place of its cards. */
const failedSection = async (canvas: ReturnType<typeof within>) => {
  const region = await canvas.findByRole("region", { name: "Your measurements" });
  await within(region).findByRole("alert");
  return region;
};

// The source can't be read: never taken for Recently recorded, which a user who never chose or
// whose group was deleted sees. The section says so, with Try again, and no picker states a choice
// it couldn't read; Try again brings the cards.
export const SourceReadFails = meta.story({
  args: { readings: weights },
  beforeEach: ({ msw }) => {
    let reads = 0;
    // Listed first, so they answer before `api`'s.
    msw.use(
      http.post(`${API}/getOverviewSource`, () =>
        ++reads === 1 ? failure() : ok({ trackingGroup: null }),
      ),
      ...api(weights),
    );
  },
  play: async ({ canvas }) => {
    const region = await failedSection(canvas);
    await expect(region).toHaveTextContent("Couldn't load this. Your data is safe.");
    await expect(within(region).queryByRole("link", { name: /^Weight/ })).toBeNull();
    await expect(within(region).queryByRole("combobox")).toBeNull();
    await userEvent.click(within(region).getByRole("button", { name: "Try again" }));
    await expect(await cardOf(canvas, "Weight")).toHaveTextContent("81.6 kg");
  },
});

// The source names a group, but the groups can't be read: which cards to show isn't known, so the
// section fails rather than showing Recently recorded in the group's place.
export const GroupsReadFailForAChosenGroup = meta.story({
  args: { readings: weights },
  beforeEach: ({ msw }) => {
    msw.use(
      http.post(`${API}/getOverviewSource`, () =>
        ok({ trackingGroup: "019ca8bb-b5c0-7000-9000-0000000000aa" }),
      ),
      http.post(`${API}/listTrackingGroups`, () => failure()),
      ...api(weights),
    );
  },
  play: async ({ canvas }) => {
    const region = await failedSection(canvas);
    await expect(within(region).getByRole("button", { name: "Try again" })).toBeVisible();
    await expect(within(region).queryByRole("link", { name: /^Weight/ })).toBeNull();
  },
});

// Recently recorded needs no groups: when they can't be read its cards still show, and only the
// picker, which lists them, waits for them.
export const GroupsReadFailForRecentlyRecorded = meta.story({
  args: { readings: weights },
  beforeEach: ({ msw }) => {
    msw.use(
      ...api(weights),
      http.post(`${API}/listTrackingGroups`, () => failure()),
    );
  },
  play: async ({ canvas }) => {
    await expect(await cardOf(canvas, "Weight")).toHaveTextContent("81.6 kg");
    const region = canvas.getByRole("region", { name: "Your measurements" });
    await expect(within(region).queryByRole("combobox")).toBeNull();
    await expect(within(region).queryByRole("alert")).toBeNull();
  },
});
