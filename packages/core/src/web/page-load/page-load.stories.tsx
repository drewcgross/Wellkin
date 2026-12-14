import { expect, fn, userEvent } from "storybook/test";
import preview from "../../../../../.storybook/preview.tsx";
import { PageLoad } from "./page-load.tsx";

const meta = preview.meta({
  title: "Core/PageLoad",
  component: PageLoad,
});

// A load still running: nothing for the first 300ms so a fast load never flashes, then a spinner.
export const Pending = meta.story({
  args: { query: { status: "pending", refetch: () => undefined }, children: () => null },
  play: async ({ canvas }) => {
    await expect(canvas.queryByRole("status", { name: "Loading" })).toBeNull();
    await expect(await canvas.findByRole("status", { name: "Loading" })).toBeVisible();
  },
});

const refetch = fn();

// A failed load replaces the whole page; reads change nothing, so the data is always safe.
export const Failed = meta.story({
  args: { query: { status: "error", refetch }, children: () => null },
  beforeEach: () => {
    refetch.mockClear();
  },
  play: async ({ canvas }) => {
    const alert = canvas.getByRole("alert");
    await expect(alert).toHaveTextContent("Couldn't load this page");
    await expect(alert).toHaveTextContent("Your data is safe.");
    await expect(canvas.getByRole("heading", { level: 1 })).toHaveTextContent(
      "Couldn't load this page",
    );
    await userEvent.click(canvas.getByRole("button", { name: "Try again" }));
    await expect(refetch).toHaveBeenCalledOnce();
  },
});
