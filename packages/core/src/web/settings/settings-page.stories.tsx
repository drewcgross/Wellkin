import { expect } from "storybook/test";
import { demo, withDemoText } from "../../../../../.storybook/demo-text.tsx";
import preview from "../../../../../.storybook/preview.tsx";
import { FormField } from "../form-field/form-field.tsx";
import { Select } from "../select/select.tsx";
import { ControlWidth } from "../form-field/control-width.ts";
import { Field, FieldGrid, FieldRow } from "./field-layout.tsx";
import { SettingsCard, SettingsBlock, SettingsPage, SettingsSection } from "./settings-page.tsx";

const DAYS = ["Monday", "Sunday"];

/** A settings page of two sections: names read together, then choices each at its own width. */
function Page() {
  return (
    <SettingsPage heading={demo({ key: "demo.personalDetails" })}>
      <SettingsCard>
        <SettingsBlock>
          <p className="text-text-strong text-xl font-bold">Ada Lovelace</p>
        </SettingsBlock>
        <SettingsSection heading={demo({ key: "demo.settings.name" })}>
          <FieldGrid>
            <FormField label={demo({ key: "demo.settings.firstName" })} defaultValue="Ada" />
            <FormField label={demo({ key: "demo.settings.lastName" })} defaultValue="Lovelace" />
          </FieldGrid>
        </SettingsSection>
        <SettingsSection heading={demo({ key: "demo.settings.routine" })}>
          <FieldRow>
            <FormField
              type="time"
              label={demo({ key: "demo.settings.bedtime" })}
              hint={demo({ key: "demo.settings.bedtimeHint" })}
              width={ControlWidth.Short}
              defaultValue="22:30"
            />
            <Field label={demo({ key: "demo.settings.firstDay" })}>
              {(control) => (
                <Select {...control} className={ControlWidth.Medium}>
                  {DAYS.map((day) => (
                    <option key={day}>{day}</option>
                  ))}
                </Select>
              )}
            </Field>
          </FieldRow>
        </SettingsSection>
      </SettingsCard>
    </SettingsPage>
  );
}

const meta = preview.meta({
  title: "Core/Settings/SettingsPage",
  component: Page,
  decorators: [withDemoText],
});

const box = (element: HTMLElement) => element.getBoundingClientRect();

/**
 * Headings nest under the page's, each section naming its fields. Names fill a column each, side
 * by side; a short value and a choice keep their own widths, side by side.
 */
export const Wide = meta.story({
  play: async ({ canvas }) => {
    await expect(canvas.getByRole("heading", { level: 2, name: "Personal details" })).toBeVisible();
    await expect(canvas.getByRole("region", { name: "Your name" })).toBeVisible();
    await expect(canvas.getByRole("region", { name: "Your routine" })).toBeVisible();

    const first = canvas.getByRole("textbox", { name: "First name" });
    const last = canvas.getByRole("textbox", { name: "Last name" });
    await expect(box(first).top).toBe(box(last).top);
    await expect(box(first).width).toBe(box(last).width);

    const bedtime = canvas.getByLabelText("Bedtime");
    const firstDay = canvas.getByRole("combobox", { name: "First day of week" });
    await expect(box(bedtime).width).toBe(176);
    await expect(box(firstDay).width).toBe(224);
    await expect(box(bedtime).top).toBe(box(firstDay).top);
    await expect(bedtime).toHaveAccessibleDescription("When you usually go to sleep.");
  },
});

/** On a narrow screen names stack in reading order; nothing is wider than the screen. */
export const Narrow = meta.story({
  globals: { viewport: { value: "mobile1" } },
  play: async ({ canvas }) => {
    const first = canvas.getByRole("textbox", { name: "First name" });
    const last = canvas.getByRole("textbox", { name: "Last name" });
    await expect(box(last).top).toBeGreaterThan(box(first).bottom);
    await expect(document.documentElement.scrollWidth).toBeLessThanOrEqual(window.innerWidth);
  },
});
