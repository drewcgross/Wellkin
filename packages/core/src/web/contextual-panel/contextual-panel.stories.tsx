import { useState } from "react";
import { expect, userEvent } from "storybook/test";
import { demo, withDemoText } from "../../../../../.storybook/demo-text.tsx";
import preview from "../../../../../.storybook/preview.tsx";
import { ContextualPanel } from "./contextual-panel.tsx";

/**
 * A page with a panel of notes beside it; the page counts presses, to show it stays usable.
 * `long`: the panel holds more than fits, so it scrolls.
 */
function PageWithNotes({ long = false }: { long?: boolean }) {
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
          {long && (
            <ol className="flex flex-col gap-3">
              {Array.from({ length: 30 }, (_, index) => (
                <li key={index}>Earlier note {index + 1}</li>
              ))}
            </ol>
          )}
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
    // The heading doesn't cover the top of what follows it.
    const first = canvas.getByText("Note").getBoundingClientRect();
    await expect(document.elementFromPoint(first.left + 2, first.top + 1)?.closest("label")).toBe(
      canvas.getByText("Note").closest("label"),
    );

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

/**
 * Narrow: no room beside the page, so the panel sits along the bottom, over the page, at most 60%
 * of the screen high. The page above stays usable; the panel scrolls within itself, its heading
 * and Close staying in view.
 */
export const Narrow = meta.story({
  args: { long: true },
  globals: { viewport: { value: "mobile1" } },
  play: async ({ canvas }) => {
    const panel = canvas.getByRole("complementary", { name: "Night notes" });
    const box = panel.getBoundingClientRect();
    await expect(box.bottom).toBeCloseTo(window.innerHeight, 0);
    await expect(box.height).toBeLessThanOrEqual(window.innerHeight * 0.6 + 1);
    await expect(box.width).toBeCloseTo(window.innerWidth, 0);

    panel.scrollTop = panel.scrollHeight;
    const close = canvas.getByRole("button", { name: "Close night notes" });
    await expect(close.getBoundingClientRect().top).toBeGreaterThanOrEqual(box.top);
    await expect(
      document
        .elementFromPoint(
          close.getBoundingClientRect().left + 5,
          close.getBoundingClientRect().top + 5,
        )
        ?.closest("button"),
    ).toBe(close);

    await userEvent.click(canvas.getByRole("button", { name: "Mark a night" }));
    await expect(canvas.getByText("Nights marked: 1")).toBeVisible();
  },
});
