// UI_COMPOSITION_BEHAVIOUR.md section 6, Contextual interaction: its Avoid items, illustrated for
// the companion in docs/reference/ui-composition beside the Correct images in
// 6-contextual-interaction.stories.tsx. Each story is one image: its play leaves the screen as shot.
import { Button, ContextualPanel, Dialog, FormField, Sheet } from "@wellkin/core/web";
import { HttpResponse, http } from "msw";
import { useCallback, useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { expect, screen, userEvent, waitFor, within } from "storybook/test";
import preview from "../../../../.storybook/preview.tsx";
import { ADA_ID, frameHandlers, USER_GET } from "../frame/app-frame.fixtures.tsx";
import { Home } from "../home/home.tsx";
import { Preferences } from "../preferences/preferences.tsx";
import { goalHandlers, weightHandlers } from "./6-weight.fixtures.ts";
import { GuideApp } from "./guide.fixtures.tsx";

const meta = preview.meta({
  title: "Guide/6 Interaction patterns/Contextual interaction",
  component: GuideApp,
  parameters: { layout: "fullscreen" },
  beforeEach: ({ msw }) => {
    // First match wins: these answer before the frame's empty Biometrics.
    msw.use(...weightHandlers(), ...goalHandlers(), ...frameHandlers());
  },
});

/** Preferences, with a dialog over it saying only that they were saved. */
function SavedInADialog() {
  const [open, setOpen] = useState(true);
  return (
    <>
      <Preferences />
      {open && (
        <Dialog title="Preferences saved" onClose={() => setOpen(false)}>
          <p>Your preferences are saved.</p>
          <div className="flex justify-end">
            <Button onClick={() => setOpen(false)}>Close</Button>
          </div>
        </Dialog>
      )}
    </>
  );
}

/**
 * Avoid: a dialog that only says something a message on the page could say. Ada must dismiss it
 * before she can carry on, though the save bar beside Save could have said it in place.
 */
export const AvoidDialogThatOnlySaysSomething = meta.story({
  args: { path: "/account/preferences", page: <SavedInADialog /> },
  play: async ({ canvas }) => {
    await canvas.findByRole("heading", { level: 2, name: "Preferences" });
    const dialog = await screen.findByRole("dialog", { name: "Preferences saved" });
    await expect(within(dialog).getByText("Your preferences are saved.")).toBeVisible();
    await expect(within(dialog).queryAllByRole("textbox")).toEqual([]);
  },
});

/** Home, with a new recording in a sheet and, over the sheet, a dialog it opened. */
function DialogOverASheet() {
  const [choosing, setChoosing] = useState(false);
  return (
    <>
      <Home />
      <Sheet title="New recording" onClose={() => undefined}>
        <div className="flex flex-col gap-4 px-6">
          <FormField
            label={{ key: "modules.biometrics.measurement.weight" }}
            unit="kg"
            inputMode="decimal"
          />
          <div>
            <Button variant="secondary" onClick={() => setChoosing(true)}>
              Choose measurements
            </Button>
          </div>
          {choosing && (
            <Dialog title="Choose measurements" onClose={() => setChoosing(false)}>
              <fieldset className="flex flex-col gap-2">
                <legend className="sr-only">Measurements</legend>
                {["Weight", "Waist", "Body fat"].map((name) => (
                  <label key={name} className="flex items-center gap-2">
                    <input type="checkbox" defaultChecked={name === "Weight"} />
                    {name}
                  </label>
                ))}
              </fieldset>
              <div className="flex justify-end gap-2">
                <Button variant="secondary" onClick={() => setChoosing(false)}>
                  Cancel
                </Button>
                <Button onClick={() => setChoosing(false)}>Add measurements</Button>
              </div>
            </Dialog>
          )}
        </div>
      </Sheet>
    </>
  );
}

/**
 * Avoid: a modal opening another modal. Choosing measurements opens a dialog over the recording
 * sheet, so Ada is two layers away from the page and must close each in turn; the sheet could ask
 * within itself.
 */
export const AvoidModalOpeningAnotherModal = meta.story({
  args: { path: "/", page: <DialogOverASheet /> },
  play: async () => {
    const sheet = await screen.findByRole("dialog", { name: "New recording" });
    await userEvent.click(within(sheet).getByRole("button", { name: "Choose measurements" }));
    const dialog = await screen.findByRole("dialog", { name: "Choose measurements" });
    await expect(sheet).toContainElement(dialog);
    await expect(sheet).toHaveAttribute("open");
    await expect(dialog).toHaveAttribute("open");
  },
});

/**
 * Home with the page editor beside it as a panel that closes on any click outside it, unsaved
 * wording or not. Drawn into the frame beside the page, where the app's own panel sits.
 */
function ClosesOnAStrayClick() {
  const [beside, setBeside] = useState<HTMLElement | null>(null);
  const [open, setOpen] = useState(true);
  const panel = useRef<HTMLDivElement>(null);
  // Found from inside the page, once it is in the frame's main.
  const findBeside = useCallback(
    (marker: HTMLElement | null) => setBeside(marker?.closest("main")?.parentElement ?? null),
    [],
  );
  useEffect(() => {
    const closeOutside = (event: PointerEvent) => {
      if (event.target instanceof Node && !panel.current?.contains(event.target)) setOpen(false);
    };
    document.addEventListener("pointerdown", closeOutside);
    return () => document.removeEventListener("pointerdown", closeOutside);
  }, []);
  return (
    <>
      <span ref={findBeside} hidden />
      <Home />
      {open &&
        beside &&
        createPortal(
          <div ref={panel} className="flex">
            <ContextualPanel
              heading={{ key: "system.content.dock.title" }}
              subject="Owner: Core"
              closeLabel={{ key: "system.content.dock.close" }}
              onClose={() => setOpen(false)}
            >
              <FormField
                label={{ key: "system.content.editor.wording", values: { number: "2" } }}
                defaultValue="Hello, {name}"
              />
            </ContextualPanel>
          </div>,
          beside,
        )}
    </>
  );
}

const WORDING = "Welcome back, {name}";

/** Ada as an administrator, who has the page editor. */
const administrator = () =>
  http.post(USER_GET, () =>
    HttpResponse.json({ ok: true, value: { id: ADA_ID, administrator: true } }),
  );

/** Types new wording into the page editor, not yet saved; returns the editor. */
async function typeWording(canvas: ReturnType<typeof within>) {
  await canvas.findByRole("heading", { level: 1, name: "Hello, Ada" });
  const editor = canvas.getByRole("complementary", { name: "Page editor" });
  const wording = within(editor).getByRole("textbox", { name: "Wording in version 2" });
  await userEvent.clear(wording);
  await userEvent.type(wording, WORDING.replace("{", "{{"));
  await expect(wording).toHaveValue(WORDING);
  return editor;
}

/**
 * Avoid: closing on a stray click while it holds unsaved input, frame 1. Ada has typed new wording
 * for Home's greeting in the panel and not saved it.
 */
export const AvoidFrame1UnsavedInput = meta.story({
  args: { path: "/", page: <ClosesOnAStrayClick /> },
  beforeEach: ({ msw }) => {
    msw.use(administrator());
  },
  play: async ({ canvas }) => {
    await typeWording(canvas);
  },
});

/**
 * Avoid: closing on a stray click while it holds unsaved input, frame 2. A stray click elsewhere
 * on the screen, which a panel beside the page should leave alone, closed the panel without
 * asking: the wording is lost.
 */
export const AvoidFrame2ClosedByAStrayClick = meta.story({
  args: { path: "/", page: <ClosesOnAStrayClick /> },
  beforeEach: ({ msw }) => {
    msw.use(administrator());
  },
  play: async ({ canvas }) => {
    await typeWording(canvas);
    // A stray click: on the banner, away from anything in it.
    await userEvent.click(canvas.getByRole("banner"));
    await waitFor(() =>
      expect(canvas.queryByRole("complementary", { name: "Page editor" })).toBeNull(),
    );
    await expect(screen.queryByRole("alertdialog")).toBeNull();
    await expect(canvas.queryByDisplayValue(WORDING)).toBeNull();
  },
});
