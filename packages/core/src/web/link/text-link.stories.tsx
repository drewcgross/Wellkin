import { createMemoryRouter, RouterProvider, useLocation } from "react-router";
import { expect, userEvent } from "storybook/test";
import preview from "../../../../../.storybook/preview.tsx";
import { TextLink, type TextLinkProps } from "./text-link.tsx";

/** Where the link leads, stood in for by its path. */
function Elsewhere() {
  return <p>{`Opened ${useLocation().pathname}`}</p>;
}

function Routed(props: TextLinkProps) {
  const router = createMemoryRouter(
    [
      { path: "/", element: <TextLink {...props} /> },
      { path: "*", Component: Elsewhere },
    ],
    { initialEntries: ["/"] },
  );
  return <RouterProvider router={router} />;
}

const meta = preview.meta({
  title: "Core/TextLink",
  component: Routed,
  args: { to: "/history", children: "View history" },
});

export const Plain = meta.story({
  play: async ({ canvas }) => {
    const link = canvas.getByRole("link", { name: "View history" });
    await expect(link).toHaveStyle({ color: "rgb(36, 122, 101)", fontWeight: "600" });
    await expect(link.querySelector("svg")).toBeNull();
    await userEvent.click(link);
    await expect(await canvas.findByText("Opened /history")).toBeVisible();
  },
});

export const WithChevron = meta.story({
  args: { chevron: true },
  play: async ({ canvas }) => {
    const link = canvas.getByRole("link", { name: "View history" });
    await expect(link.querySelector("svg")).toHaveAttribute("aria-hidden", "true");
  },
});
