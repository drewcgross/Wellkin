import { expect, type Locator, test } from "@playwright/test";
import { expectNoAxeViolations } from "./axe.ts";

// On a phone, a group editor fits the screen: every control is in reach without scrolling
// sideways, and each member's move and remove buttons stay full-size touch targets.
const PHONE = { width: 390, height: 844 };
const TOUCH_TARGET = 44;

async function expectWithinScreen(control: Locator) {
  const box = await control.boundingBox();
  expect(box).not.toBeNull();
  if (box === null) return;
  expect(box.x).toBeGreaterThanOrEqual(0);
  expect(box.x + box.width).toBeLessThanOrEqual(PHONE.width);
}

for (const { path, form } of [
  { path: "/biometrics/check-ins/new", form: "New check-in" },
  { path: "/biometrics/tracking-groups/new", form: "New tracking group" },
]) {
  test(`${form} fits a phone screen`, async ({ page }) => {
    await page.setViewportSize(PHONE);
    await page.goto(path);
    const editor = page.getByRole("form", { name: form });
    const picker = editor.getByRole("combobox", { name: "Add a measurement" });
    // The measurements with the longest names, so a member row is at its widest.
    const offered = await picker.getByRole("option").allTextContents();
    const longNamed = offered.toSorted((a, b) => b.length - a.length).slice(0, 3);
    for (const name of longNamed) {
      await picker.selectOption(name);
      await editor.getByRole("button", { name: "Add", exact: true }).click();
    }

    const overflow = await page.evaluate(
      () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
    );
    expect(overflow).toBe(0);
    for (const control of [
      editor.getByRole("textbox", { name: "Name" }),
      editor.getByRole("textbox", { name: "Description (optional)" }),
      picker,
    ]) {
      await expectWithinScreen(control);
    }
    for (const name of longNamed) {
      for (const label of [`Move ${name} up`, `Move ${name} down`, `Remove ${name}`]) {
        const button = editor.getByRole("button", { name: label, exact: true });
        await expectWithinScreen(button);
        const box = await button.boundingBox();
        expect(box?.width).toBeGreaterThanOrEqual(TOUCH_TARGET);
        expect(box?.height).toBeGreaterThanOrEqual(TOUCH_TARGET);
      }
    }
    await expectNoAxeViolations(page);
  });
}
