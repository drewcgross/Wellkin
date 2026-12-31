import { expect, userEvent, within } from "storybook/test";
import { demo, withDemoText } from "../../../../../.storybook/demo-text.tsx";
import preview from "../../../../../.storybook/preview.tsx";
import { FieldLine } from "./field-line.tsx";
import { FieldFlag, FieldLook } from "./field-look.ts";
import { FormField, UnitPosition } from "./form-field.tsx";

const meta = preview.meta({
  title: "Core/FormField/Looks",
  component: FormField,
  decorators: [withDemoText],
  args: {
    name: "load",
    label: demo({ key: "demo.sets.load" }),
    unit: "kg",
    unitPosition: "outside",
    chars: 3,
    defaultValue: "40",
    inputMode: "decimal",
  },
});

const looks = [FieldLook.Outlined, FieldLook.Table, FieldLook.Inline] as const;
const flags = [undefined, FieldFlag.Invalid, FieldFlag.Missing] as const;
const unitPositions = Object.values(UnitPosition);

const loadError = demo({ key: "demo.weightRange", values: { min: "1 kg", max: "500 kg" } });
const loadMissing = demo({ key: "demo.sets.enterLoad" });
const errorText = "Enter a weight between 1 kg and 500 kg.";
const missingText = "Enter the load, or remove this set.";

const comboId = (look: FieldLook, flag: FieldFlag | undefined, unitPosition: UnitPosition) =>
  `${look}-${flag ?? "none"}-${unitPosition}`;

/** The width of `chars` characters of the field's own font. */
function charsWidth(input: HTMLElement, chars: number): number {
  const probe = document.createElement("span");
  probe.style.cssText = `position:absolute;visibility:hidden;width:${chars}ch;font:inherit;font-variant-numeric:tabular-nums`;
  input.parentElement?.append(probe);
  const width = probe.getBoundingClientRect().width;
  probe.remove();
  return width;
}

// Every look with every flag and every unit position. The accessible name carries the unit only
// when it is shown outside the box; a flag colours the box and its message alike, and holds while
// the field is focused.
export const AllLooks = meta.story({
  render: (args) => (
    <div className="grid gap-6">
      {looks.flatMap((look) =>
        flags.flatMap((flag) =>
          unitPositions.map((unitPosition) => (
            <div
              key={comboId(look, flag, unitPosition)}
              data-combo={comboId(look, flag, unitPosition)}
            >
              <FormField
                {...args}
                name={comboId(look, flag, unitPosition)}
                look={look}
                unitPosition={unitPosition}
                defaultValue={flag === FieldFlag.Missing ? "" : args.defaultValue}
                error={flag === FieldFlag.Invalid ? loadError : undefined}
                missing={flag === FieldFlag.Missing ? loadMissing : undefined}
              />
            </div>
          )),
        ),
      )}
    </div>
  ),
  play: async ({ canvasElement }) => {
    const error = getComputedStyle(document.documentElement).getPropertyValue("--wk-error");
    const warning = getComputedStyle(document.documentElement).getPropertyValue("--wk-warning");
    await expect(error).not.toBe(warning);

    for (const look of looks) {
      for (const flag of flags) {
        for (const unitPosition of unitPositions) {
          const cell = canvasElement.querySelector<HTMLElement>(
            `[data-combo="${comboId(look, flag, unitPosition)}"]`,
          );
          if (cell === null) throw new Error(`No field ${comboId(look, flag, unitPosition)}`);
          const field = within(cell);
          const name = unitPosition === UnitPosition.Outside ? "Load (kg)" : "Load";
          const input = field.getByRole("textbox", { name });

          await expect(input.getBoundingClientRect().height).toBeGreaterThanOrEqual(44);
          if (unitPosition === UnitPosition.None) await expect(field.queryByText("kg")).toBeNull();
          else await expect(field.getByText("kg")).toBeVisible();

          const edge = look === FieldLook.Outlined ? "borderTop" : "borderBottom";
          const border = () => {
            const style = getComputedStyle(input);
            return {
              width: style[`${edge}Width`],
              color: style[`${edge}Color`],
            };
          };
          if (flag === undefined) {
            await expect(input).not.toBeInvalid();
            await expect(input).not.toHaveAttribute("data-missing");
            await expect(border().width).toBe("1px");
            continue;
          }
          const message = field.getByText(flag === FieldFlag.Invalid ? errorText : missingText);
          await expect(message.closest("p")?.querySelector("svg")).not.toBeNull();
          await expect(input).toHaveAccessibleDescription(message.textContent ?? "");
          if (flag === FieldFlag.Invalid) {
            await expect(input).toBeInvalid();
            await expect(input).not.toHaveAttribute("data-missing");
          } else {
            // Missing is a warning, never an error.
            await expect(input).not.toBeInvalid();
            await expect(input).toHaveAttribute("data-missing", "true");
          }
          const flagged = border();
          await expect(flagged.width).toBe("2px");
          await expect(flagged.color).toBe(getComputedStyle(message).color);

          input.focus();
          await expect(input).toHaveFocus();
          await expect(border()).toEqual(flagged);
          input.blur();
        }
      }
    }
  },
});

// The defaults draw the outlined box with the unit inside, as every existing field does.
export const Defaults = meta.story({
  args: { unitPosition: undefined, chars: undefined },
  play: async ({ canvas }) => {
    const input = canvas.getByRole("textbox", { name: "Load" });
    const style = getComputedStyle(input);
    await expect(style.borderTopWidth).toBe("1px");
    await expect(style.borderTopLeftRadius).not.toBe("0px");
    await expect(style.paddingLeft).toBe("12px");
    const box = input.getBoundingClientRect();
    const unit = canvas.getByText("kg").getBoundingClientRect();
    await expect(unit.right).toBeLessThan(box.right);
    await expect(unit.left).toBeGreaterThan(box.left);
  },
});

// In a table cell the column heading shows the label, so the field hides it and reads it aloud,
// with the unit shown after the box: "Load (kg)".
export const Table = meta.story({
  args: { look: FieldLook.Table, labelHidden: true },
  play: async ({ canvas }) => {
    const input = canvas.getByRole("textbox", { name: "Load (kg)" });
    const label = canvas.getByText("Load").closest("label");
    await expect(label?.getBoundingClientRect().width).toBeLessThanOrEqual(1);
    const style = getComputedStyle(input);
    await expect(style.borderTopWidth).toBe("0px");
    await expect(style.borderBottomWidth).toBe("1px");
    await expect(style.borderTopLeftRadius).toBe("0px");
    await expect(style.fontVariantNumeric).toBe("tabular-nums");
    const box = input.getBoundingClientRect();
    await expect(box.height).toBeGreaterThanOrEqual(44);
    await expect(Math.round(box.width)).toBe(Math.round(charsWidth(input, 3) + 14));

    const unit = canvas.getByText("kg");
    await expect(unit).toHaveAttribute("aria-hidden", "true");
    await expect(Math.round(unit.getBoundingClientRect().left - box.right)).toBe(6);

    await userEvent.tab();
    await expect(input).toHaveFocus();
    const focused = getComputedStyle(input);
    await expect(focused.borderBottomWidth).toBe("2px");
    await expect(focused.outlineStyle).toBe("none");
    await expect(focused.backgroundColor).not.toBe("rgba(0, 0, 0, 0)");
  },
});

// Set into a line of content, with its label shown; underlined like a table cell.
export const Inline = meta.story({
  args: { look: FieldLook.Inline, unit: undefined, label: demo({ key: "demo.sets.reps" }) },
  play: async ({ canvas }) => {
    const input = canvas.getByRole("textbox", { name: "Reps" });
    await expect(canvas.getByText("Reps")).toBeVisible();
    await expect(getComputedStyle(input).borderBottomWidth).toBe("1px");
    await expect(getComputedStyle(input).borderTopLeftRadius).toBe("0px");
    await userEvent.tab();
    await expect(getComputedStyle(input).borderBottomWidth).toBe("2px");
  },
});

// Where the label already names the unit, it isn't read twice: "Reps", not "Reps (reps)".
export const UnitNotInLabel = meta.story({
  args: {
    look: FieldLook.Table,
    labelHidden: true,
    label: demo({ key: "demo.sets.reps" }),
    unit: "reps",
    unitInLabel: false,
    chars: 2,
    defaultValue: "8",
  },
  play: async ({ canvas }) => {
    await expect(canvas.getByRole("textbox", { name: "Reps" })).toBeInTheDocument();
    await expect(canvas.getByText("reps")).toHaveAttribute("aria-hidden", "true");
  },
});

// A hidden label still names the field, with no unit to add.
export const LabelHidden = meta.story({
  args: { labelHidden: true, unitPosition: "none", chars: undefined },
  play: async ({ canvas }) => {
    const input = canvas.getByRole("textbox", { name: "Load" });
    await expect(canvas.getByText("Load").getBoundingClientRect().width).toBeLessThanOrEqual(1);
    await expect(input).toBeVisible();
  },
});

// Outlined, sized to its longest value, with the unit outside the box.
export const OutlinedByContent = meta.story({
  play: async ({ canvas }) => {
    const input = canvas.getByRole("textbox", { name: "Load (kg)" });
    await expect(canvas.getByText("Load")).toBeVisible();
    const box = input.getBoundingClientRect();
    await expect(Math.round(box.width)).toBe(Math.round(charsWidth(input, 3) + 28));
    await expect(canvas.getByText("kg").getBoundingClientRect().left).toBeGreaterThan(box.right);
  },
});

// An error replaces a missing message: only one shows, and the field is invalid.
export const ErrorOverMissing = meta.story({
  args: {
    look: FieldLook.Table,
    labelHidden: true,
    defaultValue: "4000",
    missing: loadMissing,
    error: loadError,
  },
  play: async ({ canvas }) => {
    const input = canvas.getByRole("textbox", { name: "Load (kg)" });
    await expect(input).toBeInvalid();
    await expect(input).not.toHaveAttribute("data-missing");
    await expect(canvas.queryByText(missingText)).toBeNull();
    await expect(input).toHaveAccessibleDescription(errorText);
  },
});

const underlinedLooks = [FieldLook.Table, FieldLook.Inline] as const;
// In a line, and in a table's cells, an error leaves its field as wide as it was and the others
// where they were.
export const ErrorBesideOthers = meta.story({
  render: (args) => (
    <div className="grid gap-6">
      {[undefined, loadError].map((error) => (
        <div key={String(!!error)} data-error={!!error} className="w-fit max-w-full">
          <FieldLine>
            {["first", "second", "third"].map((name) => (
              <FormField
                {...args}
                key={name}
                name={name}
                error={name === "second" ? error : undefined}
              />
            ))}
          </FieldLine>
          <table>
            <tbody>
              <tr>
                {["fourth", "fifth"].map((name) => (
                  <td key={name} className="align-top">
                    <FormField
                      {...args}
                      name={name}
                      chars={12}
                      look={FieldLook.Table}
                      labelHidden
                      error={name === "fourth" ? error : undefined}
                    />
                  </td>
                ))}
              </tr>
            </tbody>
          </table>
        </div>
      ))}
    </div>
  ),
  play: async ({ canvas, canvasElement }) => {
    const [plain, withError] = [...canvasElement.querySelectorAll<HTMLElement>("[data-error]")].map(
      (group) =>
        within(group)
          .getAllByRole("textbox")
          .map((input) => {
            const { left, width } = input.getBoundingClientRect();
            return [left, width].map(Math.round);
          }),
    );
    await expect(withError).toEqual(plain);
    const [message] = canvas.getAllByText(errorText);
    await expect(message).toBeVisible();
    await expect(
      canvasElement.querySelector("[name=second][aria-invalid]"),
    ).toHaveAccessibleDescription(errorText);
  },
});

const flagged = Object.values(FieldFlag);

// A flagged underlined field keeps its flag's underline while focused, so focus draws the page's
// focus ring around it: plain to see on the page and in a dark brand card alike, whose
// error and missing colours are its own: axe checks both messages on it.
export const FlaggedFocus = meta.story({
  render: (args) => (
    <div className="grid gap-6">
      {[false, true].map((onBrand) => (
        <div
          key={String(onBrand)}
          data-surface={onBrand ? "brand" : "page"}
          className={onBrand ? "surface-brand surface-brand-tokens grid gap-6 p-4" : "grid gap-6"}
        >
          {underlinedLooks.flatMap((look) =>
            flagged.map((flag) => (
              <div key={`${look}-${flag}`} data-combo={`${look}-${flag}`}>
                <FormField
                  {...args}
                  name={`${onBrand ? "brand" : "page"}-${look}-${flag}`}
                  look={look}
                  defaultValue={flag === FieldFlag.Missing ? "" : args.defaultValue}
                  error={flag === FieldFlag.Invalid ? loadError : undefined}
                  missing={flag === FieldFlag.Missing ? loadMissing : undefined}
                />
              </div>
            )),
          )}
        </div>
      ))}
    </div>
  ),
  play: async ({ canvasElement }) => {
    for (const surface of canvasElement.querySelectorAll<HTMLElement>("[data-surface]")) {
      const focusColour = getComputedStyle(surface).getPropertyValue("--wk-focus").trim();
      for (const cell of surface.querySelectorAll<HTMLElement>("[data-combo]")) {
        const input = within(cell).getByRole("textbox");
        input.focus();
        const style = getComputedStyle(input);
        await expect(style.outlineStyle).toBe("solid");
        await expect(style.outlineWidth).toBe("2px");
        await expect(style.outlineColor).toBe(colourOf(surface, focusColour));
        input.blur();
      }
      const message = within(surface).getAllByText(errorText)[0] ?? surface;
      const invalid = getComputedStyle(surface).getPropertyValue("--wk-error").trim();
      await expect(getComputedStyle(message).color).toBe(colourOf(surface, invalid));
    }
  },
});

/** `colour` as the browser computes it, inside `scope`. */
function colourOf(scope: HTMLElement, colour: string): string {
  const probe = document.createElement("i");
  probe.style.color = colour;
  scope.append(probe);
  const computed = getComputedStyle(probe).color;
  probe.remove();
  return computed;
}
