import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { ClientProvider, createClient } from "@wellkin/client";
import { coreCatalogue, createTextRenderer } from "@wellkin/core";
import { Button, TextProvider, Toaster, toast } from "@wellkin/core/web";
import { HttpResponse, http } from "msw";
import { useState } from "react";
import { expect, userEvent, waitFor, within } from "storybook/test";
import { z } from "zod";
import preview from "../../../../.storybook/preview.tsx";
import { goalsMessages } from "../../messages.ts";
import { goalOf } from "../../seed.ts";
import { CloseGoalDialog } from "./close-goal-dialog.tsx";

const API = "/api/capabilities/modules/goals";
const goal = goalOf("modules.biometrics.weight", "at_most", 80, "2026-01-05T08:00:00.000Z", {
  version: 3,
});

const renderText = createTextRenderer({ bundled: { ...coreCatalogue, ...goalsMessages } });

// The dialog as a page hosts it: opened from its own trigger, with a toaster for the outcome.
function Host() {
  const [closed, setClosed] = useState(false);
  return (
    <QueryClientProvider
      client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}
    >
      <ClientProvider client={createClient()}>
        <TextProvider render={renderText}>
          <CloseGoalDialog
            goal={goal}
            trigger={<Button variant="secondary">Close goal</Button>}
            onClosed={() => setClosed(true)}
          />
          {closed && <p>Host saw the goal close</p>}
          <Toaster />
        </TextProvider>
      </ClientProvider>
    </QueryClientProvider>
  );
}

const ok = (value: unknown) => HttpResponse.json({ ok: true, value });
const failed = (code: string, status: number, details?: unknown) =>
  HttpResponse.json({ ok: false, error: { code, message: "Failed", details } }, { status });
const closeBody = z.strictObject({
  id: z.string(),
  note: z.string().nullable().optional(),
  expectedVersion: z.number(),
});

/** A fake closeGoal that records each request; `answer` overrides how it is answered. */
function fakeApi(answer?: () => Response) {
  const requests: unknown[] = [];
  return {
    requests,
    handler: http.post(`${API}/closeGoal`, async ({ request }) => {
      const body = closeBody.parse(await request.json());
      requests.push(body);
      if (answer) return answer();
      return ok({ ...goal, state: "closed", closingNote: body.note ?? null, version: 4 });
    }),
  };
}

const meta = preview.meta({
  title: "Goals/Close a goal",
  component: Host,
  beforeEach: () => () => toast.dismissAll(),
});

const toastRegion = () => within(document.body).getByRole("region", { name: /Notifications/ });
const body = () => within(document.body);

async function openDialog(canvas: ReturnType<typeof within>) {
  await userEvent.click(await canvas.findByRole("button", { name: "Close goal" }));
  return body().findByRole("alertdialog", { name: "Close this goal?" });
}

let api = fakeApi();

// Closing is deliberate: the dialog warns it can't be reopened and takes an optional note.
export const CloseWithNote = meta.story({
  beforeEach: ({ msw }) => {
    api = fakeApi();
    msw.use(api.handler);
  },
  play: async ({ canvas }) => {
    const dialog = await openDialog(canvas);
    await expect(dialog).toHaveAccessibleDescription(
      "It moves to the Past tab and can't be reopened or changed.",
    );
    const note = within(dialog).getByRole("textbox", { name: "Closing note (optional)" });
    await userEvent.type(note, "Switched to strength goals");

    await userEvent.click(within(dialog).getByRole("button", { name: "Close goal" }));

    await within(toastRegion()).findByText("Goal closed");
    await expect(api.requests).toEqual([
      { id: goal.id, note: "Switched to strength goals", expectedVersion: 3 },
    ]);
    await expect(canvas.getByText("Host saw the goal close")).toBeVisible();
  },
});

export const CloseWithoutNote = meta.story({
  beforeEach: ({ msw }) => {
    api = fakeApi();
    msw.use(api.handler);
  },
  play: async ({ canvas }) => {
    const dialog = await openDialog(canvas);

    await userEvent.click(within(dialog).getByRole("button", { name: "Close goal" }));

    await within(toastRegion()).findByText("Goal closed");
    await expect(api.requests).toEqual([{ id: goal.id, note: null, expectedVersion: 3 }]);
  },
});

// A note over 500 characters is flagged inline and can't be sent.
export const NoteTooLong = meta.story({
  beforeEach: ({ msw }) => {
    api = fakeApi();
    msw.use(api.handler);
  },
  play: async ({ canvas }) => {
    const dialog = await openDialog(canvas);
    const note = within(dialog).getByRole("textbox", { name: "Closing note (optional)" });
    await userEvent.click(note);
    await userEvent.paste("a".repeat(501));

    await expect(note).toHaveAccessibleDescription(
      "Up to 500 characters. Keep the note to 500 characters or fewer.",
    );
    await expect(within(dialog).getByRole("button", { name: "Close goal" })).toBeDisabled();
    await expect(api.requests).toEqual([]);
  },
});

// Cancel (focused first) leaves the goal as it was.
export const Cancel = meta.story({
  beforeEach: ({ msw }) => {
    api = fakeApi();
    msw.use(api.handler);
  },
  play: async ({ canvas }) => {
    const dialog = await openDialog(canvas);
    await expect(within(dialog).getByRole("button", { name: "Cancel" })).toHaveFocus();

    await userEvent.keyboard("{Escape}");

    await waitFor(() => expect(body().queryByRole("alertdialog")).toBeNull());
    await expect(canvas.getByRole("button", { name: "Close goal" })).toHaveFocus();
    await expect(api.requests).toEqual([]);
  },
});

// A goal changed since it was shown is not closed; the user is offered a reload.
export const Conflict = meta.story({
  beforeEach: ({ msw }) => {
    api = fakeApi(() => failed("conflict", 409, { currentVersion: 4 }));
    msw.use(api.handler);
  },
  play: async ({ canvas }) => {
    const dialog = await openDialog(canvas);
    await userEvent.click(within(dialog).getByRole("button", { name: "Close goal" }));

    await within(toastRegion()).findByText(
      "This changed since you opened it. Reload to see the latest version.",
    );
    await expect(within(toastRegion()).getByRole("button", { name: "Reload" })).toBeInTheDocument();
    await expect(canvas.queryByText("Host saw the goal close")).toBeNull();
  },
});

// A goal already closed elsewhere is read-only: the same reload offer as any stale change.
export const AlreadyClosed = meta.story({
  beforeEach: ({ msw }) => {
    api = fakeApi(() =>
      failed("rule_violation", 422, { violations: [{ field: "state", rule: "closed" }] }),
    );
    msw.use(api.handler);
  },
  play: async ({ canvas }) => {
    const dialog = await openDialog(canvas);
    await userEvent.click(within(dialog).getByRole("button", { name: "Close goal" }));

    await within(toastRegion()).findByText(
      "This changed since you opened it. Reload to see the latest version.",
    );
  },
});

// Anything else keeps the goal open and offers a retry of the same close.
export const Failed = meta.story({
  beforeEach: ({ msw }) => {
    api = fakeApi(() => failed("internal", 500));
    msw.use(api.handler);
  },
  play: async ({ canvas }) => {
    const dialog = await openDialog(canvas);
    await userEvent.type(within(dialog).getByRole("textbox"), "Done");
    await userEvent.click(within(dialog).getByRole("button", { name: "Close goal" }));

    await within(toastRegion()).findByText("Something went wrong. Nothing was saved.");
    await userEvent.click(within(toastRegion()).getByRole("button", { name: "Retry" }));
    await waitFor(() => expect(api.requests).toHaveLength(2));
    await expect(api.requests[1]).toEqual({ id: goal.id, note: "Done", expectedVersion: 3 });
  },
});
