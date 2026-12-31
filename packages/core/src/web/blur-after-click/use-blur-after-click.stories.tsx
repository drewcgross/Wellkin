import { useRef, useState } from "react";
import { expect, fn, userEvent, waitFor } from "storybook/test";
import { demo, withDemoText } from "../../../../../.storybook/demo-text.tsx";
import preview from "../../../../../.storybook/preview.tsx";
import { Button } from "../button/button.tsx";
import { FormField } from "../form-field/form-field.tsx";
import { useBlurAfterClick } from "./use-blur-after-click.ts";

/** A field read as it is left: what is wrong with it shows above the button. */
function Form({ onSave }: { onSave: (isWrong: boolean) => void }) {
  const form = useRef<HTMLFormElement>(null);
  const [isWrong, setWrong] = useState(false);
  useBlurAfterClick(form);
  return (
    <form ref={form}>
      <FormField
        label={demo({ key: "demo.weight" })}
        onBlur={(event) => setWrong(event.target.value === "abc")}
        error={
          isWrong
            ? demo({ key: "demo.weightRange", values: { min: "20 kg", max: "400 kg" } })
            : undefined
        }
      />
      <Button onClick={() => onSave(isWrong)}>Save</Button>
      <p>Beside</p>
    </form>
  );
}

const meta = preview.meta({
  title: "Core/BlurAfterClick",
  component: Form,
  decorators: [withDemoText],
  args: { onSave: fn() },
});

// The button stays put until its click, which already knows what leaving the field found.
export const HeldForTheClick = meta.story({
  play: async ({ args, canvas }) => {
    const weight = canvas.getByRole("textbox", { name: "Weight" });
    const save = canvas.getByRole("button", { name: "Save" });
    await userEvent.type(weight, "abc");
    const { top } = save.getBoundingClientRect();
    const user = userEvent.setup();
    await user.pointer({ keys: "[MouseLeft>]", target: save });
    await expect(weight).not.toHaveFocus();
    await expect(save.getBoundingClientRect().top).toBe(top);
    await user.pointer({ keys: "[/MouseLeft]", target: save });
    await expect(args.onSave).toHaveBeenCalledOnce();
    await expect(args.onSave).toHaveBeenCalledWith(true);
    await expect(save.getBoundingClientRect().top).toBeGreaterThan(top);
  },
});

// Without a click to wait for, the field is told all the same.
export const NoClick = meta.story({
  play: async ({ canvas }) => {
    const weight = canvas.getByRole("textbox", { name: "Weight" });
    const save = canvas.getByRole("button", { name: "Save" });
    await userEvent.type(weight, "abc");
    const user = userEvent.setup();
    await user.pointer({ keys: "[MouseLeft>]", target: save });
    await user.pointer({ keys: "[/MouseLeft]", target: canvas.getByText("Beside") });
    await waitFor(() => expect(weight).toBeInvalid());

    await userEvent.clear(weight);
    await userEvent.tab();
    await expect(weight).toBeValid();
  },
});
