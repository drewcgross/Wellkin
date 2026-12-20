import { toast } from "@wellkin/core/web";
import { http } from "msw";
import { expect, screen, userEvent, waitFor, within } from "storybook/test";
import { heldResponse } from "../../../../.storybook/held-response.ts";
import preview from "../../../../.storybook/preview.tsx";
import { StoryTimeZone } from "../../../../.storybook/time-zones.ts";
import { edgeReadings, readingOf, seedReadingOutputs } from "../../seed.ts";
import {
  API,
  answerList,
  failure,
  listReadings,
  Readings,
  rowsOf,
} from "./readings-table.fixtures.tsx";

const meta = preview.meta({
  title: "Biometrics/Readings table",
  component: Readings,
  beforeEach: () => () => toast.dismissAll(),
});

// Newest first; a time only on a day (in the user's timezone) with more than one reading.
export const Default = meta.story({
  beforeEach: ({ msw }) => {
    msw.use(
      listReadings([
        readingOf("weight", 81.64, "2026-02-28T20:00:00.000Z", { note: "After the holiday" }),
        readingOf("weight", 82.1, "2026-02-28T02:15:00.000Z"),
        readingOf("weight", 82.4, "2026-02-28T08:00:00.000Z"),
        readingOf("weight", 82.9, "2026-02-20T08:00:00.000Z"),
      ]),
    );
  },
  play: async ({ canvas }) => {
    const region = await canvas.findByRole("region", { name: "Readings" });
    const table = await within(region).findByRole("table", { name: "Readings" });
    await expect(
      within(table)
        .getAllByRole("columnheader")
        .map((header) => header.textContent),
    ).toEqual(["Date", "Note", "Value", "Actions"]);
    await expect(rowsOf(region)).toEqual([
      ["Mar 1", "After the holiday", "81.6 kg", ""],
      [expect.stringMatching(/^Feb 28, 1:45\sPM$/), "", "82.4 kg", ""],
      [expect.stringMatching(/^Feb 28, 8:00\sAM$/), "", "82.1 kg", ""],
      ["Feb 20", "", "82.9 kg", ""],
    ]);
    await expect(
      within(region).getByRole("button", { name: "Actions for 81.6 kg on Mar 1" }),
    ).toBeVisible();
    await expect(within(region).queryByRole("button", { name: "View all" })).toBeNull();
  },
});

// The recent readings first; View all shows the rest in place, then pages in earlier ones, and
// an older reading's ⋯ menu works as a recent one's does.
export const ViewAll = meta.story({
  beforeEach: ({ msw }) => {
    const readings = [];
    // 30 days with two readings each: more than one page.
    for (let day = 1; day <= 30; day += 1) {
      const date = `2026-01-${String(day).padStart(2, "0")}`;
      readings.push(readingOf("weight", 80, `${date}T02:00:00.000Z`));
      readings.push(readingOf("weight", 80.5, `${date}T12:00:00.000Z`));
    }
    msw.use(listReadings(readings));
  },
  play: async ({ canvas }) => {
    const region = await canvas.findByRole("region", { name: "Readings" });
    const viewAll = await within(region).findByRole("button", { name: "View all" });
    await expect(within(region).queryByRole("link", { name: "View all" })).toBeNull();
    await expect(rowsOf(region)).toHaveLength(5);
    await expect(rowsOf(region)[0]?.[0]).toMatch(/^Jan 30, /);

    await userEvent.click(viewAll);

    // The first reading shown takes focus, so a keyboard user carries on where the list grew.
    await waitFor(() => expect(rowsOf(region).length).toBeGreaterThan(5));
    await expect(within(region).getAllByRole("button", { name: /^Actions for / })[5]).toHaveFocus();
    await expect(within(region).queryByRole("button", { name: "View all" })).toBeNull();
    await expect(rowsOf(region).flat()).not.toContain("Jan 1, 7:45 AM");
    await userEvent.click(within(region).getByRole("button", { name: "Show earlier readings" }));

    await waitFor(() => expect(rowsOf(region)).toHaveLength(60));
    await expect(rowsOf(region).at(-1)?.[0]).toMatch(/^Jan 1, 7:45\sAM$/);
    await expect(
      within(region).queryByRole("button", { name: "Show earlier readings" }),
    ).toBeNull();

    // The oldest reading corrects in place, as a recent one does.
    await userEvent.click(
      within(region).getByRole("button", { name: /^Actions for 80\.0 kg on Jan 1, 7:45/ }),
    );
    await userEvent.click(await screen.findByRole("menuitem", { name: "Correct" }));
    const form = await within(region).findByRole("form", { name: "Correct reading" });
    await expect(within(form).getByRole("textbox", { name: "Weight" })).toHaveValue("80");
  },
});

// On a phone, a time and a note wrap so every value and ⋯ button stays inside the card.
export const Narrow = meta.story({
  decorators: [
    (Story) => (
      <div style={{ width: 300 }}>
        <Story />
      </div>
    ),
  ],
  beforeEach: ({ msw }) => {
    msw.use(
      listReadings([
        readingOf("weight", 81.64, "2026-02-28T08:00:00.000Z", { note: "Before breakfast" }),
        readingOf("weight", 82.1, "2026-02-28T02:15:00.000Z"),
      ]),
    );
  },
  play: async ({ canvas }) => {
    const region = await canvas.findByRole("region", { name: "Readings" });
    const table = await within(region).findByRole("table");
    const card = table.parentElement;
    if (!card) throw new Error("The table has no card");
    const { right } = card.getBoundingClientRect();
    for (const actions of within(region).getAllByRole("button", { name: /^Actions for / })) {
      await expect(actions.getBoundingClientRect().right).toBeLessThanOrEqual(right);
    }
    // The note is drawn under its date, and read once, in its own cell.
    const [first] = rowsOf(region);
    await expect(first?.[1]).toBe("Before breakfast");
    const date = within(table).getAllByRole("cell")[0];
    if (!date) throw new Error("The table has no cells");
    await expect(getComputedStyle(date, "::after").content).toContain("Before breakfast");
    await expect(date.textContent).toMatch(/^Feb 28, 1:45\sPM$/);
  },
});

/** Loading's and LoadFailed's readings, held until the play releases them. */
const readingsRead = heldResponse();

// While the readings load: nothing for the first moment so a fast load never flashes, then the
// shared loading spinner under the heading, never the empty state; the rows replace it.
export const Loading = meta.story({
  beforeEach: ({ msw }) => {
    readingsRead.hold();
    const readings = [readingOf("weight", 81.6, "2026-02-27T08:00:00.000Z")];
    msw.use(
      http.post(`${API}/listReadings`, async ({ request }) => {
        await readingsRead.arrived();
        return answerList(readings, request);
      }),
    );
  },
  play: async ({ canvas }) => {
    const region = await canvas.findByRole("region", { name: "Readings" });
    await expect(within(region).queryByRole("status")).toBeNull();
    await expect(await within(region).findByRole("status", { name: "Loading" })).toBeVisible();
    await expect(within(region).queryByText("Readings you record appear here.")).toBeNull();

    readingsRead.release();
    await expect(await within(region).findByText("81.6 kg")).toBeVisible();
    await expect(within(region).queryByRole("status")).toBeNull();
  },
});

// Before the first reading.
export const Empty = meta.story({
  beforeEach: ({ msw }) => {
    msw.use(listReadings([]));
  },
  play: async ({ canvas }) => {
    const region = await canvas.findByRole("region", { name: "Readings" });
    await expect(await within(region).findByText("Readings you record appear here.")).toBeVisible();
    await expect(within(region).queryByRole("table")).toBeNull();
  },
});

// A failed load says so in place, with Try again; while it tries again, the loading spinner shows.
export const LoadFailed = meta.story({
  beforeEach: ({ msw }) => {
    let attempts = 0;
    readingsRead.hold();
    const readings = [readingOf("weight", 81.6, "2026-02-27T08:00:00.000Z")];
    msw.use(
      http.post(`${API}/listReadings`, async ({ request }) => {
        attempts += 1;
        if (attempts === 1) return failure();
        await readingsRead.arrived();
        return answerList(readings, request);
      }),
    );
  },
  play: async ({ canvas }) => {
    const region = await canvas.findByRole("region", { name: "Readings" });
    const alert = await within(region).findByRole("alert");
    await expect(alert).toHaveTextContent("Couldn't load readings. Your data is safe.");

    await userEvent.click(within(alert).getByRole("button", { name: "Try again" }));
    // While it tries again, the loading spinner shows instead.
    await expect(await within(region).findByRole("status", { name: "Loading" })).toBeVisible();
    await expect(within(region).queryByRole("alert")).toBeNull();

    readingsRead.release();
    await expect(await within(region).findByText("81.6 kg")).toBeVisible();
    await expect(within(region).queryByRole("alert")).toBeNull();
  },
});

// The Edge persona's weight readings, from the same builder the dev seed uses: values at both
// limits and a note at full length.
export const EdgePersona = meta.story({
  beforeEach: ({ msw }) => {
    const anchor = new Date("2026-03-01T09:30:00Z");
    const story = edgeReadings({ anchor, timeZone: StoryTimeZone.StJohns, seed: 5 });
    msw.use(
      listReadings(
        seedReadingOutputs(story, anchor).filter(({ measurement }) => measurement === "weight"),
      ),
    );
  },
  play: async ({ canvas }) => {
    const region = await canvas.findByRole("region", { name: "Readings" });
    await expect(await within(region).findByText("400.0 kg")).toBeVisible();
    await expect(within(region).getByText("20.0 kg")).toBeVisible();
    await expect(within(region).getByText(/^Weighed after a long café ride/)).toBeVisible();
  },
});
