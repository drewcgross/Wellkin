import { HttpResponse, http } from "msw";
import { useEffect, useState } from "react";
import { expect } from "storybook/test";
import preview from "./preview.tsx";
import { STORY_RESPONSE_DELAY_MS } from "./response-delay.ts";

// Proves the MSW wiring every data-fetching story relies on: a story registers handlers in
// beforeEach, and the component's real fetch is answered by them, never by a real service.
function Greeting() {
  const [name, setName] = useState<string | null>(null);
  useEffect(() => {
    const controller = new AbortController();
    fetch("/api/greeting", { signal: controller.signal })
      .then((response) => response.text())
      .then(setName)
      .catch(() => {});
    return () => controller.abort();
  }, []);
  return <p>{name === null ? "Loading" : `Hello, ${name}`}</p>;
}

const meta = preview.meta({ title: "Storybook/MSW", component: Greeting });

export const MockedResponse = meta.story({
  beforeEach: ({ msw }) => {
    msw.use(http.get("/api/greeting", () => HttpResponse.text("Ada")));
  },
  play: async ({ canvas }) => {
    await expect(await canvas.findByText("Hello, Ada")).toBeVisible();
  },
});

const timedGreeting = async () => {
  const started = performance.now();
  await fetch("/api/greeting");
  return performance.now() - started;
};

// A real network never answers instantly: a mocked response waits a short while by default, so a
// story sees the loading and refetch ordering the app meets outside Storybook.
export const ResponseWaitsByDefault = meta.story({
  beforeEach: ({ msw }) => {
    msw.use(http.get("/api/greeting", () => HttpResponse.text("Ada")));
  },
  play: async () => {
    await expect(await timedGreeting()).toBeGreaterThanOrEqual(STORY_RESPONSE_DELAY_MS);
  },
});

// A story sets its own wait with the `responseDelay` parameter; 0 opts out.
export const ResponseWaitIsAParameter = meta.story({
  parameters: { responseDelay: 300 },
  beforeEach: ({ msw }) => {
    msw.use(http.get("/api/greeting", () => HttpResponse.text("Ada")));
  },
  play: async () => {
    await expect(await timedGreeting()).toBeGreaterThanOrEqual(300);
  },
});
