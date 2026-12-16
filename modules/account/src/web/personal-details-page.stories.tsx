import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { ClientProvider, createClient } from "@wellkin/client";
import { coreCatalogue, createTextRenderer } from "@wellkin/core";
import { ClockProvider, TextProvider, Toaster, toast } from "@wellkin/core/web";
import { HttpResponse, http } from "msw";
import { expect, userEvent, waitFor, within } from "storybook/test";
import { z } from "zod";
import { StoryFormats } from "../../../../.storybook/date-time-formats.ts";
import preview from "../../../../.storybook/preview.tsx";
import { storyClock } from "../../../../.storybook/story-clock.ts";
import { StoryTimeZone } from "../../../../.storybook/time-zones.ts";
import { accountMessages } from "../../messages.ts";
import { PersonalDetailsPage } from "./personal-details-page.tsx";

const API = "/api/capabilities";
const renderText = createTextRenderer({ bundled: { ...coreCatalogue, ...accountMessages } });

// The story clock reads 2026-03-01T09:30Z: 1 March in London, the user's timezone.
const prefs = {
  unitSystem: "metric",
  timeZone: StoryTimeZone.London,
  ...StoryFormats.Default,
  version: 1,
};
const ACCOUNT = { username: "ada.l", email: "ada@example.com" };
const ADA = {
  firstName: "Ada",
  lastName: "Lovelace",
  preferredName: null,
  pronouns: "she/her",
  // 40 on 10 December 2025, so 40 on the story clock's 1 March.
  dateOfBirth: "1985-12-10",
  shortName: "Ada",
  fullName: "Ada Lovelace",
  version: 3,
};
const NO_DETAILS = {
  firstName: null,
  lastName: null,
  preferredName: null,
  pronouns: null,
  dateOfBirth: null,
  shortName: null,
  fullName: null,
  version: 1,
};
type Details = typeof ADA | typeof NO_DETAILS;

function Page() {
  return (
    <QueryClientProvider
      client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}
    >
      <ClientProvider client={createClient()}>
        <TextProvider render={renderText}>
          <ClockProvider clock={storyClock}>
            <PersonalDetailsPage />
            <Toaster />
          </ClockProvider>
        </TextProvider>
      </ClientProvider>
    </QueryClientProvider>
  );
}

const ok = (value: unknown) => HttpResponse.json({ ok: true, value });
const failed = (code: string, status: number, details?: unknown) =>
  HttpResponse.json({ ok: false, error: { code, message: "Failed", details } }, { status });

/**
 * A fake account API over one user's details: records each update and answers it as the server
 * would, or with `updateAnswer`.
 */
function fakeApi(stored: Details, updateAnswer?: () => Response) {
  const updates: Record<string, unknown>[] = [];
  let current: Record<string, unknown> = stored;
  return {
    updates,
    handlers: [
      http.post(`${API}/core/prefs/get`, () => ok(prefs)),
      http.post(`${API}/system/account/getAccount`, () => ok(ACCOUNT)),
      http.post(`${API}/system/account/getAvatar`, () =>
        ok({ choice: "initials", initials: "AL", picture: null }),
      ),
      http.post(`${API}/system/account/getPersonalDetails`, () => ok(current)),
      http.post(`${API}/system/account/updatePersonalDetails`, async ({ request }) => {
        const body = z.record(z.string(), z.unknown()).parse(await request.json());
        updates.push(body);
        if (updateAnswer) return updateAnswer();
        const { expectedVersion, ...details } = body;
        current = { ...current, ...details, version: Number(expectedVersion) + 1 };
        return ok(current);
      }),
    ],
  };
}

let api = fakeApi(ADA);

const meta = preview.meta({
  title: "Account/Personal details",
  component: Page,
  beforeEach: () => () => toast.dismissAll(),
});

const toastRegion = () => within(document.body).getByRole("region", { name: /Notifications/ });
const field = (canvas: ReturnType<typeof within>, name: string) =>
  canvas.findByRole("textbox", { name });
const dateOfBirth = (canvas: ReturnType<typeof within>) =>
  canvas.getByLabelText("Date of birth (optional)");

// The account is shown read-only; the details open as saved, with the age from the date of birth.
export const Filled = meta.story({
  beforeEach: ({ msw }) => {
    api = fakeApi(ADA);
    msw.use(...api.handlers);
  },
  play: async ({ canvas }) => {
    await expect(await field(canvas, "Username")).toHaveValue("ada.l");
    await expect(canvas.getByRole("textbox", { name: "Username" })).toHaveAttribute("readonly");
    await expect(canvas.getByRole("textbox", { name: "Email address" })).toHaveAttribute(
      "readonly",
    );
    await expect(await field(canvas, "First name")).toHaveValue("Ada");
    await expect(canvas.getByRole("textbox", { name: "Preferred name" })).toHaveValue("");
    await expect(canvas.getByRole("textbox", { name: "Pronouns (optional)" })).toHaveValue(
      "she/her",
    );
    await expect(canvas.getByRole("status", { name: "Age" })).toHaveTextContent("40");
    await expect(canvas.getByRole("button", { name: "Save" })).toBeDisabled();
  },
});

// A user who gave nothing sees empty fields, and no age until they give a date of birth.
export const Empty = meta.story({
  beforeEach: ({ msw }) => {
    api = fakeApi(NO_DETAILS);
    msw.use(...api.handlers);
  },
  play: async ({ canvas }) => {
    await expect(await field(canvas, "First name")).toHaveValue("");
    const age = canvas.getByRole("status", { name: "Age" });
    await expect(age).toHaveTextContent("Add a date of birth to see it");

    await userEvent.type(dateOfBirth(canvas), "2000-03-01");
    await expect(age).toHaveTextContent("26");
  },
});

// Save sends every detail against the version shown; an emptied field is sent as null, cleared.
// The saved details then show, with nothing left unsaved.
export const SaveAndClear = meta.story({
  beforeEach: ({ msw }) => {
    api = fakeApi(ADA);
    msw.use(...api.handlers);
  },
  play: async ({ canvas }) => {
    await userEvent.type(await field(canvas, "Preferred name"), "  Countess ");
    await userEvent.clear(canvas.getByRole("textbox", { name: "Pronouns (optional)" }));
    await userEvent.clear(dateOfBirth(canvas));
    await expect(canvas.getByRole("status", { name: "Age" })).toHaveTextContent(
      "Add a date of birth to see it",
    );
    await userEvent.click(canvas.getByRole("button", { name: "Save" }));

    await expect(await within(toastRegion()).findByText("Personal details saved")).toBeVisible();
    await expect(api.updates).toEqual([
      {
        firstName: "Ada",
        lastName: "Lovelace",
        preferredName: "Countess",
        pronouns: null,
        dateOfBirth: null,
        expectedVersion: 3,
      },
    ]);
    await waitFor(() =>
      expect(canvas.getByRole("textbox", { name: "Preferred name" })).toHaveValue("Countess"),
    );
    await expect(canvas.getByRole("button", { name: "Save" })).toBeDisabled();
  },
});

// Discard puts back the saved details and clears an error; with nothing changed, it is disabled.
export const Discard = meta.story({
  beforeEach: ({ msw }) => {
    api = fakeApi(ADA);
    msw.use(...api.handlers);
  },
  play: async ({ canvas }) => {
    const first = await field(canvas, "First name");
    await userEvent.type(first, "‮");
    await userEvent.click(canvas.getByRole("button", { name: "Save" }));
    await expect(first).toHaveAccessibleDescription(
      "Remove line breaks, tabs and hidden formatting characters.",
    );
    await expect(api.updates).toEqual([]);

    const discard = canvas.getByRole("button", { name: "Discard" });
    await userEvent.click(discard);
    await expect(first).toHaveValue("Ada");
    await expect(first).not.toHaveAttribute("aria-invalid");
    await expect(discard).toBeDisabled();
  },
});

// The form checks the capability's rules before sending: lengths, and a date of birth that's
// after today in the user's timezone.
export const RefusedBeforeSending = meta.story({
  beforeEach: ({ msw }) => {
    api = fakeApi(ADA);
    msw.use(...api.handlers);
  },
  play: async ({ canvas }) => {
    const pronouns = await field(canvas, "Pronouns (optional)");
    await userEvent.clear(pronouns);
    await userEvent.type(pronouns, "p".repeat(41));
    await userEvent.clear(dateOfBirth(canvas));
    await userEvent.type(dateOfBirth(canvas), "2026-03-02");
    await userEvent.click(canvas.getByRole("button", { name: "Save" }));

    await expect(pronouns).toHaveAccessibleDescription("Use 40 characters or fewer.");
    await expect(dateOfBirth(canvas)).toHaveAccessibleDescription(
      "Enter a date that isn't in the future.",
    );
    await expect(api.updates).toEqual([]);
  },
});

// A rule the server reports shows on its field, like the form's own.
export const RefusedByTheServer = meta.story({
  beforeEach: ({ msw }) => {
    api = fakeApi(ADA, () =>
      failed("rule_violation", 422, {
        violations: [{ field: "dateOfBirth", rule: "too_long_ago" }],
      }),
    );
    msw.use(...api.handlers);
  },
  play: async ({ canvas }) => {
    await userEvent.type(await field(canvas, "Last name"), "-King");
    await userEvent.click(canvas.getByRole("button", { name: "Save" }));

    await waitFor(() =>
      expect(dateOfBirth(canvas)).toHaveAccessibleDescription(
        "Enter a date in the last 130 years.",
      ),
    );
  },
});

// Details changed elsewhere since they were shown: the save is refused and offers a reload.
export const Conflict = meta.story({
  beforeEach: ({ msw }) => {
    api = fakeApi(ADA, () => failed("conflict", 409, { currentVersion: 4 }));
    msw.use(...api.handlers);
  },
  play: async ({ canvas }) => {
    await userEvent.type(await field(canvas, "Last name"), "-King");
    await userEvent.click(canvas.getByRole("button", { name: "Save" }));

    const region = toastRegion();
    await expect(await within(region).findByRole("button", { name: "Reload" })).toBeVisible();
    await expect(canvas.getByRole("textbox", { name: "Last name" })).toHaveValue("Lovelace-King");
  },
});
