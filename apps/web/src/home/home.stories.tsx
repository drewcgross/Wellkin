import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { HttpResponse, http } from "msw";
import { expect } from "storybook/test";
import preview from "../../../../.storybook/preview.tsx";
import { Home } from "./home.tsx";

const USER_GET = "/api/capabilities/core/user/get";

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

export const Greeting = meta.story({
  beforeEach: ({ msw }) => {
    msw.use(
      http.post(USER_GET, () => HttpResponse.json({ ok: true, value: { displayName: "Ada" } })),
    );
  },
  play: async ({ canvas }) => {
    await expect(
      await canvas.findByRole("heading", { level: 1, name: "Hello, Ada" }),
    ).toBeVisible();
  },
});

// Without the user's name, Home still has its one heading rather than an empty page.
export const NameUnavailable = meta.story({
  beforeEach: ({ msw }) => {
    msw.use(
      http.post(USER_GET, () =>
        HttpResponse.json(
          { ok: false, error: { code: "unavailable", message: "Down" } },
          { status: 503 },
        ),
      ),
    );
  },
  play: async ({ canvas }) => {
    await expect(await canvas.findByRole("heading", { level: 1, name: "Welcome" })).toBeVisible();
  },
});
