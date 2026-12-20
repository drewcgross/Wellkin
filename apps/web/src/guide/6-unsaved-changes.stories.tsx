// UI_COMPOSITION_BEHAVIOUR.md section 6, Unsaved changes, illustrated for the companion in
// docs/reference/ui-composition. Each story is one image: its play leaves the screen as shot.
import { coreCatalogue, createTextRenderer } from "@wellkin/core";
import { ConfirmDialog, TextProvider } from "@wellkin/core/web";
import { HttpResponse, http } from "msw";
import { useEffect, useRef, useState } from "react";
import { expect, screen, userEvent, within } from "storybook/test";
import preview from "../../../../.storybook/preview.tsx";
import { StoryFormats } from "../../../../.storybook/date-time-formats.ts";
import { LAZY_LOAD_TIMEOUT_MS } from "../../../../.storybook/lazy-load.ts";
import { StoryTimeZone } from "../../../../.storybook/time-zones.ts";
import { frameHandlers } from "../frame/app-frame.fixtures.tsx";
import { GuideApp } from "./guide.fixtures.tsx";

const PREFERENCES = "/account/preferences";
const PREFS_GET = "/api/capabilities/core/prefs/get";

// Ada's saved preferences: metric, so choosing Imperial is the change she hasn't saved.
const metric = {
  unitSystem: "metric",
  timeZone: StoryTimeZone.London,
  ...StoryFormats.Default,
  version: 1,
} as const;

/** Preferences with Imperial chosen in place of the saved Metric, not yet saved. */
async function chooseImperial(canvas: ReturnType<typeof within>) {
  const form = await canvas.findByRole(
    "form",
    { name: "Preferences" },
    { timeout: LAZY_LOAD_TIMEOUT_MS },
  );
  await userEvent.click(await within(form).findByRole("radio", { name: /Imperial/ }));
  await expect(within(form).getByRole("status")).toHaveTextContent("Unsaved changes");
  return form;
}

const meta = preview.meta({
  title: "Guide/6 Interaction patterns/Unsaved changes",
  component: GuideApp,
  parameters: { layout: "fullscreen" },
  args: { path: PREFERENCES },
  beforeEach: ({ msw }) => {
    msw.use(
      http.post(PREFS_GET, () => HttpResponse.json({ ok: true, value: metric })),
      ...frameHandlers(),
    );
  },
});

/**
 * Ada chose Imperial, then Personal details, with the change unsaved. Before she leaves, Wellkin
 * asks over Preferences, in the place she was working: it names the page whose changes would go,
 * says the saved values stay, and Keep editing is the easy way back.
 */
export const Correct = meta.story({
  play: async ({ canvas }) => {
    await chooseImperial(canvas);
    const pages = canvas.getByRole("navigation", { name: "My account" });
    await userEvent.click(within(pages).getByRole("link", { name: "Personal details" }));
    const ask = await screen.findByRole("alertdialog", { name: "Discard unsaved changes?" });
    await expect(ask).toHaveTextContent(
      "Your changes to Preferences aren't saved. Discarding them keeps what was saved before.",
    );
    await expect(within(ask).getByRole("button", { name: "Keep editing" })).toHaveFocus();
    await expect(within(ask).getByRole("button", { name: "Discard changes" })).toBeVisible();
  },
});

// The generic words a warning falls back on when it doesn't know what it protects.
const vagueText = createTextRenderer({
  bundled: {
    ...coreCatalogue,
    "guide.vague.title": "Leave page?",
    "guide.vague.leave": "Leave",
    "guide.vague.stay": "Stay",
  },
});

/** Opens VagueWarning's question, once Ada has made her change. */
let askVaguely = () => {};

/** Preferences in the app, with a warning that asks only whether to leave. */
function VagueWarning() {
  const [open, setOpen] = useState(false);
  const opener = useRef<HTMLElement>(null);
  useEffect(() => {
    askVaguely = () => setOpen(true);
  }, []);
  return (
    <>
      <GuideApp path={PREFERENCES} />
      <TextProvider render={vagueText}>
        <ConfirmDialog
          open={open}
          onOpenChange={setOpen}
          returnFocusTo={opener}
          title={{ key: "guide.vague.title" }}
          description={<span>Changes you made may not be saved.</span>}
          confirmLabel={{ key: "guide.vague.leave" }}
          cancelLabel={{ key: "guide.vague.stay" }}
          onConfirm={() => setOpen(false)}
        />
      </TextProvider>
    </>
  );
}

/**
 * Avoid: a warning that doesn't say what would be lost. Leaving Preferences asks only "Leave
 * page?": it doesn't name the changes at stake or say that what was saved stays, and Leave and
 * Stay don't say what becomes of the change.
 */
export const AvoidWarningThatDoesNotSayWhatWouldBeLost = meta.story({
  render: () => <VagueWarning />,
  play: async ({ canvas }) => {
    await chooseImperial(canvas);
    askVaguely();
    const ask = await screen.findByRole("alertdialog", { name: "Leave page?" });
    await expect(ask).toHaveTextContent("Changes you made may not be saved.");
    await expect(ask).not.toHaveTextContent("Preferences");
    await expect(within(ask).getByRole("button", { name: "Leave" })).toBeVisible();
  },
});
