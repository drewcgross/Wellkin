import { QueryClient, QueryClientProvider, useSuspenseQuery } from "@tanstack/react-query";
import { FailedResult } from "@wellkin/client";
import { createTextRenderer, coreCatalogue } from "@wellkin/core";
import { type DashboardCard, TextProvider, type WebModule } from "@wellkin/core/web";
import { delay, HttpResponse, type HttpHandler, http } from "msw";
import type { ReactNode } from "react";
import { MemoryRouter } from "react-router";
import { expect, userEvent, within } from "storybook/test";
import preview from "../../../../.storybook/preview.tsx";
import { Home } from "./home.tsx";

const USER_GET = "/api/capabilities/core/user/get";
const PERSONAL_DETAILS_GET = "/api/capabilities/system/account/getPersonalDetails";

const ADA_ID = "019ca8bb-b5c0-7000-8000-00000000000a";
const ada = () => HttpResponse.json({ ok: true, value: { id: ADA_ID, administrator: false } });
const ADA_LOVELACE = {
  firstName: "Ada",
  lastName: "Lovelace",
  preferredName: null,
  shortName: "Ada",
  fullName: "Ada Lovelace",
  version: 1,
};
const details = (value: Record<string, unknown>) => () => HttpResponse.json({ ok: true, value });
const adaLovelace = details(ADA_LOVELACE);
const unavailable = () =>
  HttpResponse.json(
    { ok: false, error: { code: "unavailable", message: "Down" } },
    { status: 503 },
  );

const meta = preview.meta({
  title: "App/Home",
  component: Home,
  // No modules unless a story registers some: the greeting stories stay about the greeting.
  args: { modules: [] },
  beforeEach: ({ msw }) => {
    msw.use(http.post(PERSONAL_DETAILS_GET, adaLovelace));
  },
  // A fresh cache per story, and no retries, so a failure renders at once.
  decorators: [
    (Story) => (
      <QueryClientProvider
        client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}
      >
        <MemoryRouter>
          <Story />
        </MemoryRouter>
      </QueryClientProvider>
    ),
  ],
});

/** Records whether a Loading spinner is ever added to the canvas, however briefly. */
function watchForSpinner(canvasElement: HTMLElement) {
  const present = () =>
    canvasElement.querySelector('[role="status"][aria-label="Loading"]') !== null;
  let seen = present();
  const observer = new MutationObserver(() => {
    seen ||= present();
  });
  observer.observe(canvasElement, { childList: true, subtree: true });
  return {
    stop: () => {
      observer.disconnect();
      return seen;
    },
  };
}

// Answered inside the 300ms delay: the greeting appears with no spinner flash.
export const FastLoad = meta.story({
  beforeEach: ({ msw }) => {
    msw.use(
      http.post(USER_GET, async () => {
        await delay(100);
        return ada();
      }),
    );
  },
  play: async ({ canvas, canvasElement }) => {
    const spinner = watchForSpinner(canvasElement);
    await expect(
      await canvas.findByRole("heading", { level: 1, name: "Hello, Ada" }),
    ).toBeVisible();
    await expect(spinner.stop()).toBe(false);
  },
});

// Slower than 300ms: a centred spinner shows until the greeting replaces it.
export const SlowLoad = meta.story({
  beforeEach: ({ msw }) => {
    msw.use(
      http.post(USER_GET, async () => {
        await delay(1_500);
        return ada();
      }),
    );
  },
  play: async ({ canvas }) => {
    await expect(await canvas.findByRole("status", { name: "Loading" })).toBeVisible();
    await expect(
      await canvas.findByRole("heading", { level: 1, name: "Hello, Ada" }, { timeout: 3_000 }),
    ).toBeVisible();
    await expect(canvas.queryByRole("status", { name: "Loading" })).toBeNull();
  },
});

// The greeting uses the short name: the preferred name over the first name.
export const PreferredName = meta.story({
  beforeEach: ({ msw }) => {
    msw.use(
      http.post(USER_GET, ada),
      http.post(
        PERSONAL_DETAILS_GET,
        details({
          firstName: "Margaret",
          lastName: "Hamilton",
          preferredName: "Peggy",
          shortName: "Peggy",
          fullName: "Margaret Hamilton",
          version: 1,
        }),
      ),
    );
  },
  play: async ({ canvas }) => {
    await expect(
      await canvas.findByRole("heading", { level: 1, name: "Hello, Peggy" }),
    ).toBeVisible();
  },
});

// With no preferred or first name, the greeting names no one.
export const NoName = meta.story({
  beforeEach: ({ msw }) => {
    msw.use(
      http.post(USER_GET, ada),
      http.post(
        PERSONAL_DETAILS_GET,
        details({
          firstName: null,
          lastName: "Lovelace",
          preferredName: null,
          shortName: null,
          fullName: "Lovelace",
          version: 1,
        }),
      ),
    );
  },
  play: async ({ canvas }) => {
    await expect(await canvas.findByRole("heading", { level: 1, name: "Hello" })).toBeVisible();
  },
});

// With the account module dark, the greeting drops the name and Home still loads.
export const AccountDark = meta.story({
  beforeEach: ({ msw }) => {
    msw.use(http.post(USER_GET, ada), http.post(PERSONAL_DETAILS_GET, unavailable));
  },
  play: async ({ canvas }) => {
    await expect(await canvas.findByRole("heading", { level: 1, name: "Hello" })).toBeVisible();
    await expect(canvas.queryByRole("alert")).toBeNull();
  },
});

// The first load fails; Try again refetches and the greeting replaces the error.
export const FailureThenRetry = meta.story({
  name: "Failure + retry",
  beforeEach: ({ msw }) => {
    let calls = 0;
    msw.use(http.post(USER_GET, () => (++calls === 1 ? unavailable() : ada())));
  },
  play: async ({ canvas }) => {
    const alert = await canvas.findByRole("alert");
    await expect(alert).toHaveTextContent("Couldn't load this page");
    await expect(alert).toHaveTextContent("Your data is safe.");
    await userEvent.click(canvas.getByRole("button", { name: "Try again" }));
    await expect(
      await canvas.findByRole("heading", { level: 1, name: "Hello, Ada" }),
    ).toBeVisible();
    await expect(canvas.queryByRole("alert")).toBeNull();
  },
});

const Icon = () => null;
const renderText = createTextRenderer({
  bundled: {
    ...coreCatalogue,
    "modules.sleep.name": "Sleep",
    "modules.sleep.card": "Last night",
    "modules.sleep.trend": "Sleep trend",
    "modules.sleep.viewAll": "View all nights",
    "modules.steps.name": "Steps",
  },
});

/** A card that reads through a fake capability and shows whose Home it is on. */
function readingCard(key: string, read: () => Promise<string>) {
  return function Card({ userId }: { userId: string }) {
    const { data } = useSuspenseQuery({ queryKey: [key], queryFn: read });
    return <p>{`${data} for ${userId}`}</p>;
  };
}

function fakeModule(id: string, cards: readonly DashboardCard[]): WebModule {
  return {
    id,
    nav: { path: `/${id}`, icon: Icon, label: `modules.${id}.name` },
    routes: [],
    cards,
    messages: {},
  };
}

const sleep = fakeModule("sleep", [
  {
    id: "last-night",
    title: "modules.sleep.card",
    viewAll: { path: "/sleep/nights", label: "modules.sleep.viewAll" },
    component: readingCard("sleep.lastNight", async () => "7h 40m"),
  },
  {
    id: "trend",
    title: "modules.sleep.trend",
    component: readingCard("sleep.trend", async () => "Steady"),
  },
]);
const darkSteps = fakeModule("steps", [
  {
    id: "today",
    title: "modules.steps.name",
    component: readingCard("steps.today", async () => {
      throw new FailedResult({ code: "unavailable", message: "Capability unavailable" });
    }),
  },
]);

const liveSteps = fakeModule("steps", [
  {
    id: "today",
    title: "modules.steps.name",
    component: readingCard("steps.today", async () => "9,412"),
  },
]);

const withText = (Story: () => ReactNode) => (
  <TextProvider render={renderText}>
    <Story />
  </TextProvider>
);

/** The distinct rows the cards sit in, top to bottom. */
const cardRows = (canvasElement: HTMLElement) =>
  new Set(
    within(canvasElement)
      .getAllByRole("region")
      .map((card) => card.getBoundingClientRect().top),
  );

/** Ada's Home with Sleep's two cards and Steps' one. */
const withCards = {
  args: { modules: [sleep, liveSteps] },
  decorators: [withText],
  beforeEach: ({ msw }: { msw: { use: (...handlers: HttpHandler[]) => void } }) => {
    msw.use(http.post(USER_GET, ada));
  },
};

// One card per dashboard card, in registry order then each module's own order, after the greeting;
// each card gets the user's id.
export const Cards = meta.story({
  ...withCards,
  play: async ({ canvas }) => {
    await expect(await canvas.findByText(`9,412 for ${ADA_ID}`)).toBeVisible();
    await expect(canvas.getAllByRole("heading").map((heading) => heading.textContent)).toEqual([
      "Hello, Ada",
      "Last night",
      "Sleep trend",
      "Steps",
    ]);
    await expect(canvas.getByRole("region", { name: "Last night" })).toHaveTextContent(
      `7h 40m for ${ADA_ID}`,
    );
    // Headings are ordinary text; a card summarising a collection has View all beside it.
    await expect(
      canvas.queryByRole("heading", { name: "Last night" })?.querySelector("a"),
    ).toBeNull();
    await expect(
      within(canvas.getByRole("region", { name: "Last night" })).getByRole("link", {
        name: "View all nights",
      }),
    ).toHaveAttribute("href", "/sleep/nights");
    await expect(
      within(canvas.getByRole("region", { name: "Steps" })).queryByRole("link"),
    ).toBeNull();
  },
});

// On a wide screen the cards sit two to a row.
export const Wide = meta.story({
  ...withCards,
  play: async ({ canvas, canvasElement }) => {
    await canvas.findByText(`9,412 for ${ADA_ID}`);
    await expect(cardRows(canvasElement).size).toBe(2);
  },
});

// On a narrow screen they stack, in the same order.
export const Narrow = meta.story({
  ...withCards,
  globals: { viewport: { value: "mobile1" } },
  play: async ({ canvas, canvasElement }) => {
    await canvas.findByText(`9,412 for ${ADA_ID}`);
    await expect(cardRows(canvasElement).size).toBe(3);
    const [first, , last] = canvas.getAllByRole("region");
    await expect(first).toHaveAccessibleName("Last night");
    await expect(last).toHaveAccessibleName("Steps");
  },
});

// A dark module's card shows unavailable; the rest of Home is unaffected.
export const DarkModule = meta.story({
  args: { modules: [sleep, darkSteps] },
  decorators: [withText],
  beforeEach: ({ msw }) => {
    msw.use(http.post(USER_GET, ada));
  },
  play: async ({ canvas }) => {
    const steps = await canvas.findByRole("region", { name: "Steps" });
    await expect(
      await canvas.findByText("Unavailable right now. Your data is safe."),
    ).toBeVisible();
    await expect(steps).toHaveTextContent("Unavailable right now. Your data is safe.");
    await expect(await canvas.findByText(`7h 40m for ${ADA_ID}`)).toBeVisible();
    await expect(canvas.getByRole("heading", { level: 1, name: "Hello, Ada" })).toBeVisible();
  },
});
