import type { Capabilities } from "@wellkin/client";
import { AvatarChoice } from "../account-terms.ts";

export type Avatar = Capabilities["system.account.getAvatar"]["output"];

/** A picture in the chooser: the saved one, or one the user picked and hasn't saved yet. */
export interface DraftPicture {
  /** What the preview shows: a data URL. */
  url: string;
  /** The WebP file to upload, base64-encoded; absent for the saved picture. */
  upload?: string;
}

/** The avatar as the user is choosing it, before they save. */
export interface AvatarDraft {
  choice: AvatarChoice;
  picture: DraftPicture | null;
}

export function draftOf(avatar: Avatar): AvatarDraft {
  return { choice: avatar.choice, picture: avatar.picture ? { url: avatar.picture } : null };
}

type Change =
  | { id: "system.account.uploadPicture"; input: { image: string } }
  | { id: "system.account.chooseAvatar"; input: { choice: AvatarChoice } }
  | { id: "system.account.removePicture"; input: Record<string, never> };

/**
 * The commands that turn `saved` into `draft`, in order; none when nothing changed. Uploading
 * selects the new picture and removing returns to the initials, so either only needs a choice
 * after it when the draft says otherwise.
 */
export function changesFrom(saved: Avatar, draft: AvatarDraft): Change[] {
  const choose: Change = { id: "system.account.chooseAvatar", input: { choice: draft.choice } };
  if (draft.picture?.upload !== undefined) {
    const upload: Change = {
      id: "system.account.uploadPicture",
      input: { image: draft.picture.upload },
    };
    return draft.choice === AvatarChoice.Picture ? [upload] : [upload, choose];
  }
  if (saved.picture !== null && draft.picture === null) {
    return [{ id: "system.account.removePicture", input: {} }];
  }
  return draft.choice === saved.choice ? [] : [choose];
}
