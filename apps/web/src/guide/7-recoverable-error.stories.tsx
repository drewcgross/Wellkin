// UI_COMPOSITION_BEHAVIOUR.md section 7, Recoverable error, illustrated for the companion in
// docs/reference/ui-composition. Each story is one image: its play leaves the screen as shot.
import { CircleAlert } from "lucide-react";
import { HttpResponse, http } from "msw";
import { expect, userEvent, within } from "storybook/test";
import preview from "../../../../.storybook/preview.tsx";
import { LAZY_LOAD_TIMEOUT_MS } from "../../../../.storybook/lazy-load.ts";
import { frameHandlers } from "../frame/app-frame.fixtures.tsx";
import { measurementHandlers } from "./biometrics.fixtures.ts";
import { drawn } from "./drawn.fixtures.tsx";
import { GuideApp } from "./guide.fixtures.tsx";
import { PERSONAL_DETAILS, personalDetailsHandlers } from "./personal-details.fixtures.ts";

const meta = preview.meta({
  title: "Guide/7 Application states and feedback/Recoverable error",
  component: GuideApp,
  parameters: { layout: "fullscreen" },
  args: { path: PERSONAL_DETAILS },
  beforeEach: ({ msw }) => {
    msw.use(...personalDetailsHandlers(), ...frameHandlers());
  },
});

// Ada's year of birth with one digit slipped: a date in the future, which the form refuses.
const SLIPPED = "2090-04-12";

/** Ada changes her date of birth to `SLIPPED` and tries to save it. Returns the field. */
async function saveSlippedDate(canvas: ReturnType<typeof within>) {
  const born = await canvas.findByLabelText(
    "Date of birth (optional)",
    {},
    { timeout: LAZY_LOAD_TIMEOUT_MS },
  );
  await userEvent.clear(born);
  await userEvent.type(born, SLIPPED);
  const save = canvas.getByRole("button", { name: "Save" });
  await userEvent.click(save);
  await expect(born).toHaveAccessibleDescription("Enter a date that isn't in the future.");
  // The shot shows the error, not where focus was left.
  save.blur();
  return born;
}

/**
 * The form refused a date of birth in the future: Ada's date stays as she typed it, and what to do
 * sits under that field in plain words. The rest of the form keeps working.
 */
export const Correct = meta.story({
  play: async ({ canvas }) => {
    const born = await saveSlippedDate(canvas);
    await expect(born).toHaveValue(SLIPPED);
    await expect(born).toHaveAttribute("aria-invalid", "true");
    await expect(canvas.getByText("Enter a date that isn't in the future.")).toBeVisible();
  },
});

/**
 * Avoid: losing what Ada entered, with the error away from its field. Her date of birth is cleared,
 * and what to do sits at the top of the page, naming no field, so she must find the field and type
 * the date again. The app keeps the date and puts the error under it; the play moves the error and
 * clears the field to draw this.
 */
export const AvoidInputLostAndErrorAwayFromItsField = meta.story({
  play: async ({ canvas }) => {
    const born = await saveSlippedDate(canvas);
    if (!(born instanceof HTMLInputElement)) throw new Error("Date of birth is an input");
    const message = canvas.getByText("Enter a date that isn't in the future.");
    // Hidden, not removed: the app still owns it.
    message.hidden = true;
    born.removeAttribute("aria-describedby");
    born.removeAttribute("aria-invalid");
    born.classList.replace("border-error", "border-border-strong");
    born.classList.replace("border-2", "border");
    born.value = "";
    const atTheTop = drawn(
      <p className="text-error flex items-center gap-2 font-semibold">
        <CircleAlert aria-hidden className="size-5" />
        Enter a date that isn't in the future.
      </p>,
    );
    canvas.getByRole("heading", { level: 2, name: "Personal details" }).after(atTheTop);
    await expect(born).toHaveValue("");
    await expect(born).not.toHaveAccessibleDescription();
    await expect(message).not.toBeVisible();
    await expect(atTheTop).toBeVisible();
  },
});

/**
 * One part of a page failing leaves the rest working: on Home, Goals' card couldn't load, so it
 * says so in plain words, says Ada's data is safe and offers Try again, while Biometrics' card
 * beside it shows her latest values as usual.
 */
export const CorrectOnePartFailing = meta.story({
  args: { path: "/" },
  beforeEach: ({ msw }) => {
    msw.use(
      ...measurementHandlers(),
      http.post("/api/capabilities/modules/biometrics/getOverviewSource", () =>
        HttpResponse.json({ ok: true, value: { trackingGroup: null } }),
      ),
      // A failure, not a dark module: the card offers Try again rather than saying Goals is away.
      http.post("/api/capabilities/modules/goals/listGoals", () =>
        HttpResponse.json(
          { ok: false, error: { code: "internal", message: "Goals failed" } },
          { status: 500 },
        ),
      ),
    );
  },
  play: async ({ canvas }) => {
    await canvas.findByRole("heading", { level: 1, name: "Hello, Ada" });
    const goals = canvas.getByRole("region", { name: "Goals" });
    await expect(
      await within(goals).findByText("Couldn't load this. Your data is safe."),
    ).toBeVisible();
    await expect(within(goals).getByRole("button", { name: "Try again" })).toBeVisible();
    const biometrics = canvas.getByRole("region", { name: "Biometrics" });
    const weight = await within(biometrics).findByRole("link", { name: /Weight/ });
    await expect(weight).toHaveTextContent("81.6 kg");
  },
});
