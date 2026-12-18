// A worker runs its journeys one after another on its own seeded stack (fixtures.ts), so a journey
// that changes app-wide content or a persona's account leaves that change to the worker's next.
// These hooks put it back after each test, pass or fail, through the API: a failed step can
// leave the page anywhere, so restoring through it would fail too. Each compares first, so a
// journey that already put things back costs a few reads.
import { randomUUIDv7 } from "node:crypto";
import { type Capabilities, createClient } from "@wellkin/client";
import { PersonaKey, personaUserId } from "@wellkin/dev-seed";
import { test } from "./fixtures.ts";

/**
 * Invokes capability `id` as `persona` on the worker's API at `api`; a failure throws, failing the
 * test it restores after.
 */
async function call<Id extends keyof Capabilities>(
  api: string,
  persona: PersonaKey,
  id: Id,
  input: Capabilities[Id]["input"],
): Promise<Capabilities[Id]["output"]> {
  const client = createClient({
    // The client posts to a path; the worker's API is on its own port.
    fetch: (path, init) => fetch(typeof path === "string" ? new URL(path, api) : path, init),
    devUserStorage: { getItem: () => personaUserId(persona) },
  });
  const result = await client.invoke(id, input);
  if (!result.ok) throw new Error(`${id} failed: ${result.error.message}`);
  return result.value;
}

const admin = PersonaKey.Admin;

interface ContentState {
  drafts: Set<string>;
  /** Every owner's live wording that replaces its default, by key. */
  live: Map<string, string>;
}

async function draftsOf(api: string, owner: string): Promise<string[]> {
  const ids: string[] = [];
  let cursor: string | undefined;
  do {
    const page = await call(
      api,
      admin,
      "system.content.listVersions",
      cursor === undefined ? { owner, limit: 100 } : { owner, cursor, limit: 100 },
    );
    ids.push(...page.items.filter(({ state }) => state === "draft").map(({ id }) => id));
    cursor = page.nextCursor ?? undefined;
  } while (cursor);
  return ids;
}

async function contentState(api: string): Promise<ContentState> {
  const [{ items: owners }, { items: live }] = await Promise.all([
    call(api, admin, "system.content.listOwners", {}),
    call(api, admin, "system.content.liveCustomizations", {}),
  ]);
  const withDrafts = owners.filter(({ drafts }) => drafts > 0);
  const drafts = await Promise.all(withDrafts.map(({ owner }) => draftsOf(api, owner)));
  return {
    drafts: new Set(drafts.flat()),
    live: new Map(live.map(({ key, wording }) => [key, wording])),
  };
}

/** The owner of a content key: `core`, `modules.<id>` or `system.<id>`. */
const ownerOf = (key: string) => (key.startsWith("core.") ? "core" : key.split(".", 2).join("."));

async function restoreContent(api: string, before: ContentState) {
  const now = await contentState(api);
  for (const id of now.drafts) {
    if (!before.drafts.has(id)) await call(api, admin, "system.content.discardDraft", { id });
  }
  const moved = new Map<string, string[]>();
  for (const key of new Set([...before.live.keys(), ...now.live.keys()])) {
    if (before.live.get(key) === now.live.get(key)) continue;
    moved.set(ownerOf(key), [...(moved.get(ownerOf(key)) ?? []), key]);
  }
  // A new draft starts from the live wording, so it puts back only the keys that moved.
  for (const [owner, keys] of moved) {
    const version = randomUUIDv7();
    await call(api, admin, "system.content.createDraft", {
      id: version,
      owner,
      description: "Restored after an E2E journey",
    });
    for (const key of keys) {
      const wording = before.live.get(key);
      await (wording === undefined
        ? call(api, admin, "system.content.resetEntry", { version, key })
        : call(api, admin, "system.content.saveEntry", { version, key, wording }));
    }
    await call(api, admin, "system.content.publishDraft", { id: version });
  }
}

/** Puts every owner's live wording and drafts back after each test in the file. */
export function restoreContentAfterEach(): void {
  let before: ContentState;
  test.beforeEach(async ({ stack }) => {
    before = await contentState(stack.apiUrl);
  });
  test.afterEach(async ({ stack }) => {
    await restoreContent(stack.apiUrl, before);
  });
}

interface AccountState {
  preferences: Capabilities["core.prefs.get"]["output"];
  details: Capabilities["system.account.getPersonalDetails"]["output"];
  avatar: Capabilities["system.account.getAvatar"]["output"];
}

async function accountState(api: string, persona: PersonaKey): Promise<AccountState> {
  const [preferences, details, avatar] = await Promise.all([
    call(api, persona, "core.prefs.get", {}),
    call(api, persona, "system.account.getPersonalDetails", {}),
    call(api, persona, "system.account.getAvatar", {}),
  ]);
  return { preferences, details, avatar };
}

/** Whether `now` differs from `fields` in any of them. */
const differ = (fields: object, now: object) =>
  Object.entries(fields).some(([field, value]) => Reflect.get(now, field) !== value);

async function restoreAccount(api: string, persona: PersonaKey, before: AccountState) {
  const now = await accountState(api, persona);
  const { unitSystem, timeZone, dateFormat, timeFormat, firstDayOfWeek } = before.preferences;
  const preferences = { unitSystem, timeZone, dateFormat, timeFormat, firstDayOfWeek };
  if (differ(preferences, now.preferences)) {
    await call(api, persona, "core.prefs.update", {
      ...preferences,
      expectedVersion: now.preferences.version,
    });
  }
  const { firstName, lastName, preferredName, pronouns, dateOfBirth } = before.details;
  const details = { firstName, lastName, preferredName, pronouns, dateOfBirth };
  if (differ(details, now.details)) {
    await call(api, persona, "system.account.updatePersonalDetails", {
      ...details,
      expectedVersion: now.details.version,
    });
  }
  // A picture can't be put back without its file, so only one added since is undone.
  if (before.avatar.picture === null && now.avatar.picture !== null) {
    await call(api, persona, "system.account.removePicture", {});
  } else if (before.avatar.choice !== now.avatar.choice) {
    await call(api, persona, "system.account.chooseAvatar", { choice: before.avatar.choice });
  }
}

/** Puts `persona`'s preferences, personal details and avatar back after each test in the file. */
export function restoreAccountAfterEach(persona: PersonaKey): void {
  let before: AccountState;
  test.beforeEach(async ({ stack }) => {
    before = await accountState(stack.apiUrl, persona);
  });
  test.afterEach(async ({ stack }) => {
    await restoreAccount(stack.apiUrl, persona, before);
  });
}
