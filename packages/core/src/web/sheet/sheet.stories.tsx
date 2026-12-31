import { useState } from "react";
import { expect, fn, screen, userEvent, waitFor } from "storybook/test";
import { demo, withDemoText } from "../../../../../.storybook/demo-text.tsx";
import preview from "../../../../../.storybook/preview.tsx";
import { Button } from "../button/button.tsx";
import { FormField } from "../form-field/form-field.tsx";
import { SearchField } from "../search-filter/search-field.tsx";
import { Sheet } from "./sheet.tsx";

/** The design's widths: a 390px phone and a 1024px tablet. */
function atWidth(width: number, height: number) {
  const name = `w${width}`;
  return {
    parameters: {
      viewport: {
        options: {
          [name]: { name: `${width}px`, styles: { width: `${width}px`, height: `${height}px` } },
        },
      },
    },
    globals: { viewport: { value: name } },
  };
}
const PHONE_390 = atWidth(390, 844);

/**
 * A page with a button that opens the sheet, as a module's Record action does. `rows`: a long
 * list under a block pinned to the top of the scrolling content, as a library's search is.
 */
function Opener({
  onClose,
  description,
  unsaved,
  placement,
  fullScreenBelow,
  footer,
  rows,
}: {
  onClose: () => void;
  description?: string;
  unsaved?: boolean;
  placement?: "side" | "bottom";
  fullScreenBelow?: 640 | 1280;
  footer?: boolean;
  rows?: number;
}) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <Button onClick={() => setOpen(true)}>Open</Button>
      {open && (
        <Sheet
          title="New recording"
          description={description}
          unsaved={unsaved}
          {...(placement === "bottom" ? { placement } : { fullScreenBelow })}
          footer={footer && <Button onClick={() => setOpen(false)}>Done</Button>}
          onClose={() => {
            onClose();
            setOpen(false);
          }}
        >
          {rows ? (
            <>
              <div data-pinned className="bg-surface border-border sticky top-0 border-b py-3">
                <FormField label={demo({ key: "demo.weight" })} />
              </div>
              <ul>
                {Array.from({ length: rows }, (_, row) => (
                  <li key={row} className="flex min-h-12 items-center">
                    Reading {row + 1}
                  </li>
                ))}
              </ul>
            </>
          ) : (
            <FormField label={demo({ key: "demo.weight" })} />
          )}
        </Sheet>
      )}
    </>
  );
}

const meta = preview.meta({
  title: "Core/Sheet",
  component: Opener,
  decorators: [withDemoText],
  args: { onClose: fn() },
});

// The sheet sits in the top layer, outside the story canvas, so it is queried via `screen`.
async function openSheet(canvas: { getByRole: typeof screen.getByRole }) {
  const trigger = canvas.getByRole("button", { name: "Open" });
  await userEvent.click(trigger);
  const sheet = await screen.findByRole("dialog", { name: "New recording" });
  return { trigger, sheet };
}

// A modal, named by its heading: the page behind it can't be reached until it closes.
export const Default = meta.story({
  play: async ({ canvas }) => {
    const { sheet } = await openSheet(canvas);
    // Modal: the browser makes everything else inert.
    await expect(sheet.matches(":modal")).toBe(true);
    await expect(screen.getByRole("heading", { level: 2, name: "New recording" })).toBeVisible();
    await expect(sheet.contains(document.activeElement)).toBe(true);
  },
});

// A line under the heading says what the sheet is for, and describes it.
export const Described = meta.story({
  args: { description: "Record whichever measurements you have today." },
  play: async ({ canvas }) => {
    const { sheet } = await openSheet(canvas);
    await expect(sheet).toHaveAccessibleDescription(
      "Record whichever measurements you have today.",
    );
    await expect(screen.getByText("Record whichever measurements you have today.")).toBeVisible();
  },
});

// Close and Esc both close it, and focus goes back to what opened it.
export const Closing = meta.story({
  play: async ({ args, canvas }) => {
    const { trigger } = await openSheet(canvas);
    await userEvent.click(screen.getByRole("button", { name: "Close" }));
    await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
    await expect(trigger).toHaveFocus();
    await expect(args.onClose).toHaveBeenCalledOnce();

    await openSheet(canvas);
    await userEvent.keyboard("{Escape}");
    await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
    await expect(trigger).toHaveFocus();
    await expect(args.onClose).toHaveBeenCalledTimes(2);
  },
});

// With unsaved changes, Close and Esc ask inside the sheet: Keep editing returns to the changes as
// they were, and a second Esc answers the question rather than closing. Discard closes.
export const AskingBeforeClosing = meta.story({
  args: { unsaved: true },
  play: async ({ args, canvas }) => {
    const { sheet, trigger } = await openSheet(canvas);
    const weight = screen.getByRole("textbox", { name: "Weight" });
    await userEvent.type(weight, "82");

    await userEvent.click(screen.getByRole("button", { name: "Close" }));
    await expect(screen.getByRole("heading", { name: "Discard unsaved changes?" })).toBeVisible();
    await expect(screen.getByRole("button", { name: "Keep editing" })).toHaveFocus();
    await expect(weight).not.toBeVisible();
    // No second dialog: the question is inside this one.
    await expect(screen.getAllByRole("dialog")).toEqual([sheet]);

    await userEvent.keyboard("{Escape}");
    await waitFor(() => expect(weight).toBeVisible());
    await expect(weight).toHaveValue("82");
    await expect(args.onClose).not.toHaveBeenCalled();

    await userEvent.click(weight);
    await userEvent.keyboard("{Escape}");
    await userEvent.click(screen.getByRole("button", { name: "Discard changes" }));
    await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
    await expect(trigger).toHaveFocus();
    await expect(args.onClose).toHaveBeenCalledOnce();
  },
});

// On a phone the sheet fills the screen.
export const Phone = meta.story({
  globals: { viewport: { value: "mobile1" } },
  play: async ({ canvas }) => {
    const { sheet } = await openSheet(canvas);
    // Measured once it has slid into place.
    await waitFor(() => expect(sheet.getBoundingClientRect().top).toBe(0));
    const box = sheet.getBoundingClientRect();
    await expect(box.left).toBe(0);
    await expect(box.width).toBe(window.innerWidth);
    await expect(box.height).toBe(window.innerHeight);
  },
});

// On a wider screen it is a panel along the right edge, with the page dimmed beside it.
export const Wide = meta.story({
  play: async ({ canvas }) => {
    const { sheet } = await openSheet(canvas);
    await waitFor(() => expect(sheet.getBoundingClientRect().right).toBe(window.innerWidth));
    const box = sheet.getBoundingClientRect();
    await expect(box.height).toBe(window.innerHeight);
    await expect(box.width).toBeLessThan(window.innerWidth / 2);
  },
});

// On a tablet, with `fullScreenBelow={1280}`, the sheet still fills the screen, its content in a
// centred column at most 880px wide.
export const FullScreenOnTablet = meta.story({
  args: { fullScreenBelow: 1280, footer: true, rows: 30 },
  ...atWidth(1024, 768),
  play: async ({ canvas }) => {
    const { sheet } = await openSheet(canvas);
    await waitFor(() => expect(sheet.getBoundingClientRect().top).toBe(0));
    const box = sheet.getBoundingClientRect();
    await expect(box.left).toBe(0);
    await expect(box.width).toBe(window.innerWidth);
    await expect(box.height).toBe(window.innerHeight);
    const column = screen.getByRole("list").parentElement?.parentElement;
    await expect(column?.getBoundingClientRect().width).toBeLessThanOrEqual(880);
  },
});

// With `placement="bottom"` it rises from the foot of the screen: a heading, content that scrolls
// when it is long, and its action pinned under it.
export const BottomOnPhone = meta.story({
  ...PHONE_390,
  args: { placement: "bottom", footer: true, rows: 30 },
  play: async ({ canvas }) => {
    const { sheet } = await openSheet(canvas);
    await waitFor(() =>
      expect(sheet.getBoundingClientRect().bottom).toBeCloseTo(window.innerHeight, 0),
    );
    const box = sheet.getBoundingClientRect();
    await expect(box.width).toBe(window.innerWidth);
    await expect(box.height).toBeLessThanOrEqual(window.innerHeight * 0.78 + 1);
    const done = screen.getByRole("button", { name: "Done" });
    await expect(done).toBeVisible();
    await expect(done.getBoundingClientRect().bottom).toBeLessThanOrEqual(box.bottom);
  },
});

// A short bottom sheet is only as tall as its content.
export const BottomShort = meta.story({
  ...PHONE_390,
  args: { placement: "bottom", footer: true },
  play: async ({ canvas }) => {
    const { sheet } = await openSheet(canvas);
    await waitFor(() =>
      expect(sheet.getBoundingClientRect().bottom).toBeCloseTo(window.innerHeight, 0),
    );
    await expect(sheet.getBoundingClientRect().height).toBeLessThan(window.innerHeight / 2);
  },
});

// On a phone the footer stays at the foot of the screen, even when the content is short.
export const FooterOnPhone = meta.story({
  ...PHONE_390,
  args: { footer: true },
  play: async ({ canvas }) => {
    const { sheet } = await openSheet(canvas);
    await waitFor(() => expect(sheet.getBoundingClientRect().top).toBe(0));
    const footer = screen.getByRole("button", { name: "Done" }).parentElement;
    await expect(footer?.getBoundingClientRect().bottom).toBe(window.innerHeight);
    await userEvent.click(screen.getByRole("button", { name: "Done" }));
    await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
  },
});

/** The nearest ancestor that scrolls, whatever the sheet's markup between them. */
function scrollingAncestor(element: Element): Element | null {
  let parent = element.parentElement;
  while (parent && getComputedStyle(parent).overflowY !== "auto") parent = parent.parentElement;
  return parent;
}

// The close button's focus ring has room in the header. The scrolling content is clipped at its
// top edge, so nothing in it, such as a block pinned to its top, can cover the ring there, before
// or after the list scrolls. The story ends scrolled, with Close focused.
export const CloseRingClear = meta.story({
  ...PHONE_390,
  args: { rows: 30 },
  play: async ({ canvas }) => {
    const { sheet } = await openSheet(canvas);
    await waitFor(() => expect(sheet.getBoundingClientRect().top).toBe(0));
    const close = screen.getByRole("button", { name: "Close" });
    await userEvent.click(screen.getByRole("textbox", { name: "Weight" }));
    await userEvent.keyboard("{Shift>}{Tab}{/Shift}");
    await waitFor(() => expect(close).toHaveFocus());
    const style = getComputedStyle(close);
    const ring = Number.parseFloat(style.outlineOffset) + Number.parseFloat(style.outlineWidth);
    await expect(ring).toBeGreaterThan(0);
    const pinned = sheet.querySelector("[data-pinned]");
    const scroller = pinned && scrollingAncestor(pinned);
    if (!pinned || !scroller) throw new Error("No pinned block");
    for (const top of [0, 600]) {
      scroller.scrollTop = top;
      const ringBottom = close.getBoundingClientRect().bottom + ring;
      await expect(ringBottom).toBeLessThanOrEqual(scroller.getBoundingClientRect().top);
      await expect(ringBottom).toBeLessThanOrEqual(pinned.getBoundingClientRect().top);
    }
    await expect(scroller.scrollTop).toBeGreaterThan(0);
  },
});

function WithSearch({ onClose }: { onClose: () => void }) {
  const [search, setSearch] = useState("");
  return (
    <Sheet title="Library" onClose={onClose}>
      <SearchField label={demo({ key: "demo.weight" })} value={search} onChange={setSearch} />
    </Sheet>
  );
}

// Esc that something inside uses, such as a search it clears, doesn't also close the sheet.
export const EscapeUsedInside = meta.story({
  render: ({ onClose }) => <WithSearch onClose={onClose} />,
  play: async ({ args }) => {
    const search = await screen.findByRole("searchbox", { name: "Weight" });
    await userEvent.type(search, "row{Escape}");
    await expect(search).toHaveValue("");
    await expect(args.onClose).not.toHaveBeenCalled();
    await userEvent.keyboard("{Escape}");
    await expect(args.onClose).toHaveBeenCalledOnce();
  },
});
