import { useState } from "react";
import { expect, userEvent } from "storybook/test";
import preview from "../../../../../.storybook/preview.tsx";
import { Button } from "../button/button.tsx";
import {
  ModuleActionScope,
  useModuleActionRecedes,
  useOwnPrimaryAction,
} from "./module-action.tsx";

/** The module's main action, primary unless the page has its own. */
function Record() {
  return <Button variant={useModuleActionRecedes() ? "secondary" : "primary"}>Record</Button>;
}

/** A page that gains a primary action of its own when an item is chosen. */
function Page() {
  const [chosen, setChosen] = useState(false);
  useOwnPrimaryAction(chosen);
  return chosen ? (
    <div className="flex gap-3">
      <Button>Record reading</Button>
      <Button variant="secondary" onClick={() => setChosen(false)}>
        Close
      </Button>
    </div>
  ) : (
    <Button variant="secondary" onClick={() => setChosen(true)}>
      Choose
    </Button>
  );
}

function Module() {
  return (
    <ModuleActionScope>
      <div className="flex flex-col items-start gap-4">
        <Record />
        <Page />
      </div>
    </ModuleActionScope>
  );
}

const meta = preview.meta({ title: "Core/ModuleHeader/ModuleAction", component: Module });

const background = (element: HTMLElement) => getComputedStyle(element).backgroundColor;

// The module's action is primary until the page shows one of its own, then recedes to match the
// page's secondary actions, and returns when the page's own action goes.
export const RecedesForThePage = meta.story({
  play: async ({ canvas }) => {
    const record = canvas.getByRole("button", { name: "Record" });
    const choose = canvas.getByRole("button", { name: "Choose" });
    const primary = background(record);
    await expect(primary).not.toBe(background(choose));

    await userEvent.click(choose);
    const own = canvas.getByRole("button", { name: "Record reading" });
    await expect(background(own)).toBe(primary);
    await expect(background(record)).toBe(
      background(canvas.getByRole("button", { name: "Close" })),
    );

    await userEvent.click(canvas.getByRole("button", { name: "Close" }));
    await expect(background(record)).toBe(primary);
  },
});
