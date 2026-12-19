import { useState } from "react";
import { expect, userEvent } from "storybook/test";
import { demo, withDemoText } from "../../../../../.storybook/demo-text.tsx";
import preview from "../../../../../.storybook/preview.tsx";
import { ContextualPanel } from "./contextual-panel.tsx";

/** A page with a panel of notes beside it; the page counts presses, to show it stays usable. */
function PageWithNotes() {
  const [open, setOpen] = useState(true);
  const [presses, setPresses] = useState(0);
  return (
    <div className="flex min-h-96">
      <main className="flex-1 p-4">
        <button type="button" onClick={() => setPresses(presses + 1)}>
          Mark a night
        </button>
        <p>Nights marked: {presses}</p>
      </main>
      {open && (
        <ContextualPanel
          heading={demo({ key: "demo.notes.title" })}
          subject="Wednesday, March 4"
          closeLabel={demo({ key: "demo.notes.close" })}
          onClose={() => setOpen(false)}
        >
          <label className="flex flex-col gap-1">
            Note
            <textarea className="border-border-strong rounded-lg border" />
          </label>
        </ContextualPanel>
      )}
    </div>
  );
}

const meta = preview.meta({
  title: "Core/ContextualPanel",
  component: PageWithNotes,
  decorators: [withDemoText],
});

/**
 * Beside the page, named by its heading with what it works on under it. Not modal: the page
 * stays usable and focus moves between the two. Close closes it.
 */
export const Default = meta.story({
  play: async ({ canvas }) => {
    const panel = canvas.getByRole("complementary", { name: "Night notes" });
    await expect(panel).toHaveTextContent("Wednesday, March 4");

    await userEvent.click(canvas.getByRole("textbox", { name: "Note" }));
    await userEvent.tab({ shift: true });
    await userEvent.tab({ shift: true });
    await expect(canvas.getByRole("button", { name: "Mark a night" })).toHaveFocus();
    await userEvent.keyboard("{Enter}");
    await expect(canvas.getByText("Nights marked: 1")).toBeVisible();

    await userEvent.click(canvas.getByRole("button", { name: "Close night notes" }));
    await expect(canvas.queryByRole("complementary")).toBeNull();
  },
});
