import { randomUUID } from "node:crypto";
import { fixedClock, newEntityId } from "@wellkin/core";
import { PersonaKey } from "@wellkin/dev-seed";
import { expectNoAxeViolations } from "./axe.ts";
import { expect, test } from "./fixtures.ts";
import { invokerAs } from "./invoke.ts";
import { restoreTrainingAfterEach } from "./restore.ts";

// Any host a link's site or its player could be fetched from.
const THIRD_PARTY =
  /^https:\/\/([\w-]+\.)*(youtube\.com|youtube-nocookie\.com|youtu\.be|vimeo\.com|ytimg\.com|vimeocdn\.com)\//;

// Nova adds a reference link to an exercise of her own and plays it on the page: a channel is
// refused, as a link must take her to one video. Nothing loads
// from the video's site until she asks; the player is stood in for, so the journey never
// depends on the site being reachable.
restoreTrainingAfterEach(PersonaKey.New);

test("add a reference link to an exercise and play it here", async ({ page, stack }) => {
  // Unique per run: it is retired, not deleted, after the test.
  const name = `Hollow hold ${randomUUID().slice(0, 8)}`;
  const exercise = await invokerAs(PersonaKey.New, stack.apiUrl)(
    "modules.training.createExercise",
    {
      // Any instant will do: the random bits make each id new.
      id: newEntityId(fixedClock(new Date("2026-01-01T00:00:00.000Z"))),
      name,
    },
  );
  const thirdParty: string[] = [];
  await page.route(THIRD_PARTY, async (route) => {
    thirdParty.push(route.request().url());
    await route.fulfill({ contentType: "text/html", body: "<title>Player</title>" });
  });

  await page.goto(`/training/exercises/${exercise.id}`);
  const references = page.getByRole("region", { name: "References" });
  await references.getByRole("button", { name: "Add a video link" }).click();
  const dialog = page.getByRole("dialog", { name: "Add a video link" });
  const address = dialog.getByRole("textbox", { name: "Address" });
  await expect(address).toHaveAccessibleDescription(/one YouTube or Vimeo video/);
  await address.fill("https://www.youtube.com/@wellkin");
  await dialog.getByRole("button", { name: "Add link" }).click();
  await expect(address).toHaveAccessibleDescription(/Link to one video, not a channel/);
  await address.fill("https://youtu.be/IODxDxX7oi4");
  await dialog.getByRole("textbox", { name: "Label (optional)" }).fill("Hold it tight");
  await dialog.getByRole("button", { name: "Add link" }).click();

  const link = references.getByRole("link", { name: "Hold it tight (opens in a new tab)" });
  await expect(link).toHaveAttribute("href", "https://youtu.be/IODxDxX7oi4");
  await expect(link).toHaveAttribute("target", "_blank");
  await expectNoAxeViolations(page);
  expect(thirdParty).toEqual([]);

  await references.getByRole("button", { name: "Play here" }).click();
  await expect(references.getByTitle("Hold it tight video")).toHaveAttribute(
    "src",
    "https://www.youtube-nocookie.com/embed/IODxDxX7oi4",
  );
  await expect
    .poll(() => thirdParty)
    .toContain("https://www.youtube-nocookie.com/embed/IODxDxX7oi4");
  await expect(link).toBeVisible();
});
