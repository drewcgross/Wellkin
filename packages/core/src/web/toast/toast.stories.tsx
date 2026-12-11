import { expect, fn, userEvent, waitFor, within } from "storybook/test";
import preview from "../../../../../.storybook/preview.tsx";
import { coreCatalogue, createTranslator } from "../../../index.ts";
import { Button } from "../button/button.tsx";
import { errorToastText } from "./error-toast-text.ts";
import { Toaster, toast } from "./toast.tsx";

// A module's own success copy, rendered by the app's translator over every catalogue.
const exampleCatalogue = { "modules.biometrics.readingSaved": "Reading saved" } as const;
const t = createTranslator({ bundled: { ...coreCatalogue, ...exampleCatalogue } });
const retry = fn();

// Stories show toasts through the public API, the way a mutation's onSuccess/onError would.
const meta = preview.meta({
  title: "Core/Toast",
  component: Toaster,
  args: { t },
  // Each story starts with no toasts left over from the previous one.
  beforeEach: () => () => toast.dismissAll(),
});

const region = () => within(document.body).getByRole("region", { name: /Notifications/ });

export const Success = meta.story({
  render: (args) => (
    <>
      <Toaster {...args} />
      <Button
        onClick={() =>
          toast.success<typeof exampleCatalogue>({ key: "modules.biometrics.readingSaved" })
        }
      >
        Save
      </Button>
    </>
  ),
  play: async ({ canvas }) => {
    await userEvent.click(canvas.getByRole("button", { name: "Save" }));
    const toastRegion = region();
    await expect(toastRegion).toHaveAttribute("aria-live", "polite");
    const message = await within(toastRegion).findByText("Reading saved");
    // Icon plus text, never colour alone; the toast fades in, so wait for it to settle.
    await waitFor(() => expect(message.closest("li")?.querySelector("svg")).toBeVisible());
    // Success auto-dismisses after about five seconds.
    await waitFor(() => expect(message).not.toBeInTheDocument(), { timeout: 7_000 });
  },
});

export const ErrorToast = meta.story({
  name: "Error",
  render: (args) => (
    <>
      <Toaster {...args} />
      <Button onClick={() => toast.error(errorToastText("internal"))}>Save</Button>
    </>
  ),
  play: async ({ canvas }) => {
    await userEvent.click(canvas.getByRole("button", { name: "Save" }));
    const toastRegion = region();
    const message = await within(toastRegion).findByText(
      "Something went wrong. Nothing was saved.",
    );
    await expect(within(toastRegion).queryByRole("button", { name: "Retry" })).toBeNull();
    // Errors are sticky: still there well past the success timeout.
    await new Promise((resolve) => setTimeout(resolve, 6_000));
    await expect(message).toBeVisible();
    await userEvent.click(within(toastRegion).getByRole("button", { name: "Dismiss" }));
    await waitFor(() => expect(message).not.toBeInTheDocument());
  },
});

export const ErrorWithRetry = meta.story({
  name: "Error with Retry",
  beforeEach: () => {
    retry.mockClear();
  },
  render: (args) => (
    <>
      <Toaster {...args} />
      <Button onClick={() => toast.error(errorToastText("unavailable"), { onRetry: retry })}>
        Save
      </Button>
    </>
  ),
  play: async ({ canvas }) => {
    await userEvent.click(canvas.getByRole("button", { name: "Save" }));
    const toastRegion = region();
    const message = await within(toastRegion).findByText(
      "This part of Wellkin isn't available right now. Your data is safe.",
    );
    await userEvent.click(within(toastRegion).getByRole("button", { name: "Retry" }));
    await expect(retry).toHaveBeenCalledOnce();
    // Retrying replaces the failure with the retried mutation's own outcome toast.
    await waitFor(() => expect(message).not.toBeInTheDocument());
  },
});
