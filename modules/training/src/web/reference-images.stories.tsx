import { toast } from "@wellkin/core/web";
import { http } from "msw";
import { expect, userEvent, waitFor, within } from "storybook/test";
import { z } from "zod";
import preview from "../../../../.storybook/preview.tsx";
import { tokenTextColour } from "../../../../.storybook/token-colour.ts";
import { exerciseOf, STORY_LIBRARY } from "../../seed.ts";
import type { Exercise } from "./exercises-query.ts";
import { api, failure, GET, ok, REFERENCE_LINKS, RoutedPage } from "./exercises-page.fixtures.tsx";

const API = "/api/capabilities";
const ADD = `${API}/modules/training/addExerciseImage`;
const VIEW = `${API}/modules/training/getExerciseImage`;
const REMOVE = `${API}/modules/training/removeExerciseImage`;
const idBody = z.object({ id: z.string() });
const addBody = z.object({ id: z.string(), exercise: z.string(), image: z.string() });

/** A picture standing in for a reference image: a block of one colour, `width`×`height`. */
const picture = (colour: string, width = 320, height = 240) =>
  `data:image/svg+xml,${encodeURIComponent(
    `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}"><rect width="100%" height="100%" fill="${colour}"/></svg>`,
  )}`;
/** Colours telling the images apart, from the theme. */
const COLOURS = ["text-primary", "text-error", "text-text-strong", "text-warning", "text-success"];
const colourOf = (n: number) => tokenTextColour(COLOURS[n % COLOURS.length] ?? "text-primary");
const imageOf = (n: number) => ({
  id: `01963d40-0000-7000-8000-0000000005${String(n).padStart(2, "0")}`,
  thumbnail: picture(colourOf(n - 1)),
});

const pushUp = STORY_LIBRARY.find(({ name }) => name === "Push-up");
const WELLKIN = { ...exerciseOf({ id: pushUp?.id ?? "", name: "Push-up" }), ...pushUp };
const OWN = exerciseOf({
  id: "01963d40-0000-7000-8000-000000000501",
  name: "Wall plank",
  origin: "private",
});

/**
 * The Training API, faked with `exercise` holding `images`: adding and removing keep, unless
 * `refuse` answers each add with that rule. Records each add's request.
 */
function imagesApi(exercise: Exercise, images = exercise.images, refuse?: string) {
  let kept = [...images];
  const adds: z.infer<typeof addBody>[] = [];
  return {
    adds,
    handlers: [
      http.post(GET, async ({ request }) => {
        const { id } = idBody.parse(await request.clone().json());
        return id === exercise.id ? ok({ ...exercise, images: kept }) : undefined;
      }),
      http.post(VIEW, async ({ request }) => {
        const { id } = idBody.parse(await request.json());
        const found = kept.findIndex((image) => image.id === id);
        if (found < 0) return failure("not_found", 404);
        return ok({
          id,
          exercise: exercise.id,
          image: picture(colourOf(found), 1600, 1200),
          width: 1600,
          height: 1200,
        });
      }),
      http.post(ADD, async ({ request }) => {
        const body = addBody.parse(await request.json());
        adds.push(body);
        if (refuse) {
          return Response.json(
            {
              ok: false,
              error: {
                code: "rule_violation",
                message: "Refused",
                details: { violations: [{ field: "image", rule: refuse }] },
              },
            },
            { status: 422 },
          );
        }
        const added = { id: body.id, thumbnail: `data:image/webp;base64,${body.image}` };
        kept.push(added);
        return ok(added);
      }),
      http.post(REMOVE, async ({ request }) => {
        const { id } = idBody.parse(await request.json());
        kept = kept.filter((image) => image.id !== id);
        return ok({ id });
      }),
      ...api([...STORY_LIBRARY, OWN]),
    ],
  };
}

let fake = imagesApi(OWN);

const meta = preview.meta({
  title: "Training/Reference images",
  component: RoutedPage,
  args: { path: `/training/exercises/${OWN.id}` },
  beforeEach: () => () => toast.dismissAll(),
});

const body = () => within(document.body);
const regionOf = (canvas: ReturnType<typeof within>) =>
  canvas.findByRole("region", { name: "References" });
const references = async (canvas: ReturnType<typeof within>) => within(await regionOf(canvas));
/** Opens Add an image's dialog from References, and returns it. */
async function openAdd(canvas: ReturnType<typeof within>) {
  await userEvent.click((await references(canvas)).getByRole("button", { name: "Add an image" }));
  return within(await body().findByRole("dialog", { name: "Add an image" }));
}
/** Chooses `file` in the open dialog, as its Choose an image's file picker would. */
async function choose(file: File) {
  const input = (await body().findByRole("dialog")).querySelector("input[type=file]");
  if (!(input instanceof HTMLInputElement)) throw new Error("No file input");
  await userEvent.upload(input, file);
}

async function photo(width: number, height: number): Promise<File> {
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const context = canvas.getContext("2d");
  if (!context) throw new Error("No 2D canvas");
  context.fillStyle = tokenTextColour("text-primary");
  context.fillRect(0, 0, width, height);
  const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, "image/jpeg"));
  if (!blob) throw new Error("No JPEG");
  return new File([blob], "plank.jpg", { type: "image/jpeg" });
}

// A Wellkin exercise's images: thumbnails, each opening in full. Nothing to add or remove.
export const ViewWellkinImages = meta.story({
  args: { path: `/training/exercises/${WELLKIN.id}` },
  beforeEach: ({ msw }) => {
    fake = imagesApi(WELLKIN, [imageOf(1), imageOf(2)]);
    msw.use(...fake.handlers);
  },
  play: async ({ canvas }) => {
    const region = await references(canvas);
    await expect(region.queryByRole("button", { name: "Add an image" })).toBeNull();
    await expect(region.queryByRole("button", { name: /Remove image/ })).toBeNull();

    await userEvent.click(region.getByRole("button", { name: "Image 2 of 2" }));

    const dialog = within(await body().findByRole("dialog", { name: "Push-up: image 2 of 2" }));
    await expect(await dialog.findByRole("img", { name: "Image 2 of 2" })).toBeVisible();
  },
});

// A Wellkin exercise with no images has no References.
export const NoReferences = meta.story({
  args: { path: `/training/exercises/${WELLKIN.id}` },
  beforeEach: ({ msw }) => {
    fake = imagesApi(WELLKIN, []);
    msw.use(...fake.handlers);
  },
  play: async ({ canvas }) => {
    await canvas.findByRole("region", { name: "Push-up" });
    await expect(canvas.queryByRole("region", { name: "References" })).toBeNull();
  },
});

// The user's own exercise with a link and images: the add actions follow them, together, the same
// lightweight plus actions as Add a tag.
export const OwnReferences = meta.story({
  beforeEach: ({ msw }) => {
    fake = imagesApi(OWN, [imageOf(1), imageOf(2)]);
    msw.use(
      http.post(REFERENCE_LINKS, () =>
        ok({
          items: [
            {
              id: "01963d40-0000-7000-8000-000000000601",
              url: "https://www.youtube.com/watch?v=IODxDxX7oi4",
              label: "Form check",
              version: 1,
            },
          ],
        }),
      ),
      ...fake.handlers,
    );
  },
  play: async ({ canvas }) => {
    const region = await references(canvas);
    await expect(await region.findByRole("link", { name: /^Form check/ })).toBeVisible();
    const actions = within(region.getByRole("group", { name: "Add to references" }));
    await expect(actions.getByRole("button", { name: "Add a video link" })).toBeVisible();
    await expect(actions.getByRole("button", { name: "Add an image" })).toBeVisible();
  },
});

// Add an image opens a dialog that gives the limits before any file is chosen.
export const AddImageDialog = meta.story({
  beforeEach: ({ msw }) => {
    fake = imagesApi(OWN, []);
    msw.use(...fake.handlers);
  },
  play: async ({ canvas }) => {
    const dialog = await openAdd(canvas);
    await expect(dialog.getByText("Up to 5 images: JPEG, PNG or WebP, 10 MB each.")).toBeVisible();
    await expect(dialog.getByRole("button", { name: "Choose an image" })).toBeVisible();
    await expect(dialog.queryByText(/licensing/)).toBeNull();
  },
});

// The user adds an image to their own exercise: the browser shrinks it to 2048 px, and it shows
// once kept, closing the dialog.
export const AddAnImage = meta.story({
  beforeEach: ({ msw }) => {
    fake = imagesApi(OWN, []);
    msw.use(...fake.handlers);
  },
  play: async ({ canvas }) => {
    const region = await references(canvas);
    await expect(region.queryByText(/^Up to 5 images/)).toBeNull();
    await openAdd(canvas);

    await choose(await photo(3000, 1500));

    await expect(await body().findByText("Image added")).toBeVisible();
    await waitFor(() => expect(body().queryByRole("dialog")).toBeNull());
    await expect(await region.findByRole("button", { name: "Image 1 of 1" })).toBeVisible();
    const sent = new Image();
    sent.src = `data:image;base64,${fake.adds[0]?.image ?? ""}`;
    await sent.decode();
    await expect({ width: sent.naturalWidth, height: sent.naturalHeight }).toEqual({
      width: 2048,
      height: 1024,
    });
  },
});

// Cancel puts the dialog away, adding nothing.
export const CancelAddingAnImage = meta.story({
  beforeEach: ({ msw }) => {
    fake = imagesApi(OWN, []);
    msw.use(...fake.handlers);
  },
  play: async ({ canvas }) => {
    const dialog = await openAdd(canvas);
    await userEvent.click(dialog.getByRole("button", { name: "Cancel" }));
    await expect(body().queryByRole("dialog")).toBeNull();
    await expect(fake.adds).toEqual([]);
  },
});

// A file over 10 MB is refused in the browser, before any upload; the dialog says why.
export const FileTooBig = meta.story({
  beforeEach: ({ msw }) => {
    fake = imagesApi(OWN, []);
    msw.use(...fake.handlers);
  },
  play: async ({ canvas }) => {
    const dialog = await openAdd(canvas);
    const big = new File([new Uint8Array(10 * 1024 * 1024 + 1)], "big.png", { type: "image/png" });

    await choose(big);

    await expect(
      await dialog.findByText("That file is over 10 MB. Choose a smaller one."),
    ).toBeVisible();
    await expect(fake.adds).toEqual([]);
  },
});

// The server can't decode what the browser sent: the dialog stays open and says so.
export const ServerRefusesTheImage = meta.story({
  beforeEach: ({ msw }) => {
    fake = imagesApi(OWN, [], "not_image");
    msw.use(...fake.handlers);
  },
  play: async ({ canvas }) => {
    const dialog = await openAdd(canvas);

    await choose(await photo(200, 100));

    await expect(
      await dialog.findByText("That image couldn't be read. Choose a JPEG, PNG or WebP image."),
    ).toBeVisible();
  },
});

// Removing an image confirms first, as it is deleted for good.
export const RemoveAnImage = meta.story({
  beforeEach: ({ msw }) => {
    fake = imagesApi(OWN, [imageOf(1), imageOf(2)]);
    msw.use(...fake.handlers);
  },
  play: async ({ canvas }) => {
    const region = await references(canvas);

    await userEvent.click(await region.findByRole("button", { name: "Remove image 1" }));
    const confirm = within(await body().findByRole("alertdialog", { name: "Remove image 1?" }));
    await expect(
      confirm.getByText("It's deleted for good. Copies you made of this exercise keep theirs."),
    ).toBeVisible();
    await userEvent.click(confirm.getByRole("button", { name: "Remove image" }));

    await expect(await body().findByText("Image removed")).toBeVisible();
    await waitFor(() => expect(region.getAllByRole("button", { name: /^Image/ })).toHaveLength(1));
    await expect(region.getByRole("button", { name: "Image 1 of 1" })).toBeVisible();
  },
});

// An exercise with five images, as many as it holds: References says so, and Add an image goes.
export const AsManyAsItHolds = meta.story({
  beforeEach: ({ msw }) => {
    fake = imagesApi(OWN, [1, 2, 3, 4, 5].map(imageOf));
    msw.use(...fake.handlers);
  },
  play: async ({ canvas }) => {
    const region = await references(canvas);
    await expect(
      region.getByText(
        "This exercise has 5 images, as many as it can hold. Remove one to add another.",
      ),
    ).toBeVisible();
    await expect(region.queryByRole("button", { name: "Add an image" })).toBeNull();
  },
});
