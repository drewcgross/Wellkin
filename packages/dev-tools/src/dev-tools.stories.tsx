import { QueryClient, useQueryClient } from "@tanstack/react-query";
import { DEV_USER_STORAGE_KEY } from "@wellkin/core";
import { HttpResponse, http } from "msw";
import { expect, fn, spyOn, userEvent, waitFor, within } from "storybook/test";
import preview from "../../../.storybook/preview.tsx";
import { DevTools } from "./dev-tools.tsx";

const NOVA = "0b8f8a6e-1c1e-5a39-9d3e-1f6f2b0f0001";
const IKE = "0b8f8a6e-1c1e-5a39-9d3e-1f6f2b0f0004";

const devUsers = [
  {
    id: NOVA,
    displayName: "Nova New",
    persona: "new",
    purpose: "First run: no data anywhere, every empty state.",
    tags: ["empty"],
    unitSystem: "metric",
  },
  {
    id: IKE,
    displayName: "Ike Imperial",
    persona: "imperial-far-tz",
    purpose: "Imperial units in a timezone far from UTC.",
    tags: ["far timezone"],
    unitSystem: "imperial",
  },
];

const appQueryClient = new QueryClient();

/** Stands in for the app; it must see the app's cache, never the toolbar's own. */
function App() {
  return <p>{useQueryClient() === appQueryClient ? "The app" : "The app on the wrong cache"}</p>;
}

const meta = preview.meta({
  title: "Dev/DevTools",
  component: DevTools,
  args: { queryClient: appQueryClient, navigate: fn(), children: <App /> },
  beforeEach: ({ msw }) => {
    msw.use(http.get("/api/dev/users", () => HttpResponse.json(devUsers)));
    localStorage.removeItem(DEV_USER_STORAGE_KEY);
    return () => localStorage.removeItem(DEV_USER_STORAGE_KEY);
  },
});

// The pill opens a list of every persona with its purpose, unit system and tags.
export const ListsPersonas = meta.story({
  beforeEach: () => {
    localStorage.setItem(DEV_USER_STORAGE_KEY, IKE);
  },
  play: async ({ canvas, args }) => {
    await userEvent.click(await canvas.findByRole("button", { name: "DEV · Ike Imperial" }));

    const panel = within(await canvas.findByRole("region", { name: "Dev user switcher" }));
    const ike = await panel.findByRole("button", { name: /Ike Imperial/ });
    await expect(ike).toHaveAttribute("aria-pressed", "true");
    await expect(ike).toHaveTextContent("Imperial units in a timezone far from UTC.");
    await expect(ike).toHaveTextContent("imperial · far timezone");
    await expect(ike).toHaveTextContent("far timezone");
    const nova = panel.getByRole("button", { name: /Nova New/ });
    await expect(nova).toHaveAttribute("aria-pressed", "false");
    await expect(nova).toHaveTextContent("metric · empty");
    await expect(args.navigate).not.toHaveBeenCalled();
  },
});

// Switching discards every cached query, stores the new user and returns Home.
export const SwitchUser = meta.story({
  beforeEach: () => {
    localStorage.setItem(DEV_USER_STORAGE_KEY, NOVA);
  },
  play: async ({ canvas, args, canvasElement }) => {
    const clear = spyOn(appQueryClient, "clear");
    const app = await canvas.findByText("The app");
    await userEvent.click(await canvas.findByRole("button", { name: "DEV · Nova New" }));
    await userEvent.click(await canvas.findByRole("button", { name: /Ike Imperial/ }));

    await waitFor(() => expect(args.navigate).toHaveBeenCalledWith("/"));
    await expect(clear).toHaveBeenCalledOnce();
    // The app was remounted, so its queries start afresh as the new user.
    await expect(app).not.toBeInTheDocument();
    await expect(canvas.getByText("The app")).toBeVisible();
    await expect(localStorage.getItem(DEV_USER_STORAGE_KEY)).toBe(IKE);
    await expect(
      within(canvasElement).getByRole("button", { name: "DEV · Ike Imperial" }),
    ).toBeVisible();
    clear.mockRestore();
  },
});

// A fresh browser has no stored user: the first persona is selected before the app renders.
export const AutoSelectsFirst = meta.story({
  play: async ({ canvas }) => {
    await expect(await canvas.findByText("The app")).toBeVisible();
    await expect(localStorage.getItem(DEV_USER_STORAGE_KEY)).toBe(NOVA);
    await expect(await canvas.findByRole("button", { name: "DEV · Nova New" })).toBeVisible();
  },
});

// Without the persona list the app still renders, and the panel says why the list is missing.
export const UsersUnavailable = meta.story({
  beforeEach: ({ msw }) => {
    msw.use(http.get("/api/dev/users", () => new HttpResponse(null, { status: 404 })));
  },
  play: async ({ canvas }) => {
    await expect(await canvas.findByText("The app")).toBeVisible();
    await userEvent.click(canvas.getByRole("button", { name: "DEV" }));
    await expect(await canvas.findByText(/Couldn't load \/api\/dev\/users/)).toBeVisible();
  },
});
