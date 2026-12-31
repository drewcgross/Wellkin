import { type ComponentType, useState } from "react";
import {
  createMemoryRouter,
  Link,
  RouterProvider,
  useNavigate,
  useSearchParams,
} from "react-router";
import { expect, screen, userEvent, waitFor, within } from "storybook/test";
import { demo, withDemoText } from "../../../../../.storybook/demo-text.tsx";
import { blockerWarnings } from "../../../../../.storybook/blocker-warnings.ts";
import { withLeaveGuards } from "../../../../../.storybook/leave-guards.tsx";
import preview from "../../../../../.storybook/preview.tsx";
import { SaveBar } from "./save-bar.tsx";
import { LeaveGuards } from "./leave-guards.tsx";
import { LEAVE_ON_PURPOSE, UnsavedChangesGuard } from "./unsaved-changes-guard.tsx";

/** A one-field form over a saved value, with links to leave it and to open a dialog over it. */
function Form() {
  const [saved, setSaved] = useState("Ada");
  const [draft, setDraft] = useState<string | null>(null);
  const [search] = useSearchParams();
  const navigate = useNavigate();
  const shown = draft ?? saved;
  const dirty = shown !== saved;
  return (
    <form
      onSubmit={(event) => {
        event.preventDefault();
        setSaved(shown);
        setDraft(null);
      }}
    >
      <label className="flex flex-col gap-1">
        Name
        <input
          className="border-border-strong rounded-lg border px-3"
          value={shown}
          onChange={(event) => setDraft(event.target.value)}
        />
      </label>
      <SaveBar dirty={dirty} saving={false} onDiscard={() => setDraft(null)} />
      <Link to="/elsewhere">Leave</Link> <Link to="?dialog">Open dialog</Link>{" "}
      <Link to="/elsewhere" state={LEAVE_ON_PURPOSE}>
        Cancel
      </Link>
      <button type="button" onClick={() => void navigate(-1)}>
        Back
      </button>
      {search.has("dialog") && <p>Dialog open</p>}
      <UnsavedChangesGuard dirty={dirty} page={demo({ key: "demo.personalDetails" })} />
    </form>
  );
}

/**
 * The form inside a task with changes of its own, each guarded, under the one blocker they share,
 * as a page's form sits inside the page editor. The form's guard is the inner one, though the
 * task's comes into effect after it, as the page editor's does after the page's.
 */
function FormInATask() {
  return (
    <>
      <LeaveGuards>
        <Form />
      </LeaveGuards>
      <UnsavedChangesGuard dirty page={demo({ key: "demo.newNight" })} />
    </>
  );
}

/** `Page` at /form, with the one blocker the app frame gives every page's guards. */
function Routed({ Page = Form }: { Page?: ComponentType }) {
  const router = createMemoryRouter(
    withLeaveGuards([
      { path: "/form", Component: Page },
      { path: "/elsewhere", element: <h1>Elsewhere</h1> },
    ]),
    // The page before the form was itself left for on purpose, as after a save.
    { initialEntries: [{ pathname: "/elsewhere", state: LEAVE_ON_PURPOSE }, "/form"] },
  );
  return <RouterProvider router={router} />;
}

const meta = preview.meta({
  title: "Core/SaveBar/UnsavedChangesGuard",
  component: Routed,
  decorators: [withDemoText],
});

const warnings = blockerWarnings();

const warning = () => screen.findByRole("alertdialog", { name: "Discard unsaved changes?" });

/** With nothing changed, leaving is silent. */
export const NothingChanged = meta.story({
  play: async ({ canvas }) => {
    await userEvent.click(canvas.getByRole("link", { name: "Leave" }));
    await expect(await canvas.findByRole("heading", { name: "Elsewhere" })).toBeVisible();
    await expect(screen.queryByRole("alertdialog")).toBeNull();
  },
});

/** Leaving with a change asks first, naming the page; Keep editing stays, the change kept. */
export const KeepEditing = meta.story({
  play: async ({ canvas }) => {
    const name = canvas.getByRole("textbox", { name: "Name" });
    await userEvent.type(name, " Lovelace");
    const leave = canvas.getByRole("link", { name: "Leave" });
    await userEvent.click(leave);
    const dialog = await warning();
    await expect(dialog).toHaveAccessibleDescription(
      "Your changes to Personal details aren't saved. Discarding them keeps what was saved before.",
    );

    await userEvent.click(screen.getByRole("button", { name: "Keep editing" }));
    await waitFor(() => expect(screen.queryByRole("alertdialog")).toBeNull());
    await expect(name).toHaveValue("Ada Lovelace");
    await expect(leave).toHaveFocus();

    // Asked again on the second try: staying once doesn't let the next leave through.
    await userEvent.click(leave);
    await expect(await warning()).toBeVisible();
  },
});

/** Discard changes leaves, dropping the change. */
export const DiscardAndLeave = meta.story({
  play: async ({ canvas }) => {
    await userEvent.type(canvas.getByRole("textbox", { name: "Name" }), " Lovelace");
    await userEvent.click(canvas.getByRole("link", { name: "Leave" }));
    await userEvent.click(within(await warning()).getByRole("button", { name: "Discard changes" }));
    await expect(await canvas.findByRole("heading", { name: "Elsewhere" })).toBeVisible();
  },
});

/** A dialog opened over the page, by its search, keeps the form: no warning. */
export const DialogOverThePage = meta.story({
  play: async ({ canvas }) => {
    await userEvent.type(canvas.getByRole("textbox", { name: "Name" }), " Lovelace");
    await userEvent.click(canvas.getByRole("link", { name: "Open dialog" }));
    await expect(await canvas.findByText("Dialog open")).toBeVisible();
    await expect(screen.queryByRole("alertdialog")).toBeNull();
    await expect(canvas.getByRole("textbox", { name: "Name" })).toHaveValue("Ada Lovelace");
  },
});

/** Once saved, leaving is silent again. */
export const SavedThenLeave = meta.story({
  play: async ({ canvas }) => {
    await userEvent.type(canvas.getByRole("textbox", { name: "Name" }), " Lovelace");
    await userEvent.click(canvas.getByRole("button", { name: "Save" }));
    await userEvent.click(canvas.getByRole("link", { name: "Leave" }));
    await expect(await canvas.findByRole("heading", { name: "Elsewhere" })).toBeVisible();
    await expect(screen.queryByRole("alertdialog")).toBeNull();
  },
});

/** Leaving on purpose, such as Cancel, discards the change without asking. */
export const LeavingOnPurpose = meta.story({
  play: async ({ canvas }) => {
    await userEvent.type(canvas.getByRole("textbox", { name: "Name" }), " Lovelace");
    await userEvent.click(canvas.getByRole("link", { name: "Cancel" }));
    await expect(await canvas.findByRole("heading", { name: "Elsewhere" })).toBeVisible();
    await expect(screen.queryByRole("alertdialog")).toBeNull();
  },
});

/** Back returns to a page with the state it was left with; that never counts as leaving on purpose. Discard changes then goes back. */
export const BackStillAsks = meta.story({
  play: async ({ canvas }) => {
    await userEvent.type(canvas.getByRole("textbox", { name: "Name" }), " Lovelace");
    await userEvent.click(canvas.getByRole("button", { name: "Back" }));
    await expect(await warning()).toBeVisible();
    await userEvent.click(screen.getByRole("button", { name: "Discard changes" }));
    await expect(await canvas.findByRole("heading", { name: "Elsewhere" })).toBeVisible();
  },
});

/**
 * Two guards with changes, such as a page's form inside the page editor, ask once between them,
 * and Discard changes leaves.
 */
export const TwoGuardsAskOnce = meta.story({
  args: { Page: FormInATask },
  beforeEach: () => warnings.watch(),
  play: async ({ canvas }) => {
    await userEvent.type(canvas.getByRole("textbox", { name: "Name" }), " Lovelace");
    await userEvent.click(canvas.getByRole("link", { name: "Leave" }));
    await expect(await warning()).toBeVisible();
    await expect(screen.getAllByRole("alertdialog")).toHaveLength(1);

    await userEvent.click(screen.getByRole("button", { name: "Discard changes" }));
    await expect(await canvas.findByRole("heading", { name: "Elsewhere" })).toBeVisible();
    await expect(screen.queryByRole("alertdialog")).toBeNull();
    await expect(warnings.twoBlockersWarned()).toBe(false);
  },
});

/** Of two guards with changes, one inside the other, the inner one asks: here, the form's. */
export const InnerGuardAsks = meta.story({
  args: { Page: FormInATask },
  beforeEach: () => warnings.watch(),
  play: async ({ canvas }) => {
    await userEvent.type(canvas.getByRole("textbox", { name: "Name" }), " Lovelace");
    await userEvent.click(canvas.getByRole("link", { name: "Leave" }));
    await expect(await warning()).toHaveAccessibleDescription(/Your changes to Personal details/);
    await expect(warnings.twoBlockersWarned()).toBe(false);
  },
});
