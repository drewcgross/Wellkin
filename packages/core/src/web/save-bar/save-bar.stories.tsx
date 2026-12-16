import { useState } from "react";
import { expect, fn, userEvent } from "storybook/test";
import preview from "../../../../../.storybook/preview.tsx";
import { SaveBar } from "./save-bar.tsx";

/** A one-field form over a saved value, as a My account tab holds it. */
function Form({ saving = false, onSave }: { saving?: boolean; onSave: (value: string) => void }) {
  const [saved, setSaved] = useState("Ada");
  const [draft, setDraft] = useState<string | null>(null);
  const shown = draft ?? saved;
  return (
    <form
      className="border-border rounded-lg border"
      onSubmit={(event) => {
        event.preventDefault();
        onSave(shown);
        setSaved(shown);
        setDraft(null);
      }}
    >
      <label className="flex flex-col gap-1 p-6">
        Name
        <input
          className="border-border-strong rounded-lg border px-3"
          value={shown}
          onChange={(event) => setDraft(event.target.value)}
        />
      </label>
      <SaveBar dirty={shown !== saved} saving={saving} onDiscard={() => setDraft(null)} />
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

export const SaveSubmitsTheForm = meta.story({
  play: async ({ canvas, args }) => {
    await userEvent.type(canvas.getByRole("textbox", { name: "Name" }), " Lovelace");
    await userEvent.click(canvas.getByRole("button", { name: "Save" }));
    await expect(args.onSave).toHaveBeenCalledWith("Ada Lovelace");
    await expect(canvas.getByRole("button", { name: "Save" })).toBeDisabled();
    await expect(canvas.getByRole("status")).toBeEmptyDOMElement();
  },
});

export const Saving = meta.story({
  args: { saving: true },
  play: async ({ canvas }) => {
    await userEvent.type(canvas.getByRole("textbox", { name: "Name" }), "!");
    await expect(canvas.getByRole("button", { name: "Saving…" })).toBeDisabled();
    await expect(canvas.getByRole("button", { name: "Discard" })).toBeDisabled();
  },
});
