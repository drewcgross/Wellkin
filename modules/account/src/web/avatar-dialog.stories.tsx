import { QueryClient, QueryClientProvider, useQuery } from "@tanstack/react-query";
import { useState } from "react";
import { ClientProvider, createClient, useClient } from "@wellkin/client";
import { coreCatalogue, createTextRenderer } from "@wellkin/core";
import { Button, TextProvider, Toaster, toast } from "@wellkin/core/web";
import { HttpResponse, http } from "msw";
import { expect, screen, userEvent, waitFor, within } from "storybook/test";
import { z } from "zod";
import preview from "../../../../.storybook/preview.tsx";
import { tokenTextColour } from "../../../../.storybook/token-colour.ts";
import { accountMessages } from "../../messages.ts";
import { type Avatar, avatarQuery } from "./account-queries.ts";
import { AvatarImage } from "./avatar.tsx";
import { AvatarDialog } from "./avatar-dialog.tsx";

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

/** The saved avatar beside a button that opens the dialog, as the Personal details tab has them. */
function Opener() {
  const avatar = useQuery(avatarQuery(useClient()));
  const [open, setOpen] = useState(false);
  return (
    <div className="flex items-center gap-4">
      {avatar.data && <AvatarImage avatar={avatar.data} large />}
      <Button variant="secondary" onClick={() => setOpen(true)}>
        Change avatar
      </Button>
      {open && <AvatarDialog onClose={() => setOpen(false)} />}
    </div>
  );
}

function Story() {
  return (
    <QueryClientProvider
      client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}
    >
      <ClientProvider client={createClient()}>
        <TextProvider render={renderText}>
          <Opener />
          <Toaster />
        </TextProvider>
      </ClientProvider>
    </QueryClientProvider>
  );
}

const meta = preview.meta({
  title: "Account/Avatar dialog",
  component: Story,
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

/** Opens the dialog, which sits in the top layer, outside the story canvas. */
async function openDialog(canvas: Canvas) {
  await canvas.findByRole("img", { name: "Your avatar" });
  await userEvent.click(canvas.getByRole("button", { name: "Change avatar" }));
  const dialog = await screen.findByRole("dialog", { name: "Change avatar" });
  await within(dialog).findByRole("group", { name: "Avatar" });
  return within(dialog);
}

/** The file input the upload button opens: hidden, so found by type. */
const fileInput = (dialog: Canvas) => {
  const input = dialog.getByRole("group", { name: "Avatar" }).querySelector("input[type=file]");
  if (!(input instanceof HTMLInputElement)) throw new Error("No file input");
  return input;
};
/** The picture an avatar draws, as a URL; undefined when it draws none. */
const pictureOf = (avatar: HTMLElement) =>
  /^url\("(.*)"\)$/.exec(getComputedStyle(avatar).backgroundImage)?.[1];
const previewPicture = (dialog: Canvas) =>
  pictureOf(dialog.getByRole("img", { name: "Your avatar" }));
/** The saved avatar beside the opener: first in the story, before the open dialog's preview. */
const savedPicture = (canvas: Canvas) =>
  pictureOf(canvas.getAllByRole("img", { name: "Your avatar" })[0] ?? document.body);
const toastRegion = () => within(document.body).getByRole("region", { name: /Notifications/ });
const savedToast = () =>
  waitFor(() => expect(within(toastRegion()).getByText("Avatar saved")).toBeVisible());
const closed = () => waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
const commands = () => api.sent.map(({ command }) => command);

// A new user sees their initials chosen; the picture can't be chosen until there is one, and with
// nothing changed there is nothing to save.
export const Initials = meta.story({
  beforeEach: opening(INITIALS),
  play: async ({ canvas }) => {
    const dialog = await openDialog(canvas);
    await expect(dialog.getByRole("radio", { name: "Use my initials" })).toBeChecked();
    await expect(dialog.getByRole("radio", { name: "Use a picture" })).toBeDisabled();
    await expect(dialog.getByRole("radio", { name: "Use a picture" })).toHaveAccessibleDescription(
      "Choose an image from your device.",
    );
    await expect(dialog.getByRole("button", { name: "Upload a picture" })).toBeVisible();
    await expect(dialog.queryByRole("button", { name: "Remove picture" })).toBeNull();
    await expect(dialog.getByRole("button", { name: "Save avatar" })).toBeDisabled();
    await expect(dialog.getByRole("button", { name: "Cancel" })).toBeEnabled();
  },
});

// A picked image is cropped to its centre, resized to a 256×256 WebP and previewed, sending
// nothing; Save uploads it, one command that also chooses it, and closes the dialog.
export const Upload = meta.story({
  beforeEach: opening(INITIALS),
  play: async ({ canvas }) => {
    const dialog = await openDialog(canvas);
    await userEvent.upload(fileInput(dialog), await imageFile(600, 300));

    await waitFor(() => expect(previewPicture(dialog)).toMatch(/^data:image\/webp;base64,/));
    await expect(dialog.getByRole("radio", { name: "Use a picture" })).toBeChecked();
    await expect(dialog.getByRole("button", { name: "Replace picture" })).toBeVisible();
    await expect(commands()).toEqual([]);
    const shown = await pictureAt(previewPicture(dialog) ?? "");
    await expect(shown).toEqual({ width: 256, height: 256, cornerAlpha: 255 });
    const picked = previewPicture(dialog);

    await userEvent.click(dialog.getByRole("button", { name: "Save avatar" }));
    await savedToast();
    await closed();
    await expect(commands()).toEqual(["uploadPicture"]);
    await expect(`data:image/webp;base64,${String(api.sent[0]?.input.image)}`).toBe(picked);
    await waitFor(() => expect(savedPicture(canvas)).toBe(picked));
  },
});

// A file the browser can't read as an image says so, and changes nothing.
export const Unreadable = meta.story({
  beforeEach: opening(PICTURE),
  play: async ({ canvas }) => {
    const dialog = await openDialog(canvas);
    await userEvent.upload(
      fileInput(dialog),
      new File(["not a picture"], "notes.png", { type: "image/png" }),
    );

    await expect(await dialog.findByRole("alert")).toHaveTextContent("Choose an image file.");
    await expect(previewPicture(dialog)).toBe(SAVED_PICTURE);
    await expect(dialog.getByRole("button", { name: "Save avatar" })).toBeDisabled();
    await expect(commands()).toEqual([]);
  },
});

// A picture the server refuses says why in the dialog, which stays open on the saved picture.
export const Refused = meta.story({
  beforeEach: opening(PICTURE, "not_webp"),
  play: async ({ canvas }) => {
    const dialog = await openDialog(canvas);
    await userEvent.upload(fileInput(dialog), await imageFile(64, 64));
    await waitFor(() => expect(previewPicture(dialog)).not.toBe(SAVED_PICTURE));
    await userEvent.click(dialog.getByRole("button", { name: "Save avatar" }));

    await expect(await dialog.findByRole("alert")).toHaveTextContent(
      "Wellkin couldn't use that picture. Try another one.",
    );
    await expect(commands()).toEqual(["uploadPicture"]);
    await expect(previewPicture(dialog)).toBe(SAVED_PICTURE);
    await expect(savedPicture(canvas)).toBe(SAVED_PICTURE);
    await expect(dialog.getByRole("radio", { name: "Use a picture" })).toBeChecked();
  },
});

// Removing the picture shows the initials; Save removes it, one command.
export const Remove = meta.story({
  beforeEach: opening(PICTURE),
  play: async ({ canvas }) => {
    const dialog = await openDialog(canvas);
    await expect(previewPicture(dialog)).toBe(SAVED_PICTURE);

    await userEvent.click(dialog.getByRole("button", { name: "Remove picture" }));
    await expect(previewPicture(dialog)).toBeUndefined();
    await expect(dialog.getByRole("radio", { name: "Use my initials" })).toBeChecked();
    await expect(dialog.getByRole("radio", { name: "Use a picture" })).toBeDisabled();
    await expect(dialog.getByRole("button", { name: "Upload a picture" })).toBeVisible();
    await expect(commands()).toEqual([]);

    await userEvent.click(dialog.getByRole("button", { name: "Save avatar" }));
    await savedToast();
    await closed();
    await expect(commands()).toEqual(["removePicture"]);
    await waitFor(() => expect(savedPicture(canvas)).toBeUndefined());
  },
});

// Choosing the initials keeps the picture to choose again; each save sends one choice.
export const Choose = meta.story({
  beforeEach: opening(PICTURE),
  play: async ({ canvas }) => {
    let dialog = await openDialog(canvas);
    await userEvent.click(dialog.getByRole("radio", { name: "Use my initials" }));
    await expect(previewPicture(dialog)).toBeUndefined();
    await userEvent.click(dialog.getByRole("button", { name: "Save avatar" }));
    await savedToast();
    await closed();
    await waitFor(() => expect(savedPicture(canvas)).toBeUndefined());
    toast.dismissAll();

    dialog = await openDialog(canvas);
    await expect(dialog.getByRole("radio", { name: "Use my initials" })).toBeChecked();
    await userEvent.click(dialog.getByRole("radio", { name: "Use a picture" }));
    await userEvent.click(dialog.getByRole("button", { name: "Save avatar" }));
    await savedToast();
    await closed();
    await waitFor(() => expect(savedPicture(canvas)).toBe(SAVED_PICTURE));

    await expect(api.sent).toEqual([
      { command: "chooseAvatar", input: { choice: "initials" } },
      { command: "chooseAvatar", input: { choice: "picture" } },
    ]);
  },
});

// Esc with nothing changed closes at once; with a change it asks, and Keep editing returns to the
// change as it was.
export const AskedBeforeLosingAChange = meta.story({
  beforeEach: opening(PICTURE),
  play: async ({ canvas }) => {
    let dialog = await openDialog(canvas);
    await userEvent.keyboard("{Escape}");
    await closed();

    dialog = await openDialog(canvas);
    await userEvent.click(dialog.getByRole("radio", { name: "Use my initials" }));
    await userEvent.keyboard("{Escape}");
    await expect(dialog.getByRole("heading", { name: "Discard unsaved changes?" })).toBeVisible();
    await userEvent.click(dialog.getByRole("button", { name: "Keep editing" }));
    await expect(dialog.getByRole("radio", { name: "Use my initials" })).toBeChecked();
    await expect(dialog.getByRole("radio", { name: "Use my initials" })).toHaveFocus();
    await expect(commands()).toEqual([]);
  },
});

const discard = (dialog: Canvas) =>
  userEvent.click(dialog.getByRole("button", { name: "Discard changes" }));

// Cancel drops what was chosen at once. Close and Esc ask first, inside the dialog, and Discard
// changes drops it. Either way nothing is sent, and the dialog opens again on the saved avatar.
export const Discarded = meta.story({
  beforeEach: opening(PICTURE),
  play: async ({ canvas }) => {
    for (const close of [
      (dialog: Canvas) => userEvent.click(dialog.getByRole("button", { name: "Cancel" })),
      async (dialog: Canvas) => {
        await userEvent.click(dialog.getByRole("button", { name: "Close" }));
        await discard(dialog);
      },
      async (dialog: Canvas) => {
        await userEvent.keyboard("{Escape}");
        await discard(dialog);
      },
    ]) {
      const dialog = await openDialog(canvas);
      await expect(dialog.getByRole("radio", { name: "Use a picture" })).toBeChecked();
      await userEvent.click(dialog.getByRole("button", { name: "Remove picture" }));
      await close(dialog);
      await closed();
    }
    await expect(commands()).toEqual([]);
    await expect(savedPicture(canvas)).toBe(SAVED_PICTURE);
  },
});
