import { HttpResponse, http } from "msw";
import { useEffect, useState } from "react";
import { expect } from "storybook/test";
import preview from "./preview.tsx";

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
