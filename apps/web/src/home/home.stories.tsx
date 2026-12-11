import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { delay, HttpResponse, http } from "msw";
import { expect, userEvent } from "storybook/test";
import preview from "../../../../.storybook/preview.tsx";
import { Home } from "./home.tsx";

const USER_GET = "/api/capabilities/core/user/get";

const ada = () => HttpResponse.json({ ok: true, value: { displayName: "Ada" } });
const unavailable = () =>
  HttpResponse.json(
    { ok: false, error: { code: "unavailable", message: "Down" } },
    { status: 503 },
  );

const meta = preview.meta({
  title: "App/Home",
  component: Home,
  // A fresh cache per story, and no retries, so a failure renders at once.
  decorators: [
    (Story) => (
      <QueryClientProvider
        client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}
      >
        <Story />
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
