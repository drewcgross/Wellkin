import { Plus } from "lucide-react";
import { createMemoryRouter, RouterProvider, useLocation } from "react-router";
import { expect, userEvent } from "storybook/test";
import preview from "../../../../../.storybook/preview.tsx";
import { ButtonLink, type ButtonLinkProps } from "./button-link.tsx";

/** Where the link leads, stood in for by its path. */
function Elsewhere() {
  return <p>{`Opened ${useLocation().pathname}`}</p>;
}

function Routed(props: ButtonLinkProps) {
  const router = createMemoryRouter(
    [
      { path: "/", element: <ButtonLink {...props} /> },
      { path: "*", Component: Elsewhere },
    ],
    { initialEntries: ["/"] },
  );
  return <RouterProvider router={router} />;
}

const meta = preview.meta({
  title: "Core/ButtonLink",
  component: Routed,
  args: { to: "/somewhere", children: "Record" },
});

export const Primary = meta.story({
  args: {
    children: (
      <>
        <Plus aria-hidden className="size-5" />
        Record
      </>
    ),
  },
  play: async ({ canvas }) => {
    const link = canvas.getByRole("link", { name: "Record" });
    await expect(link).toHaveStyle({ backgroundColor: "rgb(36, 122, 101)" });
    await userEvent.click(link);
    await expect(await canvas.findByText("Opened /somewhere")).toBeVisible();
  },
});

export const Secondary = meta.story({
  args: { variant: "secondary", children: "New check-in" },
  play: async ({ canvas }) => {
    const link = canvas.getByRole("link", { name: "New check-in" });
    await expect(link).toHaveStyle({ borderStyle: "solid", borderWidth: "1px" });
    await userEvent.click(link);
    await expect(await canvas.findByText("Opened /somewhere")).toBeVisible();
  },
});

export const Focused = meta.story({
  play: async ({ canvas }) => {
    await userEvent.tab();
    const link = canvas.getByRole("link", { name: "Record" });
    await expect(link).toHaveFocus();
    // The one global :focus-visible ring from the theme: 2px outline, 2px offset.
    await expect(link).toHaveStyle({
      outlineStyle: "solid",
      outlineWidth: "2px",
      outlineOffset: "2px",
    });
  },
});

// Wellkin's 44px target baseline, even for a short label.
export const TargetSize = meta.story({
  args: { children: "Go" },
  play: async ({ canvas }) => {
    const { width, height } = canvas.getByRole("link", { name: "Go" }).getBoundingClientRect();
    await expect(height).toBeGreaterThanOrEqual(44);
    await expect(width).toBeGreaterThanOrEqual(44);
  },
});
