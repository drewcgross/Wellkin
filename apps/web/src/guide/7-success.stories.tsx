// UI_COMPOSITION_BEHAVIOUR.md section 7, Success, illustrated for the companion in
// docs/reference/ui-composition. Each story is one image: its play leaves the screen as shot.
import { Button, Dialog } from "@wellkin/core/web";
import { createRoot, type Root } from "react-dom/client";
import { expect, screen, userEvent, waitFor, within } from "storybook/test";
import preview from "../../../../.storybook/preview.tsx";
import { LAZY_LOAD_TIMEOUT_MS } from "../../../../.storybook/lazy-load.ts";
import { frameHandlers } from "../frame/app-frame.fixtures.tsx";
import { GuideApp } from "./guide.fixtures.tsx";
import { PERSONAL_DETAILS, personalDetailsHandlers } from "./personal-details.fixtures.ts";

const meta = preview.meta({
  title: "Guide/7 Application states and feedback/Success",
  component: GuideApp,
  parameters: { layout: "fullscreen" },
  args: { path: PERSONAL_DETAILS },
  beforeEach: ({ msw }) => {
    msw.use(...personalDetailsHandlers(), ...frameHandlers());
  },
});

/** Ada gives a preferred name on Personal details and saves it. */
async function savePreferredName(canvas: ReturnType<typeof within>) {
  const preferred = await canvas.findByRole(
    "textbox",
    { name: "Preferred name" },
    { timeout: LAZY_LOAD_TIMEOUT_MS },
  );
  await userEvent.type(preferred, "Addie");
  const save = canvas.getByRole("button", { name: "Save" });
  await userEvent.click(save);
  await expect(await canvas.findByText("Personal details saved")).toBeVisible();
  // The shot shows the result, not where focus was left.
  save.blur();
  return preferred;
}

/**
 * Ada saved a preferred name: it stays in its field as saved, and the save bar says Personal
 * details saved beside Save. Nothing to dismiss; she carries on.
 */
export const Correct = meta.story({
  play: async ({ canvas }) => {
    const preferred = await savePreferredName(canvas);
    await expect(preferred).toHaveValue("Addie");
    await expect(canvas.getByRole("button", { name: "Save" })).toBeDisabled();
    await expect(screen.queryByRole("dialog")).toBeNull();
  },
});

// The dialog the Avoid story opens over the page, unmounted after the story.
let confirmation: Root | undefined;

/** A modal confirmation that the save worked, which Ada must close to carry on. */
function SavedDialog({ onClose }: { onClose: () => void }) {
  return (
    <Dialog title="Personal details saved" onClose={onClose}>
      <p>Your changes are saved.</p>
      <Button className="self-end" onClick={onClose}>
        Close
      </Button>
    </Dialog>
  );
}

/**
 * Avoid: a confirmation Ada must dismiss. The save worked and shows in place, yet a dialog stops her
 * until she closes it. The app confirms in the save bar; the play opens this dialog to draw it.
 */
export const AvoidConfirmationToDismiss = meta.story({
  beforeEach: () => () => {
    confirmation?.unmount();
    confirmation = undefined;
  },
  play: async ({ canvas, canvasElement }) => {
    await savePreferredName(canvas);
    const holder = document.createElement("div");
    canvasElement.append(holder);
    confirmation = createRoot(holder);
    confirmation.render(<SavedDialog onClose={() => confirmation?.unmount()} />);
    const dialog = await screen.findByRole("dialog", { name: "Personal details saved" });
    await waitFor(() => expect(dialog).toBeVisible());
    await expect(within(dialog).getByText("Your changes are saved.")).toBeVisible();
  },
});
