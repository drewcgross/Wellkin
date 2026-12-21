import { focusManager, QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { ClientProvider, createClient } from "@wellkin/client";
import { coreCatalogue, createTextRenderer } from "@wellkin/core";
import { ClockProvider, TextProvider, Toaster, toast } from "@wellkin/core/web";
import { HttpResponse, http } from "msw";
import { createMemoryRouter, Link, RouterProvider, useLocation } from "react-router";
import { expect, screen, userEvent, waitFor, within } from "storybook/test";
import { z } from "zod";
import { StoryFormats } from "../../../../.storybook/date-time-formats.ts";
import preview from "../../../../.storybook/preview.tsx";
import { storyClock } from "../../../../.storybook/story-clock.ts";
import { StoryTimeZone } from "../../../../.storybook/time-zones.ts";
import { accountMessages } from "../../messages.ts";
import { PersonalDetailsPage } from "./personal-details-page.tsx";
import { withLeaveGuards } from "../../../../.storybook/leave-guards.tsx";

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

/**
 * The page, and where it is: the avatar dialog is open while the URL says so. A link to another
 * tab shows what leaving does.
 */
function PageAt() {
  const location = useLocation();
  return (
    <>
      <Link to="/account/preferences">Preferences</Link>
      <PersonalDetailsPage />
      <output data-testid="location">{location.pathname + location.search}</output>
    </>
  );
}

function Page() {
  const router = createMemoryRouter(
    withLeaveGuards([
      { path: "/account/personal", Component: PageAt },
      { path: "/account/preferences", element: <h2>Preferences</h2> },
    ]),
    { initialEntries: ["/account/personal"] },
  );
  return (
    <QueryClientProvider
      client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}
    >
      <ClientProvider client={createClient()}>
        <TextProvider render={renderText}>
          <ClockProvider clock={storyClock}>
            <RouterProvider router={router} />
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

const field = (canvas: ReturnType<typeof within>, name: string) =>
  canvas.findByRole("textbox", { name });
/** `b` comes after `a` on the page. */
const following = (a: Node, b: Node) =>
  Boolean(a.compareDocumentPosition(b) & Node.DOCUMENT_POSITION_FOLLOWING);
const dateOfBirth = (canvas: ReturnType<typeof within>) =>
  canvas.getByLabelText("Date of birth (optional)");

// The user's avatar and name lead; the details open as saved, with the age from the date of
// birth; the account comes last, as text that can't be changed rather than fields.
export const Filled = meta.story({
  beforeEach: ({ msw }) => {
    api = fakeApi(ADA);
    msw.use(...api.handlers);
  },
  play: async ({ canvas }) => {
    const avatar = await canvas.findByRole("img", { name: "Your avatar" });
    const name = canvas.getByText("Ada Lovelace");
    const first = canvas.getByRole("textbox", { name: "First name" });
    const account = canvas.getByRole("region", { name: "Account details" });
    await expect(following(avatar, name) && following(name, first)).toBe(true);
    await expect(following(first, account)).toBe(true);

    await expect(canvas.queryByRole("textbox", { name: "Username" })).toBeNull();
    await expect(canvas.queryByRole("textbox", { name: "Email address" })).toBeNull();
    const [username, email] = within(account).getAllByRole("definition");
    await expect(
      within(account)
        .getAllByRole("term")
        .map((term) => term.textContent),
    ).toEqual(["Username", "Email address"]);
    await expect(username).toHaveTextContent("ada.l");
    await expect(email).toHaveTextContent("ada@example.com");
    await expect(within(account).getAllByRole("img", { name: "Can't be changed" })).toHaveLength(2);

    await expect(first).toHaveValue("Ada");
    await expect(canvas.getByRole("textbox", { name: "Preferred name" })).toHaveValue("");
    await expect(canvas.getByRole("textbox", { name: "Pronouns (optional)" })).toHaveValue(
      "she/her",
    );
    await expect(
      canvas.getByRole("textbox", { name: "Preferred name" }),
    ).toHaveAccessibleDescription("What you'd like Wellkin to call you.");
    await expect(canvas.getByRole("status", { name: "Age" })).toHaveTextContent("40 years");
    await expect(canvas.getByRole("button", { name: "Save" })).toBeDisabled();
  },
});

// Change avatar opens the avatar dialog, in the URL so a link can open it; Cancel closes it.
export const ChangeAvatar = meta.story({
  beforeEach: ({ msw }) => {
    api = fakeApi(ADA);
    msw.use(...api.handlers);
  },
  play: async ({ canvas }) => {
    const change = await canvas.findByRole("button", { name: "Change avatar" });
    const location = canvas.getByTestId("location");
    await userEvent.click(change);
    const dialog = await screen.findByRole("dialog", { name: "Change avatar" });
    await expect(location).toHaveTextContent("/account/personal?avatar=");
    await expect(
      await within(dialog).findByRole("radio", { name: "Use my initials" }),
    ).toBeChecked();

    await userEvent.click(within(dialog).getByRole("button", { name: "Cancel" }));
    await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
    await expect(location).toHaveTextContent(/^\/account\/personal$/);
    await expect(change).toHaveFocus();
  },
});

// Changing the avatar keeps the details being edited; leaving the tab with them unsaved asks
// first, and Discard changes leaves.
export const UnsavedDetails = meta.story({
  beforeEach: ({ msw }) => {
    api = fakeApi(ADA);
    msw.use(...api.handlers);
  },
  play: async ({ canvas }) => {
    await userEvent.type(await field(canvas, "Preferred name"), "Countess");
    await userEvent.click(canvas.getByRole("button", { name: "Change avatar" }));
    const dialog = await screen.findByRole("dialog", { name: "Change avatar" });
    await userEvent.click(within(dialog).getByRole("button", { name: "Cancel" }));
    await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
    await expect(canvas.getByRole("textbox", { name: "Preferred name" })).toHaveValue("Countess");

    await userEvent.click(canvas.getByRole("link", { name: "Preferences" }));
    const warning = await screen.findByRole("alertdialog", { name: "Discard unsaved changes?" });
    await expect(warning).toHaveAccessibleDescription(
      "Your changes to Personal details aren't saved. Discarding them keeps what was saved before.",
    );
    await userEvent.click(within(warning).getByRole("button", { name: "Discard changes" }));
    await expect(await canvas.findByRole("heading", { name: "Preferences" })).toBeVisible();
    await expect(api.updates).toEqual([]);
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

    await userEvent.type(dateOfBirth(canvas), "2025-03-01");
    await expect(age).toHaveTextContent("1 year");
    await userEvent.clear(dateOfBirth(canvas));
    await userEvent.type(dateOfBirth(canvas), "2000-03-01");
    await expect(age).toHaveTextContent("26 years");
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

    await expect(await canvas.findByText("Personal details saved")).toBeVisible();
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

    // Typing and then deleting it leaves nothing unsaved, but the confirmation was for the save.
    const preferred = canvas.getByRole("textbox", { name: "Preferred name" });
    await userEvent.type(preferred, "x");
    await expect(canvas.getByText("Unsaved changes")).toBeVisible();
    await userEvent.type(preferred, "{Backspace}");
    await expect(canvas.queryByText("Unsaved changes")).toBeNull();
    await expect(canvas.queryByText("Personal details saved")).toBeNull();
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

// Details changed elsewhere since they were shown: the save is refused, and the draft stays,
// through a refetch of the newer version and a try at leaving, until Discard and reload shows it,
// focus on the first field.
let detailsGets = 0;
export const Conflict = meta.story({
  beforeEach: ({ msw }) => {
    api = fakeApi(ADA, () => failed("conflict", 409, { currentVersion: 4 }));
    detailsGets = 0;
    // Ahead of the fake's own, which would always answer the details shown first.
    msw.use(
      http.post(`${API}/system/account/getPersonalDetails`, () =>
        ++detailsGets === 1 ? ok(ADA) : ok({ ...ADA, pronouns: "she/they", version: 4 }),
      ),
      ...api.handlers,
    );
  },
  play: async ({ canvas }) => {
    await userEvent.type(await field(canvas, "Last name"), "-King");
    await userEvent.click(canvas.getByRole("button", { name: "Save" }));

    await expect(await canvas.findByRole("button", { name: "Discard and reload" })).toBeVisible();
    await expect(
      canvas.getByText(
        "This changed since you opened it, so your changes weren't saved. Reloading discards them.",
      ),
    ).toBeVisible();
    await expect(canvas.queryByRole("button", { name: "Discard" })).toBeNull();
    const last = canvas.getByRole("textbox", { name: "Last name" });
    const pronouns = canvas.getByRole("textbox", { name: "Pronouns (optional)" });
    await expect(last).toHaveValue("Lovelace-King");

    // Coming back to the window refetches the newer version; the draft stays over it.
    focusManager.setFocused(false);
    focusManager.setFocused(true);
    await waitFor(() => expect(detailsGets).toBeGreaterThanOrEqual(2));
    await expect(last).toHaveValue("Lovelace-King");
    await expect(pronouns).toHaveValue("she/her");
    await expect(canvas.getByRole("button", { name: "Discard and reload" })).toBeVisible();

    // Leaving still asks, since the draft isn't saved.
    await userEvent.click(canvas.getByRole("link", { name: "Preferences" }));
    const warning = await screen.findByRole("alertdialog", { name: "Discard unsaved changes?" });
    await userEvent.click(within(warning).getByRole("button", { name: "Keep editing" }));
    await waitFor(() => expect(screen.queryByRole("alertdialog")).toBeNull());

    await userEvent.click(canvas.getByRole("button", { name: "Discard and reload" }));
    await waitFor(() => expect(pronouns).toHaveValue("she/they"));
    await expect(last).toHaveValue("Lovelace");
    await expect(canvas.queryByText("Unsaved changes")).toBeNull();
    await expect(canvas.getByRole("button", { name: "Save" })).toBeDisabled();
    // Focus is on the first field, to carry on editing.
    await expect(canvas.getByRole("textbox", { name: "First name" })).toHaveFocus();
  },
});
