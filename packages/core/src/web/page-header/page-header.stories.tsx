import { Plus } from "lucide-react";
import { expect } from "storybook/test";
import preview from "../../../../../.storybook/preview.tsx";
import { Button } from "../button/button.tsx";
import { PageHeader } from "./page-header.tsx";

const SHORT = "Nights you recorded.";
const LONG =
  "Each night you note, with how it went and when you went to sleep and woke. Wellkin lists them newest first, and a night you leave out is simply not shown: nothing is filled in for it.";

/** Two collection pages' headers, one under the other, as two equivalent screens would show them. */
function Headers({ width }: { width?: number }) {
  return (
    <div style={width === undefined ? undefined : { width }} className="flex flex-col gap-12">
      {[SHORT, LONG].map((description, index) => (
        <section key={index} data-testid={`header-${index}`}>
          <PageHeader
            heading={<h2 className="text-2xl">Nights</h2>}
            description={description}
            action={
              <Button>
                <Plus aria-hidden className="size-5" />
                Add night
              </Button>
            }
          />
        </section>
      ))}
    </div>
  );
}

const meta = preview.meta({
  title: "Core/PageHeader",
  component: Headers,
});

const rectOf = (element: Element) => element.getBoundingClientRect();

// The heading and description on the left, the action at the top right at its own width; however
// long the description, it wraps beside the action, which stays where it is.
export const Wide = meta.story({
  args: { width: 768 },
  play: async ({ canvas }) => {
    const [short, long] = canvas.getAllByRole("button", { name: "Add night" });
    const [shortHeading, longHeading] = canvas.getAllByRole("heading", { name: "Nights" });
    const longText = canvas.getByText(LONG);
    if (!short || !long || !shortHeading || !longHeading) throw new Error("Two headers expected");
    const header = rectOf(canvas.getByTestId("header-1"));

    await expect(rectOf(long).right).toBeCloseTo(header.right, 0);
    await expect(rectOf(long).top).toBeCloseTo(rectOf(longHeading).top, 0);
    await expect(rectOf(longText).right).toBeLessThan(rectOf(long).left);
    await expect(rectOf(longText).bottom).toBeGreaterThan(rectOf(long).bottom);
    // The same place in both headers: the description's length doesn't move it.
    await expect(rectOf(long).left).toBeCloseTo(rectOf(short).left, 0);
    await expect(rectOf(long).width).toBeCloseTo(rectOf(short).width, 0);
    await expect(rectOf(long).top - rectOf(longHeading).top).toBeCloseTo(
      rectOf(short).top - rectOf(shortHeading).top,
      0,
    );
  },
});

// Too narrow for both side by side: the action goes under the description, at its own width.
export const Narrow = meta.story({
  args: { width: 342 },
  play: async ({ canvas }) => {
    const [, long] = canvas.getAllByRole("button", { name: "Add night" });
    if (!long) throw new Error("Two headers expected");
    const header = rectOf(canvas.getByTestId("header-1"));
    await expect(rectOf(long).top).toBeGreaterThanOrEqual(rectOf(canvas.getByText(LONG)).bottom);
    await expect(rectOf(long).left).toBeCloseTo(header.left, 0);
    await expect(rectOf(long).width).toBeLessThan(header.width);
  },
});

// Without a description or an action, the heading alone.
export const HeadingOnly = meta.story({
  render: () => <PageHeader heading={<h2 className="text-2xl">Nights</h2>} />,
  play: async ({ canvas }) => {
    await expect(canvas.getByRole("heading", { name: "Nights" })).toBeVisible();
    await expect(canvas.queryByRole("button")).toBeNull();
  },
});
