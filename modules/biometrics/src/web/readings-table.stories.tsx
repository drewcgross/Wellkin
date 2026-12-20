import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { ClientProvider, createClient } from "@wellkin/client";
import { coreCatalogue, createTextRenderer } from "@wellkin/core";
import { ClockProvider, TextProvider, Toaster, toast } from "@wellkin/core/web";
import { HttpResponse, http, type HttpHandler } from "msw";
import { MemoryRouter } from "react-router";
import { expect, screen, userEvent, waitFor, within } from "storybook/test";
import { z } from "zod";
import { heldResponse } from "../../../../.storybook/held-response.ts";
import preview from "../../../../.storybook/preview.tsx";
import { storyClock } from "../../../../.storybook/story-clock.ts";
import { StoryTimeZone } from "../../../../.storybook/time-zones.ts";
import { biometricsMessages } from "../../messages.ts";
import { isRecorded } from "./display.ts";
import { edgeReadings, measurementList, readingOf, seedReadingOutputs } from "../../seed.ts";
import { ReadingsTable } from "./readings-table.tsx";
import { StoryFormats } from "../../../../.storybook/date-time-formats.ts";

const API = "/api/capabilities/modules/biometrics";

const listBody = z.object({
  to: z.string().optional(),
  cursor: z.string().optional(),
  limit: z.number(),
});

const prefs = {
  unitSystem: "metric",
  timeZone: StoryTimeZone.Kathmandu,
  ...StoryFormats.Default,
} as const;
const weight = (() => {
  const measurement = measurementList()
    .items.filter(isRecorded)
    .find(({ id }) => id === "weight");
  if (!measurement) throw new Error("The catalogue has no weight measurement");
  return measurement;
})();

const renderText = createTextRenderer({ bundled: { ...coreCatalogue, ...biometricsMessages } });

function Readings() {
  return (
    <QueryClientProvider
      client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}
    >
      <ClientProvider client={createClient()}>
        <ClockProvider clock={storyClock}>
          <TextProvider render={renderText}>
            <MemoryRouter>
              <ReadingsTable measurement={weight} prefs={prefs} />
            </MemoryRouter>
            <Toaster />
          </TextProvider>
        </ClockProvider>
      </ClientProvider>
    </QueryClientProvider>
  );
}

type Reading = ReturnType<typeof readingOf>;

const ok = (value: unknown) => HttpResponse.json({ ok: true, value });
const failure = (code = "internal", status = 500) =>
  HttpResponse.json({ ok: false, error: { code, message: "Failed" } }, { status });

/** A fake `listReadings` answer over `readings`: newest first, honouring `to`, `cursor`, `limit`. */
async function answerList(readings: Reading[], request: Request): Promise<Response> {
  const { to, cursor, limit } = listBody.parse(await request.json());
  const matching = readings
    .toSorted((a, b) => b.takenAt.localeCompare(a.takenAt))
    .filter(({ takenAt }) => to === undefined || takenAt < to);
  // The fake's cursor is an offset; the real one is opaque.
  const start = cursor === undefined ? 0 : Number(cursor);
  const end = start + limit;
  return ok({
    items: matching.slice(start, end),
    nextCursor: end < matching.length ? String(end) : null,
  });
}

const listReadings = (readings: Reading[]): HttpHandler =>
  http.post(`${API}/listReadings`, ({ request }) => answerList(readings, request));

/** A fake API over `readings` that removes them on `deleteReading`, keeping the requests. */
function removableReadings(readings: Reading[], answer?: () => Response) {
  let current = readings;
  const requests: unknown[] = [];
  const handlers = [
    http.post(`${API}/listReadings`, ({ request }) => answerList(current, request)),
    http.post(`${API}/deleteReading`, async ({ request }) => {
      const body = z
        .object({ id: z.string(), expectedVersion: z.number() })
        .parse(await request.json());
      requests.push(body);
      if (answer) return answer();
      current = current.filter(({ id }) => id !== body.id);
      return ok({ id: body.id, version: body.expectedVersion + 1, recordingDeleted: true });
    }),
  ];
  return {
    handlers,
    requests,
    /** Stands in for a change made elsewhere. */
    replace: (changed: Reading[]) => {
      current = changed;
    },
  };
}

const meta = preview.meta({
  title: "Biometrics/Readings table",
  component: Readings,
  beforeEach: () => () => toast.dismissAll(),
});

const toastRegion = () => within(document.body).getByRole("region", { name: /Notifications/ });

/** The table's reading rows (not its header row), each as its cells' text. */
const rowsOf = (region: HTMLElement) =>
  within(region)
    .getAllByRole("row")
    .filter((row) => within(row).queryAllByRole("cell").length > 0)
    .map((row) =>
      within(row)
        .getAllByRole("cell")
        .map((cell) => cell.textContent),
    );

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

/** Releases Loading's held readings. */
let releaseReadings = () => {};

// While the readings load: nothing for the first moment so a fast load never flashes, then the
// shared loading spinner under the heading, never the empty state; the rows replace it.
export const Loading = meta.story({
  beforeEach: ({ msw }) => {
    const held = heldResponse();
    releaseReadings = held.release;
    const readings = [readingOf("weight", 81.6, "2026-02-27T08:00:00.000Z")];
    msw.use(
      http.post(`${API}/listReadings`, async ({ request }) => {
        await held.arrived;
        return answerList(readings, request);
      }),
    );
  },
  play: async ({ canvas }) => {
    const region = await canvas.findByRole("region", { name: "Readings" });
    await expect(within(region).queryByRole("status")).toBeNull();
    await expect(await within(region).findByRole("status", { name: "Loading" })).toBeVisible();
    await expect(within(region).queryByText("Readings you record appear here.")).toBeNull();

    releaseReadings();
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

// A failed load says so in place, with Try again.
export const LoadFailed = meta.story({
  beforeEach: ({ msw }) => {
    let attempts = 0;
    const readings = [readingOf("weight", 81.6, "2026-02-27T08:00:00.000Z")];
    msw.use(
      http.post(`${API}/listReadings`, ({ request }) => {
        attempts += 1;
        return attempts === 1 ? failure() : answerList(readings, request);
      }),
    );
  },
  play: async ({ canvas }) => {
    const region = await canvas.findByRole("region", { name: "Readings" });
    const alert = await within(region).findByRole("alert");
    await expect(alert).toHaveTextContent("Couldn't load readings. Your data is safe.");

    await userEvent.click(within(alert).getByRole("button", { name: "Try again" }));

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

const toRemove = [
  readingOf("weight", 81.64, "2026-02-28T02:15:00.000Z", { version: 3 }),
  readingOf("weight", 82.9, "2026-02-20T08:00:00.000Z"),
];
let removal = removableReadings(toRemove);

// Remove is destructive, set apart below a rule as the menu's last item. It asks first; once
// confirmed the reading is gone and focus moves to the heading.
export const Remove = meta.story({
  beforeEach: ({ msw }) => {
    removal = removableReadings(toRemove);
    msw.use(...removal.handlers);
  },
  play: async ({ canvas }) => {
    const region = await canvas.findByRole("region", { name: "Readings" });
    await userEvent.click(
      await within(region).findByRole("button", { name: "Actions for 81.6 kg on Feb 28" }),
    );
    const menu = await screen.findByRole("menu");
    const roles = [...menu.children].map((child) => child.getAttribute("role"));
    await expect(roles).toEqual(["menuitem", "separator", "menuitem"]);
    await expect(menu.lastElementChild).toHaveTextContent("Remove");
    await userEvent.click(await screen.findByRole("menuitem", { name: "Remove" }));

    const dialog = await screen.findByRole("alertdialog", { name: "Remove this reading?" });
    await expect(dialog).toHaveAccessibleDescription(
      "81.6 kg on Feb 28 is removed. This can't be undone.",
    );
    await userEvent.click(within(dialog).getByRole("button", { name: "Remove" }));

    await within(toastRegion()).findByText("Reading removed");
    await expect(removal.requests).toEqual([{ id: toRemove[0]?.id, expectedVersion: 3 }]);
    await waitFor(() => expect(rowsOf(region)).toEqual([["Feb 20", "", "82.9 kg", ""]]));
    await expect(within(region).getByRole("heading", { name: "Readings" })).toHaveFocus();
  },
});

// Cancelling the confirm removes nothing and returns focus to the reading's ⋯ button.
export const RemoveCancelled = meta.story({
  beforeEach: ({ msw }) => {
    removal = removableReadings(toRemove);
    msw.use(...removal.handlers);
  },
  play: async ({ canvas }) => {
    const region = await canvas.findByRole("region", { name: "Readings" });
    const actions = await within(region).findByRole("button", {
      name: "Actions for 81.6 kg on Feb 28",
    });
    await userEvent.click(actions);
    await userEvent.click(await screen.findByRole("menuitem", { name: "Remove" }));
    await screen.findByRole("alertdialog");

    await userEvent.keyboard("{Escape}");

    await waitFor(() => expect(screen.queryByRole("alertdialog")).toBeNull());
    await waitFor(() => expect(actions).toHaveFocus());
    await expect(removal.requests).toEqual([]);
    await expect(rowsOf(region)).toHaveLength(2);
  },
});

// A failed remove keeps the reading and offers Retry, which sends the same request.
export const RemoveFailed = meta.story({
  beforeEach: ({ msw }) => {
    removal = removableReadings(toRemove, () => failure());
    msw.use(...removal.handlers);
  },
  play: async ({ canvas }) => {
    const region = await canvas.findByRole("region", { name: "Readings" });
    await userEvent.click(
      await within(region).findByRole("button", { name: "Actions for 81.6 kg on Feb 28" }),
    );
    await userEvent.click(await screen.findByRole("menuitem", { name: "Remove" }));
    await userEvent.click(await screen.findByRole("button", { name: "Remove" }));

    const toasts = toastRegion();
    await within(toasts).findByText("Something went wrong. Nothing was saved.");
    await userEvent.click(within(toasts).getByRole("button", { name: "Retry" }));

    await waitFor(() => expect(removal.requests).toHaveLength(2));
    await expect(removal.requests[1]).toEqual(removal.requests[0]);
    await expect(rowsOf(region)).toHaveLength(2);
  },
});

// The ⋯ menu works from the keyboard: Enter opens it on Correct, the arrows move between its
// items, Enter on Correct opens the reading's form in place, and Esc closes it, returning focus
// to the ⋯ button.
export const CorrectByKeyboard = meta.story({
  beforeEach: ({ msw }) => {
    msw.use(listReadings(toRemove));
  },
  play: async ({ canvas }) => {
    const region = await canvas.findByRole("region", { name: "Readings" });
    const actions = await within(region).findByRole("button", {
      name: "Actions for 81.6 kg on Feb 28",
    });
    actions.focus();
    await userEvent.keyboard("{Enter}");
    const correct = await screen.findByRole("menuitem", { name: "Correct" });
    await waitFor(() => expect(correct).toHaveFocus());
    await userEvent.keyboard("{ArrowDown}");
    await expect(screen.getByRole("menuitem", { name: "Remove" })).toHaveFocus();
    await userEvent.keyboard("{ArrowUp}");
    await expect(correct).toHaveFocus();
    await userEvent.keyboard("{Enter}");

    const form = await within(region).findByRole("form", { name: "Correct reading" });
    await expect(within(form).getByRole("textbox", { name: "Weight" })).toHaveValue("81.6");
    await userEvent.keyboard("{Escape}");

    await waitFor(() =>
      expect(within(region).queryByRole("form", { name: "Correct reading" })).toBeNull(),
    );
    await waitFor(() =>
      expect(
        within(region).getByRole("button", { name: "Actions for 81.6 kg on Feb 28" }),
      ).toHaveFocus(),
    );
  },
});

// Removing a reading that changed since it was shown fails with a reload prompt; Reload shows the
// newer reading, still there.
export const RemoveConflict = meta.story({
  beforeEach: ({ msw }) => {
    removal = removableReadings(toRemove, () => failure("conflict", 409));
    msw.use(...removal.handlers);
  },
  play: async ({ canvas }) => {
    const region = await canvas.findByRole("region", { name: "Readings" });
    await userEvent.click(
      await within(region).findByRole("button", { name: "Actions for 81.6 kg on Feb 28" }),
    );
    await userEvent.click(await screen.findByRole("menuitem", { name: "Remove" }));
    await userEvent.click(await screen.findByRole("button", { name: "Remove" }));

    const toasts = toastRegion();
    await within(toasts).findByText(
      "This changed since you opened it. Reload to see the latest version.",
    );
    const [changed, other] = toRemove;
    if (!changed || !other) throw new Error("toRemove has two readings");
    removal.replace([{ ...changed, note: "Changed elsewhere", version: 4 }, other]);
    await userEvent.click(within(toasts).getByRole("button", { name: "Reload" }));

    await expect(
      await within(region).findByRole("cell", { name: "Changed elsewhere" }),
    ).toBeVisible();
    await expect(rowsOf(region)).toHaveLength(2);
  },
});
