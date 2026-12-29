import { useState } from "react";
import { expect, userEvent, within } from "storybook/test";
import { demo, withDemoText } from "../../../../../.storybook/demo-text.tsx";
import preview from "../../../../../.storybook/preview.tsx";
import { readAloud } from "../../../../../.storybook/read-aloud.ts";
import { SaveBar, type SaveBarProps, saveFailure } from "./save-bar.tsx";

// The phone the save bar was designed at; mobile1 is narrower than the design.
const phone = {
  name: "Phone",
  styles: { width: "390px", height: "844px" },
  type: "mobile",
} as const;

const meta = preview.meta({
  title: "Core/SaveBar/Phone",
  decorators: [withDemoText],
  parameters: { layout: "fullscreen", viewport: { options: { phone } } },
  globals: { viewport: { value: "phone" } },
});

const removed = (name: string) => ({
  message: demo({ key: "demo.steps.removed", values: { name } }),
  onUndo: () => {},
});

const bar = (title: string, props: Partial<SaveBarProps>) => (
  <section aria-label={title} className="flex flex-col gap-1">
    <h3 className="text-text-muted px-4 text-sm">{title}</h3>
    <form className="border-border bg-surface border-y">
      <SaveBar dirty={false} saving={false} onDiscard={() => {}} {...props} />
    </form>
  </section>
);

/** The bar alone, full width as a phone pins it, in each state. */
function States() {
  return (
    <div className="flex flex-col gap-4 py-4">
      {bar("Unchanged", {})}
      {bar("Modified", { dirty: true })}
      {bar("Saving", { dirty: true, saving: true })}
      {bar("Saved", { saved: { key: "core.preferences.saved" } })}
      {bar("Undo", { dirty: true, undo: removed("Push-up") })}
      {bar("Long Undo", {
        dirty: true,
        undo: {
          message: demo({ key: "demo.steps.moved", values: { name: "Barbell back squat" } }),
          onUndo: () => {},
        },
      })}
      {bar("Failed", { dirty: true, failure: saveFailure("internal", () => {}) })}
      {bar("Changed elsewhere", { dirty: true, failure: saveFailure("conflict", () => {}) })}
    </div>
  );
}

const box = (element: Element) => element.getBoundingClientRect();
const fontSize = (element: Element) => Number.parseFloat(getComputedStyle(element).fontSize);

// Each state but a failure, and an Undo message too long for two lines, keeps one row of about
// 72px: the status, on up to two lines, beside the buttons. A failure says why on its own row,
// with the buttons in one row below it; no label wraps.
export const EachState = meta.story({
  render: () => <States />,
  play: async ({ canvas }) => {
    const parts = (name: string) => {
      const region = canvas.getByRole("region", { name });
      const status = within(region).getByRole("status");
      // The bar's own buttons, not Undo within the status.
      const buttons = within(region)
        .getAllByRole("button")
        .filter((button) => !status.contains(button));
      const last = buttons.at(-1);
      if (!last) throw new Error(`${name} has buttons`);
      const saveBar = region.querySelector("form > div");
      if (!saveBar) throw new Error(`${name} has a save bar`);
      return { status, buttons, last, height: box(saveBar).height };
    };
    for (const name of ["Unchanged", "Modified", "Saving", "Saved", "Undo"]) {
      const { status, last, height } = parts(name);
      await expect(height).toBeLessThanOrEqual(76);
      await expect(box(last).top).toBeLessThan(box(status).bottom);
    }
    for (const name of ["Long Undo", "Failed", "Changed elsewhere"]) {
      const { status, buttons, last } = parts(name);
      await expect(box(last).top).toBeGreaterThanOrEqual(box(status).bottom);
      const tops = buttons.map((button) => box(button).top);
      await expect(new Set(tops).size).toBe(1);
      for (const button of buttons) await expect(Math.round(box(button).height)).toBe(44);
    }
    await expect(canvas.getByRole("region", { name: "Modified" })).toHaveTextContent(
      "Unsaved changes",
    );

    // Undo stands in for "Unsaved changes", in smaller text, and stays in view.
    const undo = parts("Undo");
    await expect(readAloud(undo.status)).toBe("Push-up removed Undo");
    const undoButton = within(undo.status).getByRole("button", { name: "Undo" });
    await expect(undoButton).toBeVisible();
    await expect(box(undoButton).right).toBeLessThanOrEqual(box(undo.buttons[0] ?? undo.last).left);
    await expect(fontSize(undoButton)).toBeLessThan(fontSize(parts("Modified").status));
    await expect(readAloud(parts("Long Undo").status)).toBe(
      "Barbell back squat moved into #1 - Superset. Its 2 warm-up sets were removed. Undo",
    );
  },
});

const steps = ["Warm-up", "Push-up", "Cooldown"];

/** A list of steps over a saved one; removing a step offers it back. */
function Steps() {
  const [saved, setSaved] = useState(steps);
  const [draft, setDraft] = useState(steps);
  const [last, setLast] = useState<{ name: string; before: string[] } | null>(null);
  return (
    <form
      onSubmit={(event) => {
        event.preventDefault();
        setSaved(draft);
        setLast(null);
      }}
    >
      <ul className="flex flex-col gap-2 p-4">
        {draft.map((name) => (
          <li key={name} className="flex items-center justify-between">
            {name}
            <button
              type="button"
              className="min-h-11 px-2"
              onClick={() => {
                setLast({ name, before: draft });
                setDraft(draft.filter((step) => step !== name));
              }}
            >
              Remove
            </button>
          </li>
        ))}
      </ul>
      <SaveBar
        dirty={draft.join() !== saved.join()}
        saving={false}
        onDiscard={() => {
          setDraft(saved);
          setLast(null);
        }}
        undo={
          last && {
            message: demo({ key: "demo.steps.removed", values: { name: last.name } }),
            onUndo: () => {
              setDraft(last.before);
              setLast(null);
            },
          }
        }
      />
    </form>
  );
}

// Undo takes back the last change, and "Unsaved changes" returns while others remain.
export const UndoTakesBackTheLastChange = meta.story({
  render: () => <Steps />,
  play: async ({ canvas }) => {
    const remove = (name: string) =>
      userEvent.click(
        within(canvas.getByText(name).closest("li") ?? document.body).getByRole("button", {
          name: "Remove",
        }),
      );
    const status = canvas.getByRole("status");
    await remove("Push-up");
    await expect(readAloud(status)).toBe("Push-up removed Undo");
    await remove("Cooldown");
    await expect(readAloud(status)).toBe("Cooldown removed Undo");

    await userEvent.click(canvas.getByRole("button", { name: "Undo" }));
    await expect(canvas.getByText("Cooldown")).toBeVisible();
    await expect(canvas.queryByText("Push-up")).toBeNull();
    await expect(status).toHaveTextContent("Unsaved changes");
    await expect(canvas.queryByRole("button", { name: "Undo" })).toBeNull();

    await userEvent.click(canvas.getByRole("button", { name: "Discard" }));
    await expect(canvas.getByText("Push-up")).toBeVisible();
    await expect(status).toBeEmptyDOMElement();

    // Undoing the only change leaves nothing to save.
    await remove("Warm-up");
    await userEvent.click(canvas.getByRole("button", { name: "Undo" }));
    await expect(canvas.getByText("Warm-up")).toBeVisible();
    await expect(status).toBeEmptyDOMElement();
    await expect(canvas.getByRole("button", { name: "Save" })).toBeDisabled();
  },
});
