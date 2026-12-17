import { expect, type Locator, type Page, test } from "@playwright/test";
import { PersonaKey } from "@wellkin/dev-seed";
import { initialsOf, pictureOf } from "./account.ts";
import { expectNoAxeViolations } from "./axe.ts";
import { restoreAccountAfterEach } from "./restore.ts";
import { solidPng } from "./pictures.ts";

/** Picks `file` through the dialog's button that opens the file chooser. */
async function pick(dialog: Locator, button: string, file: { name: string; buffer: Buffer }) {
  const chooser = dialog.page().waitForEvent("filechooser");
  await dialog.getByRole("button", { name: button }).click();
  await (await chooser).setFiles({ ...file, mimeType: "image/png" });
}

/** Opens the avatar dialog from the Personal details tab. */
async function openDialog(page: Page): Promise<Locator> {
  await page.getByRole("button", { name: "Change avatar" }).click();
  const dialog = page.getByRole("dialog", { name: "Change avatar" });
  await expect(dialog.getByRole("group", { name: "Avatar" })).toBeVisible();
  return dialog;
}

/** Saves the dialog's change, which closes it. */
async function save(page: Page, dialog: Locator) {
  await dialog.getByRole("button", { name: "Save avatar" }).click();
  await expect(dialog).toBeHidden();
  await expect(
    page
      .getByRole("region", { name: /Notifications/ })
      .getByText("Avatar saved")
      .last(),
  ).toBeVisible();
}

const bannerAvatar = (page: Page) =>
  page
    .getByRole("banner")
    .getByRole("button", { name: "My account" })
    .getByRole("img", { name: "Your avatar" });

const bannerPicture = (page: Page) => pictureOf(bannerAvatar(page));

test.describe("Avatar picture", () => {
  restoreAccountAfterEach(PersonaKey.New);

  test("a user uploads, replaces, chooses and removes their picture in the avatar dialog; a bad file or Cancel changes nothing", async ({
    page,
  }) => {
    await page.goto("/account/personal");
    await expect.poll(() => initialsOf(bannerAvatar(page))).toBe("NN");
    let dialog = await openDialog(page);
    await expect(dialog.getByRole("radio", { name: "Use my initials" })).toBeChecked();
    await expectNoAxeViolations(page);

    await pick(dialog, "Upload a picture", {
      name: "wide.png",
      buffer: solidPng(640, 360, [30, 120, 90]),
    });
    await expect(dialog.getByRole("radio", { name: "Use a picture" })).toBeChecked();
    await expectNoAxeViolations(page);
    await save(page, dialog);
    await expect.poll(() => bannerPicture(page)).toMatch(/^data:image\/webp;base64,/);
    const first = await bannerPicture(page);

    dialog = await openDialog(page);
    await pick(dialog, "Replace picture", {
      name: "tall.png",
      buffer: solidPng(200, 500, [200, 80, 40]),
    });
    await save(page, dialog);
    await expect.poll(() => bannerPicture(page)).not.toBe(first);
    const second = await bannerPicture(page);

    // Choosing the initials keeps the picture, which can then be chosen again.
    dialog = await openDialog(page);
    await dialog.getByRole("radio", { name: "Use my initials" }).check();
    await save(page, dialog);
    await expect.poll(() => bannerPicture(page)).toBeNull();
    dialog = await openDialog(page);
    await dialog.getByRole("radio", { name: "Use a picture" }).check();
    await save(page, dialog);
    await expect.poll(() => bannerPicture(page)).toBe(second);

    // A bad file says why; Cancel then drops the choice made after it.
    dialog = await openDialog(page);
    await pick(dialog, "Replace picture", {
      name: "notes.png",
      buffer: Buffer.from("not a picture"),
    });
    await expect(dialog.getByRole("alert")).toHaveText("Choose an image file.");
    await dialog.getByRole("radio", { name: "Use my initials" }).check();
    await dialog.getByRole("button", { name: "Cancel" }).click();
    await expect(dialog).toBeHidden();
    await page.reload();
    await expect.poll(() => bannerPicture(page)).toBe(second);

    // Removed, as the other journeys expect of this persona.
    dialog = await openDialog(page);
    await dialog.getByRole("button", { name: "Remove picture" }).click();
    await save(page, dialog);
    await expect.poll(() => bannerPicture(page)).toBeNull();
    await expect.poll(() => initialsOf(bannerAvatar(page))).toBe("NN");
    dialog = await openDialog(page);
    await expect(dialog.getByRole("radio", { name: "Use a picture" })).toBeDisabled();
  });
});
