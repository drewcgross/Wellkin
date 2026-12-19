import { expect } from "storybook/test";
import preview from "../../../../../.storybook/preview.tsx";
import { Identifier } from "./identifier.tsx";

const KEY = "modules.sleep.summary.lastNight";

/** `width`: the room around the identifier. */
function AfterItsWording({ width }: { width?: number }) {
  return (
    <p style={{ width }} className="flex flex-col">
      <strong>Last night</strong>
      <Identifier>{KEY}</Identifier>
    </p>
  );
}

const meta = preview.meta({
  title: "Core/Identifier",
  component: AfterItsWording,
});

/** Secondary to the wording above it: smaller and muted, in the wording's typeface. */
export const Default = meta.story({
  play: async ({ canvas }) => {
    const identifier = getComputedStyle(canvas.getByText(KEY));
    const wording = getComputedStyle(canvas.getByText("Last night"));
    await expect(Number.parseFloat(identifier.fontSize)).toBeLessThan(
      Number.parseFloat(wording.fontSize),
    );
    await expect(identifier.color).not.toBe(wording.color);
    await expect(identifier.fontFamily).toBe(wording.fontFamily);
  },
});

/** Narrow: it wraps after a dot, each part whole, and stays within its room. */
export const Narrow = meta.story({
  args: { width: 120 },
  play: async ({ canvas }) => {
    const identifier = canvas.getByText(KEY);
    await expect(identifier.textContent).toBe(KEY);
    const lines = new Set(
      [...identifier.childNodes].flatMap((node) => {
        if (node.nodeType !== Node.TEXT_NODE) return [];
        const range = document.createRange();
        range.selectNodeContents(node);
        // A part broken mid-word would sit on more than one line.
        const rects = range.getClientRects();
        return rects.length === 1 ? [Math.round(rects[0]?.top ?? 0)] : [Number.NaN];
      }),
    );
    await expect(lines.has(Number.NaN)).toBe(false);
    await expect(lines.size).toBeGreaterThan(1);
    const room = identifier.parentElement?.getBoundingClientRect().right ?? 0;
    await expect(identifier.getBoundingClientRect().right).toBeLessThanOrEqual(room);
  },
});
