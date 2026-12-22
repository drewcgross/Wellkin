import { sql } from "drizzle-orm";
import { describe, expect, test } from "vitest";
import { createAccountTestKit } from "./testing/account-test-kit.ts";
import { PICTURE_MAX_BYTES } from "../account-terms.ts";
import {
  dataUrlOf,
  OTHER_WEBP_PIXEL,
  PNG_PIXEL,
  WEBP_PIXEL,
  WEBP_WRONG_SIZE,
  webpOfSize,
} from "./testing/pictures.ts";

const kit = await createAccountTestKit();
const { ctx } = kit;

const avatarOf = (userId: string) =>
  ctx.dispatcher.invoke("system.account.getAvatar", {}, ctx.as.user(userId));

const upload = (userId: string, image: string) =>
  ctx.dispatcher.invoke("system.account.uploadPicture", { image }, ctx.as.user(userId));

const choose = (userId: string, choice: string) =>
  ctx.dispatcher.invoke("system.account.chooseAvatar", { choice }, ctx.as.user(userId));

const remove = (userId: string) =>
  ctx.dispatcher.invoke("system.account.removePicture", {}, ctx.as.user(userId));

describe("system.account.uploadPicture", () => {
  test("uploading a picture selects it, and the avatar returns it as a data URL", async () => {
    const user = await kit.createUserWithAccount({ firstName: "Ada", lastName: "Lovelace" });

    const uploaded = await upload(user.id, WEBP_PIXEL);

    const avatar = { choice: "picture", initials: "AL", picture: dataUrlOf(WEBP_PIXEL) };
    expect(uploaded).toEqual({ ok: true, value: avatar });
    expect(await avatarOf(user.id)).toEqual({ ok: true, value: avatar });
  });

  test("a second upload replaces the first", async () => {
    const user = await kit.createUserWithAccount({ firstName: "Ada", lastName: "Lovelace" });
    await upload(user.id, WEBP_PIXEL);

    await upload(user.id, OTHER_WEBP_PIXEL);

    expect(await avatarOf(user.id)).toEqual({
      ok: true,
      value: { choice: "picture", initials: "AL", picture: dataUrlOf(OTHER_WEBP_PIXEL) },
    });
  });

  test("the largest picture fits the request body limit over HTTP", async () => {
    const user = await kit.createUserWithAccount();

    const response = await ctx.app.request("/api/capabilities/system/account/uploadPicture", {
      method: "POST",
      headers: { "content-type": "application/json", "x-wellkin-dev-user": user.id },
      body: JSON.stringify({ image: webpOfSize(PICTURE_MAX_BYTES) }),
    });

    expect(response.status).toBe(200);
  });

  test("a WebP of exactly the largest size is stored", async () => {
    const user = await kit.createUserWithAccount();
    const largest = webpOfSize(PICTURE_MAX_BYTES);

    const uploaded = await upload(user.id, largest);

    expect(uploaded).toMatchObject({ ok: true, value: { picture: dataUrlOf(largest) } });
  });

  test.each([
    ["a PNG", PNG_PIXEL, "not_webp"],
    ["a WebP whose signature doesn't match its length", WEBP_WRONG_SIZE, "not_webp"],
    ["a WebP one byte over 200 KB", webpOfSize(PICTURE_MAX_BYTES + 1), "too_large"],
  ])("%s is refused, and the previous picture stays", async (_, image, rule) => {
    const user = await kit.createUserWithAccount({ firstName: "Ada" });
    await upload(user.id, WEBP_PIXEL);

    const refused = await upload(user.id, image);

    expect(refused).toMatchObject({
      ok: false,
      error: { code: "rule_violation", details: { violations: [{ field: "image", rule }] } },
    });
    expect(await avatarOf(user.id)).toEqual({
      ok: true,
      value: { choice: "picture", initials: "A", picture: dataUrlOf(WEBP_PIXEL) },
    });
  });

  test("text that isn't base64 is invalid input", async () => {
    const user = await kit.createUserWithAccount();

    expect(await upload(user.id, "not a picture!")).toMatchObject({
      ok: false,
      error: { code: "invalid_input" },
    });
  });
});

describe("system.account.removePicture", () => {
  test("removing the picture returns the avatar to initials", async () => {
    const user = await kit.createUserWithAccount({ firstName: "Ada", lastName: "Lovelace" });
    await upload(user.id, WEBP_PIXEL);

    const removed = await remove(user.id);

    const avatar = { choice: "initials", initials: "AL", picture: null };
    expect(removed).toEqual({ ok: true, value: avatar });
    expect(await avatarOf(user.id)).toEqual({ ok: true, value: avatar });
  });

  test("with no picture, removing changes nothing", async () => {
    const user = await kit.createUserWithAccount({ firstName: "Ada" });

    expect(await remove(user.id)).toEqual({
      ok: true,
      value: { choice: "initials", initials: "A", picture: null },
    });
  });

  test("pictures are soft-deleted, and every change is in their history", async () => {
    const user = await kit.createUserWithAccount();
    await upload(user.id, WEBP_PIXEL);
    await upload(user.id, OTHER_WEBP_PIXEL);
    await remove(user.id);

    const rows = await ctx.db.execute(sql`
      SELECT encode(image, 'base64') AS image, version, deleted_at IS NOT NULL AS deleted
      FROM sys_account.picture WHERE user_id = ${user.id} ORDER BY created_at, version
    `);
    expect(rows.rows).toEqual([
      { image: WEBP_PIXEL, version: 2, deleted: true },
      { image: OTHER_WEBP_PIXEL, version: 2, deleted: true },
    ]);
    const history = await ctx.db.execute(sql`
      SELECT h.op, h.principal_kind, h.snapshot ->> 'deleted_at' IS NOT NULL AS deleted
      FROM sys_account.picture_history h JOIN sys_account.picture p ON p.id = h.entity_id
      WHERE p.user_id = ${user.id} ORDER BY h.history_id
    `);
    expect(history.rows).toEqual([
      { op: "insert", principal_kind: "user", deleted: false },
      { op: "update", principal_kind: "user", deleted: true },
      { op: "insert", principal_kind: "user", deleted: false },
      { op: "update", principal_kind: "user", deleted: true },
    ]);
  });
});

describe("system.account.chooseAvatar", () => {
  test("a user with a picture switches between it and their initials", async () => {
    const user = await kit.createUserWithAccount({ firstName: "Ada", lastName: "Lovelace" });
    await upload(user.id, WEBP_PIXEL);

    const initials = await choose(user.id, "initials");
    const picture = await choose(user.id, "picture");

    const avatar = { initials: "AL", picture: dataUrlOf(WEBP_PIXEL) };
    expect(initials).toEqual({ ok: true, value: { choice: "initials", ...avatar } });
    expect(picture).toEqual({ ok: true, value: { choice: "picture", ...avatar } });
    expect(await avatarOf(user.id)).toEqual({ ok: true, value: { choice: "picture", ...avatar } });
  });

  test("the picture can't be chosen without one", async () => {
    const user = await kit.createUserWithAccount({ firstName: "Ada" });

    const result = await choose(user.id, "picture");

    expect(result).toMatchObject({
      ok: false,
      error: {
        code: "rule_violation",
        details: { violations: [{ field: "choice", rule: "no_picture" }] },
      },
    });
    expect(await avatarOf(user.id)).toMatchObject({ ok: true, value: { choice: "initials" } });
  });
});

describe("who may change the avatar", () => {
  const commands = [
    ["system.account.uploadPicture", { image: WEBP_PIXEL }],
    ["system.account.chooseAvatar", { choice: "initials" }],
    ["system.account.removePicture", {}],
  ] as const;

  test.each(commands)("%s: a user may change only their own", async (id, input) => {
    const ada = await kit.createUserWithAccount();
    const grace = await kit.createUserWithAccount();

    const result = await ctx.dispatcher.invoke(id, input, {
      principal: { kind: "user", id: grace.id },
      subject: { kind: "user", userId: ada.id },
    });

    expect(result).toMatchObject({ ok: false, error: { code: "forbidden" } });
  });

  test.each(commands)("%s: an agent is denied, even on the user's own", async (id, input) => {
    const user = await kit.createUserWithAccount();

    const result = await ctx.dispatcher.invoke(id, input, ctx.as.agent(user.id));

    expect(result).toMatchObject({ ok: false, error: { code: "forbidden" } });
  });

  test.each(commands)("%s: a user with no account is not found", async (id, input) => {
    const user = await ctx.createUser();

    const result = await ctx.dispatcher.invoke(id, input, ctx.as.user(user.id));

    expect(result).toMatchObject({ ok: false, error: { code: "not_found" } });
  });
});
