import { describe, expect, test } from "vitest";
import { changeFrom, choose, draftOf, pick, remove } from "./avatar-draft.ts";

const SAVED_URL = "data:image/webp;base64,c2F2ZWQ=";
const INITIALS = { choice: "initials", initials: "AL", picture: null } as const;
const PICTURE = { choice: "picture", initials: "AL", picture: SAVED_URL } as const;

describe("the one command an avatar save sends", () => {
  test("nothing changed sends nothing", () => {
    expect(changeFrom(PICTURE, draftOf(PICTURE))).toBeNull();
    expect(changeFrom(INITIALS, draftOf(INITIALS))).toBeNull();
  });

  test("a picked picture is uploaded, which also chooses it", () => {
    expect(changeFrom(INITIALS, pick("bmV3"))).toEqual({
      id: "system.account.uploadPicture",
      input: { image: "bmV3" },
    });
  });

  test("a picked picture shows before it is saved", () => {
    expect(pick("bmV3")).toMatchObject({
      choice: "picture",
      picture: { url: "data:image/webp;base64,bmV3" },
    });
  });

  test("choosing the other option chooses it", () => {
    expect(changeFrom(PICTURE, choose(PICTURE, draftOf(PICTURE), "initials"))).toEqual({
      id: "system.account.chooseAvatar",
      input: { choice: "initials" },
    });
  });

  test("choosing the initials over a picked picture drops it, back to the saved picture", () => {
    const draft = choose(PICTURE, pick("bmV3"), "initials");
    expect(draft).toEqual({ choice: "initials", picture: { url: SAVED_URL } });
    expect(changeFrom(PICTURE, draft)).toEqual({
      id: "system.account.chooseAvatar",
      input: { choice: "initials" },
    });
    expect(changeFrom(INITIALS, choose(INITIALS, pick("bmV3"), "initials"))).toBeNull();
  });

  test("removing the saved picture removes it, which returns to the initials", () => {
    expect(changeFrom(PICTURE, remove())).toEqual({
      id: "system.account.removePicture",
      input: {},
    });
  });

  test("removing a picked picture with none saved sends nothing", () => {
    expect(changeFrom(INITIALS, remove())).toBeNull();
  });
});
