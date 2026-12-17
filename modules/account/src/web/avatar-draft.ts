import { AvatarChoice } from "../account-terms.ts";
import type { Avatar } from "./account-queries.ts";

/** A picture in the avatar dialog: the saved one, or one the user picked and hasn't saved yet. */
export interface DraftPicture {
  /** What the preview shows: a data URL. */
  url: string;
  /** The WebP file to upload, base64-encoded; absent for the saved picture. */
  upload?: string;
}

/**
 * The avatar as the user is choosing it, before they save. A picked picture is always the chosen
 * one, so a save never needs more than one command.
 */
export interface AvatarDraft {
  choice: AvatarChoice;
  picture: DraftPicture | null;
}

/** One avatar command; each returns the avatar as it now is. */
export type AvatarChange =
  | { id: "system.account.uploadPicture"; input: { image: string } }
  | { id: "system.account.chooseAvatar"; input: { choice: AvatarChoice } }
  | { id: "system.account.removePicture"; input: Record<string, never> };

const savedPicture = (avatar: Avatar): DraftPicture | null =>
  avatar.picture === null ? null : { url: avatar.picture };

export function draftOf(avatar: Avatar): AvatarDraft {
  return { choice: avatar.choice, picture: savedPicture(avatar) };
}

/** `image` (base64 WebP) picked, and chosen. */
export function pick(image: string): AvatarDraft {
  return {
    choice: AvatarChoice.Picture,
    picture: { url: `data:image/webp;base64,${image}`, upload: image },
  };
}

/**
 * `choice` chosen. Choosing the initials drops a picked picture, back to the saved one: keeping it
 * unchosen would take an upload and a choice, two commands.
 */
export function choose(saved: Avatar, draft: AvatarDraft, choice: AvatarChoice): AvatarDraft {
  if (choice === AvatarChoice.Initials && draft.picture?.upload !== undefined) {
    return { choice, picture: savedPicture(saved) };
  }
  return { ...draft, choice };
}

/** No picture, so the initials. */
export function remove(): AvatarDraft {
  return { choice: AvatarChoice.Initials, picture: null };
}

/**
 * The one command that turns `saved` into `draft`; null when nothing changed. Uploading chooses the
 * new picture and removing returns to the initials, so neither needs a choice after it.
 */
export function changeFrom(saved: Avatar, draft: AvatarDraft): AvatarChange | null {
  if (draft.picture?.upload !== undefined) {
    return { id: "system.account.uploadPicture", input: { image: draft.picture.upload } };
  }
  if (saved.picture !== null && draft.picture === null) {
    return { id: "system.account.removePicture", input: {} };
  }
  return draft.choice === saved.choice
    ? null
    : { id: "system.account.chooseAvatar", input: { choice: draft.choice } };
}
