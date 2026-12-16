import { describe, expect, test } from "vitest";
import { type AvatarDraft, changesFrom, draftOf } from "./avatar-draft.ts";

const SAVED_PICTURE = "data:image/webp;base64,c2F2ZWQ=";
const NEW_PICTURE = { url: "data:image/webp;base64,bmV3", upload: "bmV3" };

const initialsOnly = { choice: "initials", initials: "AL", picture: null } as const;
const withPicture = { choice: "picture", initials: "AL", picture: SAVED_PICTURE } as const;

describe("changesFrom", () => {
  test("an untouched draft changes nothing", () => {
    expect(changesFrom(initialsOnly, draftOf(initialsOnly))).toEqual([]);
    expect(changesFrom(withPicture, draftOf(withPicture))).toEqual([]);
  });

  test("a new picture is uploaded, which selects it", () => {
    const draft: AvatarDraft = { choice: "picture", picture: NEW_PICTURE };

    expect(changesFrom(initialsOnly, draft)).toEqual([
      { id: "system.account.uploadPicture", input: { image: "bmV3" } },
    ]);
  });

  test("a new picture kept beside the initials is uploaded, then the initials chosen again", () => {
    const draft: AvatarDraft = { choice: "initials", picture: NEW_PICTURE };

    expect(changesFrom(withPicture, draft)).toEqual([
      { id: "system.account.uploadPicture", input: { image: "bmV3" } },
      { id: "system.account.chooseAvatar", input: { choice: "initials" } },
    ]);
  });

  test("a removed picture is removed, which returns to the initials", () => {
    const draft: AvatarDraft = { choice: "initials", picture: null };

    expect(changesFrom(withPicture, draft)).toEqual([
      { id: "system.account.removePicture", input: {} },
    ]);
  });

  test("switching between a saved picture and the initials only chooses", () => {
    expect(
      changesFrom(withPicture, { choice: "initials", picture: { url: SAVED_PICTURE } }),
    ).toEqual([{ id: "system.account.chooseAvatar", input: { choice: "initials" } }]);
    const pictureKept = { ...withPicture, choice: "initials" } as const;
    expect(
      changesFrom(pictureKept, { choice: "picture", picture: { url: SAVED_PICTURE } }),
    ).toEqual([{ id: "system.account.chooseAvatar", input: { choice: "picture" } }]);
  });
});
