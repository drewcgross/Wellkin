import { expect, type Page, test } from "@playwright/test";
import { initialsOf, pictureOf } from "./account.ts";
import { expectNoAxeViolations } from "./axe.ts";
import { solidPng } from "./pictures.ts";

/** Picks `file` through the button that opens the file chooser. */
async function pick(page: Page, button: string, file: { name: string; buffer: Buffer }) {
  const chooser = page.waitForEvent("filechooser");
  await page.getByRole("button", { name: button }).click();
  await (await chooser).setFiles({ ...file, mimeType: "image/png" });
}

const bannerAvatar = (page: Page) =>
  page
    .getByRole("banner")
    .getByRole("button", { name: "My account" })
    .getByRole("img", { name: "Your avatar" });

const bannerPicture = (page: Page) => pictureOf(bannerAvatar(page));

test.describe("Avatar picture", () => {
  test("a user uploads, replaces, chooses and removes their picture, each at once; a bad file changes nothing", async ({
    page,
  }) => {
    await page.goto("/account/personal");
    const chooser = page.getByRole("region", { name: "Your avatar" });
    await expect(chooser.getByRole("radio", { name: "Use my initials" })).toBeChecked();
    await expect.poll(() => initialsOf(bannerAvatar(page))).toBe("NN");
    await expectNoAxeViolations(page);

    await pick(page, "Upload a picture", {
      name: "wide.png",
      buffer: solidPng(640, 360, [30, 120, 90]),
    });
    await expect(
      page.getByRole("region", { name: /Notifications/ }).getByText("Avatar saved"),
    ).toBeVisible();
    await expect(chooser.getByRole("radio", { name: "Use a picture" })).toBeChecked();
    await expectNoAxeViolations(page);
    await expect.poll(() => bannerPicture(page)).toMatch(/^data:image\/webp;base64,/);
    const first = await bannerPicture(page);

    await pick(page, "Replace picture", {
      name: "tall.png",
      buffer: solidPng(200, 500, [200, 80, 40]),
    });
    await expect.poll(() => bannerPicture(page)).not.toBe(first);
    const second = await bannerPicture(page);

    // Choosing the initials keeps the picture, which can then be chosen again.
    await chooser.getByRole("radio", { name: "Use my initials" }).check();
    await expect.poll(() => bannerPicture(page)).toBeNull();
    await chooser.getByRole("radio", { name: "Use a picture" }).check();
    await expect.poll(() => bannerPicture(page)).toBe(second);

    await pick(page, "Replace picture", {
      name: "notes.png",
      buffer: Buffer.from("not a picture"),
    });
    await expect(chooser.getByRole("alert")).toHaveText("Choose an image file, such as a photo.");
    await page.reload();
    await expect.poll(() => bannerPicture(page)).toBe(second);

    // Removed, as the other journeys expect of this persona.
    await page.getByRole("button", { name: "Remove picture" }).click();
    await expect.poll(() => bannerPicture(page)).toBeNull();
    await expect.poll(() => initialsOf(bannerAvatar(page))).toBe("NN");
    await expect(chooser.getByRole("radio", { name: "Use a picture" })).toBeDisabled();
  });
});
