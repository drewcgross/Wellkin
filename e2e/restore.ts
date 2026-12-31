// A worker runs its journeys one after another on its own seeded stack (fixtures.ts), so a journey
// that changes app-wide content or a persona's account leaves that change to the worker's next.
// These hooks put it back after each test, pass or fail, through the API: a failed step can
// leave the page anywhere, so restoring through it would fail too. Each compares first, so a
// journey that already put things back costs a few reads.
import { randomUUIDv7 } from "node:crypto";
import type { Capabilities } from "@wellkin/client";
import { PersonaKey } from "@wellkin/dev-seed";
import { test } from "./fixtures.ts";
import { type Invoke, invokerAs } from "./invoke.ts";

interface ContentState {
  drafts: Set<string>;
  /** Every owner's live wording that replaces its default, by key. */
  live: Map<string, string>;
}

async function draftsOf(invoke: Invoke, owner: string): Promise<string[]> {
  const ids: string[] = [];
  let cursor: string | undefined;
  do {
    const page = await invoke(
      "system.content.listVersions",
      cursor === undefined ? { owner, limit: 100 } : { owner, cursor, limit: 100 },
    );
    ids.push(...page.items.filter(({ state }) => state === "draft").map(({ id }) => id));
    cursor = page.nextCursor ?? undefined;
  } while (cursor);
  return ids;
}

async function contentState(invoke: Invoke): Promise<ContentState> {
  const [{ items: owners }, { items: live }] = await Promise.all([
    invoke("system.content.listOwners", {}),
    invoke("system.content.liveCustomizations", {}),
  ]);
  const withDrafts = owners.filter(({ drafts }) => drafts > 0);
  const drafts = await Promise.all(withDrafts.map(({ owner }) => draftsOf(invoke, owner)));
  return {
    drafts: new Set(drafts.flat()),
    live: new Map(live.map(({ key, wording }) => [key, wording])),
  };
}

/** The owner of a content key: `core`, `modules.<id>` or `system.<id>`. */
const ownerOf = (key: string) => (key.startsWith("core.") ? "core" : key.split(".", 2).join("."));

async function restoreContent(invoke: Invoke, before: ContentState) {
  const now = await contentState(invoke);
  for (const id of now.drafts) {
    if (!before.drafts.has(id)) await invoke("system.content.discardDraft", { id });
  }
  const moved = new Map<string, string[]>();
  for (const key of new Set([...before.live.keys(), ...now.live.keys()])) {
    if (before.live.get(key) === now.live.get(key)) continue;
    moved.set(ownerOf(key), [...(moved.get(ownerOf(key)) ?? []), key]);
  }
  // A new draft starts from the live wording, so it puts back only the keys that moved.
  for (const [owner, keys] of moved) {
    const version = randomUUIDv7();
    await invoke("system.content.createDraft", {
      id: version,
      owner,
      description: "Restored after an E2E journey",
    });
    for (const key of keys) {
      const wording = before.live.get(key);
      await (wording === undefined
        ? invoke("system.content.resetEntry", { version, key })
        : invoke("system.content.saveEntry", { version, key, wording }));
    }
    await invoke("system.content.publishDraft", { id: version });
  }
}

/** Puts every owner's live wording and drafts back after each test in the file. */
export function restoreContentAfterEach(): void {
  let before: ContentState;
  test.beforeEach(async ({ stack }) => {
    before = await contentState(invokerAs(PersonaKey.Admin, stack.apiUrl));
  });
  test.afterEach(async ({ stack }) => {
    await restoreContent(invokerAs(PersonaKey.Admin, stack.apiUrl), before);
  });
}

interface AccountState {
  preferences: Capabilities["core.prefs.get"]["output"];
  details: Capabilities["system.account.getPersonalDetails"]["output"];
  avatar: Capabilities["system.account.getAvatar"]["output"];
}

async function accountState(invoke: Invoke): Promise<AccountState> {
  const [preferences, details, avatar] = await Promise.all([
    invoke("core.prefs.get", {}),
    invoke("system.account.getPersonalDetails", {}),
    invoke("system.account.getAvatar", {}),
  ]);
  return { preferences, details, avatar };
}

/** Whether `now` differs from `fields` in any of them. */
const differ = (fields: object, now: object) =>
  Object.entries(fields).some(([field, value]) => Reflect.get(now, field) !== value);

async function restoreAccount(invoke: Invoke, before: AccountState) {
  const now = await accountState(invoke);
  const { unitSystem, timeZone, dateFormat, timeFormat, firstDayOfWeek } = before.preferences;
  const preferences = { unitSystem, timeZone, dateFormat, timeFormat, firstDayOfWeek };
  if (differ(preferences, now.preferences)) {
    await invoke("core.prefs.update", {
      ...preferences,
      expectedVersion: now.preferences.version,
    });
  }
  const { firstName, lastName, preferredName, pronouns, dateOfBirth } = before.details;
  const details = { firstName, lastName, preferredName, pronouns, dateOfBirth };
  if (differ(details, now.details)) {
    await invoke("system.account.updatePersonalDetails", {
      ...details,
      expectedVersion: now.details.version,
    });
  }
  // A picture can't be put back without its file, so only one added since is undone.
  if (before.avatar.picture === null && now.avatar.picture !== null) {
    await invoke("system.account.removePicture", {});
  } else if (before.avatar.choice !== now.avatar.choice) {
    await invoke("system.account.chooseAvatar", { choice: before.avatar.choice });
  }
}

/** Puts `persona`'s preferences, personal details and avatar back after each test in the file. */
export function restoreAccountAfterEach(persona: PersonaKey): void {
  let before: AccountState;
  test.beforeEach(async ({ stack }) => {
    before = await accountState(invokerAs(persona, stack.apiUrl));
  });
  test.afterEach(async ({ stack }) => {
    await restoreAccount(invokerAs(persona, stack.apiUrl), before);
  });
}

interface TrainingState {
  /** Live system exercises' ids. */
  systemExercises: Set<string>;
  /** Live system routines' ids. */
  systemRoutines: Set<string>;
  /** Live routine groups' versions, by id. */
  routineGroups: Map<string, number>;
  /** Live equipment's versions, by id. */
  equipment: Map<string, number>;
  /** The persona's live exercises' ids. */
  ownExercises: Set<string>;
  /** The persona's live routines' ids. */
  ownRoutines: Set<string>;
}

async function trainingState(admin: Invoke, user: Invoke): Promise<TrainingState> {
  const [system, systemRoutines, groups, { equipment }, library, routines] = await Promise.all([
    admin("modules.training.listSystemExercises", {}),
    admin("modules.training.listSystemRoutines", {}),
    admin("modules.training.listSystemRoutineGroups", {}),
    admin("modules.training.listVocabularies", {}),
    user("modules.training.listExercises", {}),
    user("modules.training.listRoutines", {}),
  ]);
  const own = library.items.filter(({ origin }) => origin === "private");
  return {
    systemExercises: new Set(system.items.map(({ id }) => id)),
    systemRoutines: new Set(systemRoutines.items.map(({ id }) => id)),
    routineGroups: new Map(
      groups.items
        .filter(({ retiredAt }) => retiredAt === null)
        .map(({ id, version }) => [id, version]),
    ),
    equipment: new Map(
      equipment.filter(({ retired }) => !retired).map(({ id, version }) => [id, version]),
    ),
    ownExercises: new Set(own.map(({ id }) => id)),
    ownRoutines: new Set(
      routines.items.filter(({ origin }) => origin === "private").map(({ id }) => id),
    ),
  };
}

/** The ids in `now` that weren't in `before`. */
const added = (before: ReadonlySet<string>, now: ReadonlySet<string>) =>
  [...now].filter((id) => !before.has(id));

// Exercises, equipment, routines and groups of them can't be deleted, so what a journey added is
// retired: then no list a journey counts shows it.
async function restoreTraining(admin: Invoke, user: Invoke, before: TrainingState) {
  const now = await trainingState(admin, user);
  for (const id of added(before.systemExercises, now.systemExercises)) {
    const { version } = await admin("modules.training.getExercise", { id });
    await admin("modules.training.retireSystemExercise", { id, expectedVersion: version });
  }
  for (const id of added(before.systemRoutines, now.systemRoutines)) {
    const { version } = await admin("modules.training.getRoutine", { id });
    await admin("modules.training.retireSystemRoutine", { id, expectedVersion: version });
  }
  for (const [id, version] of now.routineGroups) {
    if (before.routineGroups.has(id)) continue;
    await admin("modules.training.retireRoutineGroup", { id, expectedVersion: version });
  }
  for (const [id, version] of now.equipment) {
    if (before.equipment.has(id)) continue;
    await admin("modules.training.retireVocabularyItem", {
      vocabulary: "equipment",
      id,
      expectedVersion: version,
    });
  }
  for (const id of added(before.ownExercises, now.ownExercises)) {
    const { version } = await user("modules.training.getExercise", { id });
    await user("modules.training.retireExercise", { id, expectedVersion: version });
  }
  for (const id of added(before.ownRoutines, now.ownRoutines)) {
    const { version } = await user("modules.training.getRoutine", { id });
    await user("modules.training.retireRoutine", { id, expectedVersion: version });
  }
}

/**
 * Retires, after each test in the file, the system exercises, routines, routine groups and equipment
 * it added and the exercises and routines `persona` made or copied.
 */
export function restoreTrainingAfterEach(persona: PersonaKey): void {
  let before: TrainingState;
  test.beforeEach(async ({ stack }) => {
    before = await trainingState(
      invokerAs(PersonaKey.Admin, stack.apiUrl),
      invokerAs(persona, stack.apiUrl),
    );
  });
  test.afterEach(async ({ stack }) => {
    await restoreTraining(
      invokerAs(PersonaKey.Admin, stack.apiUrl),
      invokerAs(persona, stack.apiUrl),
      before,
    );
  });
}
