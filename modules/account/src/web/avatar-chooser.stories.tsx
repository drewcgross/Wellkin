import { QueryClient, QueryClientProvider, useQuery } from "@tanstack/react-query";
import { ClientProvider, createClient, useClient } from "@wellkin/client";
import { coreCatalogue, createTextRenderer } from "@wellkin/core";
import { TextProvider, Toaster, toast } from "@wellkin/core/web";
import { HttpResponse, http } from "msw";
import { expect, userEvent, waitFor, within } from "storybook/test";
import { z } from "zod";
import preview from "../../../../.storybook/preview.tsx";
import { tokenTextColour } from "../../../../.storybook/token-colour.ts";
import { accountMessages } from "../../messages.ts";
import { AvatarChooser } from "./avatar-chooser.tsx";
import type { Avatar } from "./avatar-draft.ts";
import { avatarQuery } from "./avatar-queries.ts";

const API = "/api/capabilities/system/account";
const renderText = createTextRenderer({ bundled: { ...coreCatalogue, ...accountMessages } });

/** A saved picture, as getAvatar returns it: one lossless WebP pixel. */
const SAVED_PICTURE = "data:image/webp;base64,UklGRhoAAABXRUJQVlA4TA0AAAAvAAAAEAcQERGIiP4HAA==";
const INITIALS: Avatar = { choice: "initials", initials: "AL", picture: null };
const PICTURE: Avatar = { choice: "picture", initials: "AL", picture: SAVED_PICTURE };

const ok = (value: unknown) => HttpResponse.json({ ok: true, value });
const refused = (rule: string) =>
  HttpResponse.json(
    {
      ok: false,
      error: {
        code: "rule_violation",
        message: "Failed",
        details: { violations: [{ field: "image", rule }] },
      },
    },
    { status: 422 },
  );

const body = z.record(z.string(), z.unknown());

/**
 * A fake account API over one user's avatar: records each command and answers it as the server
 * would, or refuses uploads with `uploadRefusal`.
 */
function fakeApi(saved: Avatar, uploadRefusal?: string) {
  const sent: { command: string; input: Record<string, unknown> }[] = [];
  let current = saved;
  const command = (name: string, apply: (input: Record<string, unknown>) => Avatar | Response) =>
    http.post(`${API}/${name}`, async ({ request }) => {
      const input = body.parse(await request.json());
      sent.push({ command: name, input });
      const answer = apply(input);
      if (answer instanceof Response) return answer;
      current = answer;
      return ok(current);
    });
  return {
    sent,
    handlers: [
      http.post(`${API}/getAvatar`, () => ok(current)),
      http.post(`${API}/getPersonalDetails`, () => ok({})),
      command("uploadPicture", ({ image }) =>
        uploadRefusal
          ? refused(uploadRefusal)
          : { ...current, choice: "picture", picture: `data:image/webp;base64,${String(image)}` },
      ),
      command("chooseAvatar", ({ choice }) => ({
        ...current,
        choice: choice === "picture" ? "picture" : "initials",
      })),
      command("removePicture", () => ({ ...current, choice: "initials", picture: null })),
    ],
  };
}

let api = fakeApi(INITIALS);

/** The chooser over the saved avatar, read as the Personal details page reads it. */
function Loaded() {
  const avatar = useQuery(avatarQuery(useClient()));
  return avatar.data ? <AvatarChooser saved={avatar.data} /> : null;
}

function Chooser() {
  return (
    <QueryClientProvider
      client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}
    >
      <ClientProvider client={createClient()}>
        <TextProvider render={renderText}>
          <div className="max-w-3xl">
            <Loaded />
          </div>
          <Toaster />
        </TextProvider>
      </ClientProvider>
    </QueryClientProvider>
  );
}

const meta = preview.meta({
  title: "Account/Avatar chooser",
  component: Chooser,
  beforeEach: () => () => toast.dismissAll(),
});

/** Opens the story with `avatar` saved. */
function opening(avatar: Avatar, uploadRefusal?: string) {
  return ({ msw }: { msw: { use: (...handlers: ReturnType<typeof http.post>[]) => void } }) => {
    api = fakeApi(avatar, uploadRefusal);
    msw.use(...api.handlers);
  };
}

/**
 * An image file `width`×`height`: opaque in its centred square, transparent outside it, so a centre
 * crop is opaque to its corners.
 */
async function imageFile(width: number, height: number): Promise<File> {
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const context = canvas.getContext("2d");
  if (!context) throw new Error("No 2D canvas");
  const side = Math.min(width, height);
  context.fillStyle = tokenTextColour("text-primary");
  context.fillRect((width - side) / 2, (height - side) / 2, side, side);
  const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, "image/png"));
  if (!blob) throw new Error("No PNG");
  return new File([blob], "wide.png", { type: "image/png" });
}

/** The size of the image at `url`, and the opacity of its corner pixel (0–255). */
async function pictureAt(url: string) {
  const image = new Image();
  image.src = url;
  await image.decode();
  const canvas = document.createElement("canvas");
  canvas.width = image.naturalWidth;
  canvas.height = image.naturalHeight;
  const context = canvas.getContext("2d");
  if (!context) throw new Error("No 2D canvas");
  context.drawImage(image, 0, 0);
  const [, , , cornerAlpha = 0] = context.getImageData(0, 0, 1, 1).data;
  return { width: image.naturalWidth, height: image.naturalHeight, cornerAlpha };
}

type Canvas = ReturnType<typeof within>;

/** The file input the upload button opens: hidden, so found by type. */
const fileInput = (canvas: Canvas) => {
  const input = canvas
    .getByRole("group", { name: "Your avatar" })
    .querySelector("input[type=file]");
  if (!(input instanceof HTMLInputElement)) throw new Error("No file input");
  return input;
};
const previewAvatar = (canvas: Canvas) => canvas.getByRole("img", { name: "Your avatar" });
/** The picture the preview draws, as a URL; undefined when it draws none. */
const previewPicture = (canvas: Canvas) =>
  /^url\("(.*)"\)$/.exec(getComputedStyle(previewAvatar(canvas)).backgroundImage)?.[1];
const saveButton = (canvas: Canvas) => canvas.getByRole("button", { name: "Save avatar" });
const toastRegion = () => within(document.body).getByRole("region", { name: /Notifications/ });

// A new user sees their initials; the picture can't be chosen until there is one.
export const Initials = meta.story({
  beforeEach: opening(INITIALS),
  play: async ({ canvas }) => {
    await expect(await canvas.findByRole("radio", { name: "Use my initials" })).toBeChecked();
    await expect(canvas.getByRole("radio", { name: "Use a picture" })).toBeDisabled();
    await expect(canvas.getByRole("button", { name: "Upload a picture" })).toBeVisible();
    await expect(canvas.queryByRole("button", { name: "Remove picture" })).toBeNull();
    await expect(saveButton(canvas)).toBeDisabled();
  },
});

// Any image is cropped to its centre and resized to a 256×256 WebP; saving uploads it, which
// selects it.
export const Upload = meta.story({
  beforeEach: opening(INITIALS),
  play: async ({ canvas }) => {
    await canvas.findByRole("group", { name: "Your avatar" });
    await userEvent.upload(fileInput(canvas), await imageFile(600, 300));

    await waitFor(() => expect(previewPicture(canvas)).toMatch(/^data:image\/webp;base64,/));
    await expect(canvas.getByRole("radio", { name: "Use a picture" })).toBeChecked();
    await expect(canvas.getByRole("button", { name: "Replace picture" })).toBeVisible();
    const shown = await pictureAt(previewPicture(canvas) ?? "");
    await expect(shown).toEqual({ width: 256, height: 256, cornerAlpha: 255 });

    await userEvent.click(saveButton(canvas));
    await waitFor(() => expect(within(toastRegion()).getByText("Avatar saved")).toBeVisible());
    await expect(api.sent.map(({ command }) => command)).toEqual(["uploadPicture"]);
    await expect(`data:image/webp;base64,${String(api.sent[0]?.input.image)}`).toBe(
      previewPicture(canvas),
    );
    await expect(saveButton(canvas)).toBeDisabled();
  },
});

// A file the browser can't read as an image says so, and changes nothing.
export const Unreadable = meta.story({
  beforeEach: opening(PICTURE),
  play: async ({ canvas }) => {
    await canvas.findByRole("group", { name: "Your avatar" });
    await userEvent.upload(
      fileInput(canvas),
      new File(["not a picture"], "notes.png", { type: "image/png" }),
    );

    await expect(await canvas.findByRole("alert")).toHaveTextContent(
      "Choose an image file, such as a photo.",
    );
    await expect(previewPicture(canvas)).toBe(SAVED_PICTURE);
    await expect(saveButton(canvas)).toBeDisabled();
  },
});

// A picture the server refuses says why, and the saved picture stays.
export const Refused = meta.story({
  beforeEach: opening(PICTURE, "not_webp"),
  play: async ({ canvas }) => {
    await canvas.findByRole("group", { name: "Your avatar" });
    await userEvent.upload(fileInput(canvas), await imageFile(64, 64));
    await waitFor(() => expect(previewPicture(canvas)).not.toBe(SAVED_PICTURE));

    await userEvent.click(saveButton(canvas));

    await expect(await canvas.findByRole("alert")).toHaveTextContent(
      "Wellkin couldn't use that picture. Try another one.",
    );
    await expect(previewPicture(canvas)).toBe(SAVED_PICTURE);
    await expect(saveButton(canvas)).toBeDisabled();
  },
});

// Removing the picture returns the preview to the initials; saving removes it.
export const Remove = meta.story({
  beforeEach: opening(PICTURE),
  play: async ({ canvas }) => {
    await canvas.findByRole("group", { name: "Your avatar" });
    await expect(previewPicture(canvas)).toBe(SAVED_PICTURE);

    await userEvent.click(canvas.getByRole("button", { name: "Remove picture" }));

    await expect(previewPicture(canvas)).toBeUndefined();
    await expect(canvas.getByRole("radio", { name: "Use my initials" })).toBeChecked();
    await expect(canvas.getByRole("radio", { name: "Use a picture" })).toBeDisabled();
    await expect(canvas.getByRole("button", { name: "Upload a picture" })).toBeVisible();
    await userEvent.click(saveButton(canvas));
    await waitFor(() => expect(within(toastRegion()).getByText("Avatar saved")).toBeVisible());
    await expect(api.sent.map(({ command }) => command)).toEqual(["removePicture"]);
    await expect(saveButton(canvas)).toBeDisabled();
  },
});

// Choosing the initials keeps the picture to choose again; Cancel puts back what is saved, and
// a second change saves as the first did.
export const Choose = meta.story({
  beforeEach: opening(PICTURE),
  play: async ({ canvas }) => {
    const initials = await canvas.findByRole("radio", { name: "Use my initials" });
    const picture = canvas.getByRole("radio", { name: "Use a picture" });
    const cancel = canvas.getByRole("button", { name: "Cancel" });

    await userEvent.click(initials);
    await expect(previewPicture(canvas)).toBeUndefined();
    await expect(cancel).toBeEnabled();
    await userEvent.click(cancel);
    await expect(picture).toBeChecked();
    await expect(previewPicture(canvas)).toBe(SAVED_PICTURE);
    await expect(cancel).toBeDisabled();

    await userEvent.click(initials);
    await userEvent.click(saveButton(canvas));
    await waitFor(() => expect(saveButton(canvas)).toBeDisabled());
    await userEvent.click(picture);
    await userEvent.click(saveButton(canvas));
    await waitFor(() => expect(saveButton(canvas)).toBeDisabled());

    await expect(api.sent).toEqual([
      { command: "chooseAvatar", input: { choice: "initials" } },
      { command: "chooseAvatar", input: { choice: "picture" } },
    ]);
  },
});
