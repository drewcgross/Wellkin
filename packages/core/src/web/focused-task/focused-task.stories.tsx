import { useState } from "react";
import { createMemoryRouter, Link, RouterProvider, useLocation } from "react-router";
import { expect, screen, userEvent, waitFor, within } from "storybook/test";
import { demo, withDemoText } from "../../../../../.storybook/demo-text.tsx";
import preview from "../../../../../.storybook/preview.tsx";
import { FormField } from "../form-field/form-field.tsx";
import { FocusedTask, useLeaveTask, useStartTaskHere, useTaskOrigin } from "./focused-task.tsx";
import { withLeaveGuards } from "../../../../../.storybook/leave-guards.tsx";

const BACK = { to: "/nights", label: demo({ key: "demo.tabs.nights" }) };

/** A one-field task: Save waits a moment, as a server would, then leaves for the list. */
function NewNight({ saveTakes = 0 }: { saveTakes?: number }) {
  const leave = useLeaveTask();
  const back = useTaskOrigin(BACK);
  const [bedtime, setBedtime] = useState("");
  const [saving, setSaving] = useState(false);
  return (
    <FocusedTask
      heading={demo({ key: "demo.newNight" })}
      intro={demo({ key: "demo.newNightIntro" })}
      back={back}
      dirty={bedtime !== ""}
      saving={saving}
      submitLabel={demo({ key: "demo.saveNight" })}
      onSubmit={() => {
        setSaving(true);
        setTimeout(() => leave(back), saveTakes);
      }}
    >
      <FormField
        label={demo({ key: "demo.settings.bedtime" })}
        hint={demo({ key: "demo.settings.bedtimeHint" })}
        value={bedtime}
        onChange={(event) => setBedtime(event.target.value)}
      />
    </FocusedTask>
  );
}

/** Another page that starts the task, showing its address and the view state it was left in. */
function Overview() {
  const { search, state } = useLocation();
  const start = useStartTaskHere(demo({ key: "demo.tabs.overview" }));
  const note =
    typeof state === "object" && state !== null && "note" in state ? String(state.note) : "none";
  return (
    <>
      <h1>Overview</h1>
      <p>{`Showing ${search}, note ${note}`}</p>
      <Link to="/nights/new" state={start}>
        New night
      </Link>
    </>
  );
}

function Routed({ saveTakes = 0, startOnOverview = false }: Args) {
  const router = createMemoryRouter(
    withLeaveGuards([
      { path: "/nights/new", element: <NewNight saveTakes={saveTakes} /> },
      { path: "/nights", element: <h1>Nights</h1> },
      { path: "/", Component: Overview },
    ]),
    startOnOverview
      ? { initialEntries: [{ pathname: "/", search: "?week=2", state: { note: "kept" } }] }
      : { initialEntries: ["/nights", "/nights/new"], initialIndex: 1 },
  );
  return <RouterProvider router={router} />;
}

interface Args {
  saveTakes?: number;
  /** Starts on another page, which opens the task by a link. */
  startOnOverview?: boolean;
}

const meta = preview.meta({
  title: "Core/FocusedTask",
  component: Routed,
  decorators: [withDemoText],
});

const bedtime = () => screen.getByRole("textbox", { name: "Bedtime" });

/** The way back, the task's heading, its fields, then Save with Cancel at the end. */
export const Default = meta.story({
  play: async ({ canvas }) => {
    const form = canvas.getByRole("form", { name: "New night" });
    await expect(canvas.getByRole("link", { name: "Nights" })).toBeVisible();
    await expect(within(form).getByRole("heading", { level: 2, name: "New night" })).toBeVisible();
    await expect(within(form).getByText("Note how a night went.")).toBeVisible();
    const save = within(form).getByRole("button", { name: "Save night" });
    const cancel = within(form).getByRole("link", { name: "Cancel" });
    // The actions come last, after the fields.
    await expect(bedtime().compareDocumentPosition(save)).toBe(Node.DOCUMENT_POSITION_FOLLOWING);
    await expect(save.compareDocumentPosition(cancel)).toBe(Node.DOCUMENT_POSITION_FOLLOWING);
  },
});

/** Cancel is an explicit discard: it leaves at once, even with a change. */
export const CancelLeaves = meta.story({
  play: async ({ canvas }) => {
    await userEvent.type(bedtime(), "22:30");
    await userEvent.click(canvas.getByRole("link", { name: "Cancel" }));
    await expect(await canvas.findByRole("heading", { level: 1, name: "Nights" })).toBeVisible();
    await expect(screen.queryByRole("alertdialog")).toBeNull();
  },
});

/** Leaving any other way with a change asks first, naming the task; Keep editing keeps it. */
export const LeavingAsks = meta.story({
  play: async ({ canvas }) => {
    await userEvent.type(bedtime(), "22:30");
    await userEvent.click(canvas.getByRole("link", { name: "Nights" }));
    const warning = await screen.findByRole("alertdialog", { name: "Discard unsaved changes?" });
    await expect(warning).toHaveAccessibleDescription(
      "Your changes to New night aren't saved. Discarding them keeps what was saved before.",
    );
    await userEvent.click(within(warning).getByRole("button", { name: "Keep editing" }));
    await waitFor(() => expect(screen.queryByRole("alertdialog")).toBeNull());
    await expect(bedtime()).toHaveValue("22:30");
  },
});

/** While saving, the fields and Save wait, Save says so; once saved it leaves without asking. */
export const SavingThenLeaving = meta.story({
  args: { saveTakes: 300 },
  play: async ({ canvas }) => {
    await userEvent.type(bedtime(), "22:30");
    await userEvent.click(canvas.getByRole("button", { name: "Save night" }));
    await expect(canvas.getByRole("button", { name: "Saving…" })).toBeDisabled();
    await expect(bedtime()).toBeDisabled();
    await expect(await canvas.findByRole("heading", { level: 1, name: "Nights" })).toBeVisible();
    await expect(screen.queryByRole("alertdialog")).toBeNull();
  },
});

/** On a narrow screen the actions stay in reach at the bottom while the fields scroll. */
export const Narrow = meta.story({
  globals: { viewport: { value: "mobile1" } },
  play: async ({ canvas }) => {
    const actions = canvas.getByRole("button", { name: "Save night" }).parentElement;
    await expect(actions && getComputedStyle(actions).position).toBe("sticky");
    const field = bedtime().getBoundingClientRect();
    const form = canvas.getByRole("form", { name: "New night" }).getBoundingClientRect();
    // One column: the field takes the form's width.
    await expect(field.width).toBeGreaterThan(form.width * 0.9);
  },
});

/**
 * Started from another page, the task returns there, to the view as the user left it: the way
 * back names it, and Cancel and saving lead to it.
 */
export const ReturnsWhereStarted = meta.story({
  args: { startOnOverview: true },
  play: async ({ canvas }) => {
    await userEvent.click(canvas.getByRole("link", { name: "New night" }));
    await expect(await canvas.findByRole("link", { name: "Overview" })).toBeVisible();
    await userEvent.type(bedtime(), "22:30");
    await userEvent.click(canvas.getByRole("link", { name: "Cancel" }));
    await expect(await canvas.findByText("Showing ?week=2, note kept")).toBeVisible();
    await expect(screen.queryByRole("alertdialog")).toBeNull();

    await userEvent.click(canvas.getByRole("link", { name: "New night" }));
    await userEvent.type(await screen.findByRole("textbox", { name: "Bedtime" }), "22:30");
    await userEvent.click(canvas.getByRole("button", { name: "Save night" }));
    await expect(await canvas.findByText("Showing ?week=2, note kept")).toBeVisible();
  },
});
