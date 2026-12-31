import { useState } from "react";
import { expect, fn, userEvent, within } from "storybook/test";
import preview from "../../../../../.storybook/preview.tsx";
import { Button } from "../button/button.tsx";
import { SaveBar, type SaveBarProps, saveFailure } from "./save-bar.tsx";

interface FormProps {
  saving?: boolean;
  /** Every save is refused because the value changed elsewhere. */
  conflicts?: boolean;
  /** Every save is refused until the value changes. */
  refuses?: boolean;
  onSave: (value: string) => void;
}

/** A one-field form over a saved value, as a My account tab holds it. */
function Form({ saving = false, conflicts = false, refuses = false, onSave }: FormProps) {
  const [saved, setSaved] = useState("Ada");
  const [confirmed, setConfirmed] = useState(false);
  const [refused, setRefused] = useState(false);
  const [draft, setDraft] = useState<string | null>(null);
  const shown = draft ?? saved;
  return (
    <form
      className="border-border rounded-lg border"
      onSubmit={(event) => {
        event.preventDefault();
        if (conflicts || refuses) {
          setRefused(true);
          return;
        }
        onSave(shown);
        setSaved(shown);
        setDraft(null);
        setConfirmed(true);
      }}
    >
      <label className="flex flex-col gap-1 p-6">
        Name
        <input
          className="border-border-strong rounded-lg border px-3"
          value={shown}
          onChange={(event) => {
            setDraft(event.target.value);
            setRefused(false);
          }}
        />
      </label>
      <SaveBar
        dirty={shown !== saved}
        saving={saving}
        saved={confirmed ? { key: "core.preferences.saved" } : null}
        failure={
          refused && refuses
            ? { message: { key: "core.toast.failed" }, isFinal: true }
            : refused
              ? saveFailure("conflict", () => {
                  setRefused(false);
                  setDraft(null);
                })
              : null
        }
        onDiscard={() => setDraft(null)}
      />
    </form>
  );
}

const meta = preview.meta({
  title: "Core/SaveBar",
  component: Form,
  args: { onSave: fn() },
});

export const Unchanged = meta.story({
  play: async ({ canvas }) => {
    await expect(canvas.getByRole("status")).toBeEmptyDOMElement();
    await expect(canvas.getByRole("button", { name: "Save" })).toBeDisabled();
    await expect(canvas.getByRole("button", { name: "Discard" })).toBeDisabled();
  },
});

export const DiscardPutsTheSavedValueBack = meta.story({
  play: async ({ canvas, args }) => {
    const name = canvas.getByRole("textbox", { name: "Name" });
    await userEvent.type(name, " Lovelace");
    await expect(canvas.getByRole("status")).toHaveTextContent("Unsaved changes");

    await userEvent.click(canvas.getByRole("button", { name: "Discard" }));
    await expect(name).toHaveValue("Ada");
    await expect(canvas.getByRole("status")).toBeEmptyDOMElement();
    await expect(canvas.getByRole("button", { name: "Discard" })).toBeDisabled();
    await expect(args.onSave).not.toHaveBeenCalled();
  },
});

// A save confirms beside Save, until the form changes again.
export const SaveSubmitsTheForm = meta.story({
  play: async ({ canvas, args }) => {
    const name = canvas.getByRole("textbox", { name: "Name" });
    await userEvent.type(name, " Lovelace");
    await userEvent.click(canvas.getByRole("button", { name: "Save" }));
    await expect(args.onSave).toHaveBeenCalledWith("Ada Lovelace");
    await expect(canvas.getByRole("button", { name: "Save" })).toBeDisabled();
    await expect(canvas.getByRole("status")).toHaveTextContent("Preferences saved");

    await userEvent.type(name, "!");
    await expect(canvas.getByRole("status")).toHaveTextContent("Unsaved changes");
    // Undoing the edit by hand doesn't bring back the confirmation: it was for the earlier save.
    await userEvent.type(name, "{Backspace}");
    await expect(canvas.getByRole("status")).toBeEmptyDOMElement();
  },
});

export const Saving = meta.story({
  args: { saving: true },
  play: async ({ canvas }) => {
    await userEvent.type(canvas.getByRole("textbox", { name: "Name" }), "!");
    await expect(canvas.getByRole("status")).toHaveTextContent("Saving changes…");
    await expect(canvas.getByRole("button", { name: "Saving…" })).toBeDisabled();
    await expect(canvas.getByRole("button", { name: "Discard" })).toBeDisabled();
  },
});

// Save and Discard have nothing left to do once used, so focus moves on: to what the bar says, or
// to the first field when it says nothing.
export const FocusMovesOnFromASpentButton = meta.story({
  play: async ({ canvas, args }) => {
    const name = canvas.getByRole("textbox", { name: "Name" });
    await userEvent.type(name, "!");
    canvas.getByRole("button", { name: "Save" }).focus();
    await userEvent.keyboard("{Enter}");
    await expect(canvas.getByRole("status")).toHaveTextContent("Preferences saved");
    await expect(canvas.getByRole("status")).toHaveFocus();

    await userEvent.type(name, "!");
    canvas.getByRole("button", { name: "Discard" }).focus();
    await userEvent.keyboard("{Enter}");
    await expect(canvas.getByRole("status")).toBeEmptyDOMElement();
    await expect(name).toHaveFocus();

    // Saving from a field keeps focus there.
    await userEvent.type(name, "?{Enter}");
    await expect(args.onSave).toHaveBeenLastCalledWith("Ada!?");
    await expect(name).toHaveFocus();
  },
});

// Discard and reload goes as it's chosen, so focus moves to the form's first field to carry on
// editing the version now shown.
export const DiscardAndReloadFocusesTheFirstField = meta.story({
  args: { conflicts: true },
  play: async ({ canvas }) => {
    const name = canvas.getByRole("textbox", { name: "Name" });
    await userEvent.type(name, " Lovelace");
    await userEvent.click(canvas.getByRole("button", { name: "Save" }));
    await userEvent.click(canvas.getByRole("button", { name: "Discard and reload" }));
    await expect(name).toHaveValue("Ada");
    await expect(name).toHaveFocus();
  },
});

const bar = (title: string, props: Partial<SaveBarProps>) => (
  <section aria-label={title} className="flex flex-col gap-1">
    <h3 className="text-text-muted text-sm">{title}</h3>
    <form className="border-border bg-surface rounded-lg border">
      <SaveBar dirty={false} saving={false} onDiscard={() => {}} {...props} />
    </form>
  </section>
);

/** The bar alone, in each state the form can be in. */
function States() {
  return (
    <div className="flex flex-col gap-4">
      {bar("Unchanged", {})}
      {bar("Modified", { dirty: true })}
      {bar("Saving", { dirty: true, saving: true })}
      {bar("Saved", { saved: { key: "core.preferences.saved" } })}
      {bar("Failed", { dirty: true, failure: saveFailure("internal", () => {}) })}
      {bar("Changed elsewhere", { dirty: true, failure: saveFailure("conflict", () => {}) })}
    </div>
  );
}

// A failure says why in the bar, in the error colour: Try again resubmits. A conflict says the
// changes weren't saved and offers only Discard and reload, since Discard would end the same way
// but show the stale version.
export const AllStates = meta.story({
  render: () => <States />,
  play: async ({ canvas }) => {
    const state = (name: string) => within(canvas.getByRole("region", { name }));
    await expect(state("Saved").getByRole("status")).toHaveTextContent("Preferences saved");
    await expect(state("Failed").getByRole("status")).toHaveTextContent(
      "Something went wrong. Nothing was saved.",
    );
    await expect(state("Failed").getByRole("button", { name: "Try again" })).toBeEnabled();
    await expect(state("Failed").getByRole("button", { name: "Discard" })).toBeEnabled();
    const conflict = state("Changed elsewhere");
    await expect(conflict.getByRole("status")).toHaveTextContent(
      "This changed since you opened it, so your changes weren't saved. Reloading discards them.",
    );
    await expect(conflict.getByRole("button", { name: "Discard and reload" })).toBeEnabled();
    await expect(conflict.queryByRole("button", { name: "Discard" })).toBeNull();
    await expect(conflict.queryByRole("button", { name: /Save|Try again/ })).toBeNull();
  },
});

// On a phone a long status takes its own line, with the actions below it on the right.
export const Narrow = meta.story({
  render: () => <States />,
  globals: { viewport: { value: "mobile1" } },
  play: async ({ canvas }) => {
    const failed = within(canvas.getByRole("region", { name: "Changed elsewhere" }));
    const status = failed.getByRole("status").getBoundingClientRect();
    const reload = failed
      .getByRole("button", { name: "Discard and reload" })
      .getBoundingClientRect();
    await expect(reload.top).toBeGreaterThanOrEqual(status.bottom);
  },
});

// A secondary change, such as clearing preferences, is a quiet text action at the bar's left, apart
// from Discard and Save grouped on its right, and only stages a draft.
export const WithASecondaryAction = meta.story({
  render: function Render() {
    const [cleared, setCleared] = useState(false);
    return (
      <form className="border-border rounded-lg border">
        <p className="p-6">{cleared ? "Cleared" : "Listed"}</p>
        <SaveBar
          dirty={cleared}
          saving={false}
          onDiscard={() => setCleared(false)}
          secondary={
            <Button variant="link" disabled={cleared} onClick={() => setCleared(true)}>
              Clear
            </Button>
          }
        />
      </form>
    );
  },
  play: async ({ canvas, canvasElement }) => {
    const clear = canvas.getByRole("button", { name: "Clear" }).getBoundingClientRect();
    const form = canvasElement.querySelector("form")?.getBoundingClientRect();
    const middle = (form?.left ?? 0) + (form?.width ?? 0) / 2;
    const discard = canvas.getByRole("button", { name: "Discard" }).getBoundingClientRect();
    const save = canvas.getByRole("button", { name: "Save" }).getBoundingClientRect();
    await expect(clear.right).toBeLessThan(middle);
    await expect(discard.left).toBeGreaterThan(middle);
    await expect(save.left).toBeGreaterThan(discard.right);
    await userEvent.click(canvas.getByRole("button", { name: "Clear" }));
    await expect(canvas.getByRole("status")).toHaveTextContent("Unsaved changes");
    await expect(canvas.getByRole("button", { name: "Save" })).toBeEnabled();
    await userEvent.click(canvas.getByRole("button", { name: "Discard" }));
    await expect(canvas.getByText("Listed")).toBeVisible();
  },
});

// A save that can't work as the form stands offers no Try again; Save returns with the next change.
export const RefusedAsItStands = meta.story({
  args: { refuses: true },
  play: async ({ canvas }) => {
    const name = canvas.getByRole("textbox", { name: "Name" });
    await userEvent.type(name, "!");
    await userEvent.click(canvas.getByRole("button", { name: "Save" }));
    await expect(canvas.getByRole("status")).toHaveFocus();
    await expect(canvas.queryByRole("button", { name: "Try again" })).toBeNull();
    await expect(canvas.queryByRole("button", { name: "Save" })).toBeNull();
    await expect(canvas.getByRole("button", { name: "Discard" })).toBeEnabled();
    await userEvent.type(name, "?");
    await expect(canvas.getByRole("button", { name: "Save" })).toBeEnabled();
  },
});
