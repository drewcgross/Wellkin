import { describe, expect, test } from "vitest";
import { createContentTestKit } from "./testing/content-test-kit.ts";
import { standInModule } from "./testing/stand-in-module.ts";

const { createAdministrator, invoke, administer, createDraft, listEntries, entryIn } =
  await createContentTestKit();

const OWNER = "modules.sleep";
const HOURS = "modules.sleep.summary.hours";
const HOURS_DEFAULT = standInModule.messages[HOURS] ?? "";

describe("system.content.listEntries", () => {
  test("lists every registered entry of the draft's owner with its default wording", async () => {
    const draft = await createDraft(OWNER);

    const listed = await listEntries(draft.id);

    expect(listed.version).toEqual(draft);
    expect(listed.liveVersion).toBeNull();
    expect(listed.items).toEqual([
      {
        key: "modules.sleep.name",
        group: "name",
        presentation: "page-text",
        defaultWording: "Sleep",
        wording: "Sleep",
        customized: false,
        invalid: false,
        liveWording: "Sleep",
        parameters: [],
        runtimeDescription: null,
        dialog: null,
        notification: null,
      },
      {
        key: "modules.sleep.lastNight",
        group: "lastNight",
        presentation: "page-text",
        defaultWording: "Last night",
        wording: "Last night",
        customized: false,
        invalid: false,
        liveWording: "Last night",
        parameters: [],
        runtimeDescription: null,
        dialog: null,
        notification: null,
      },
      {
        key: HOURS,
        group: "summary",
        presentation: "page-text",
        defaultWording: HOURS_DEFAULT,
        wording: HOURS_DEFAULT,
        customized: false,
        invalid: false,
        liveWording: HOURS_DEFAULT,
        parameters: [
          { name: "count", description: "Whole hours slept", sample: 7 },
          { name: "night", description: "The night's date", sample: "Dec 14" },
        ],
        runtimeDescription: null,
        dialog: null,
        notification: null,
      },
      {
        key: "modules.sleep.quality.restful",
        group: "quality",
        presentation: "page-text",
        defaultWording: "Restful",
        wording: "Restful",
        customized: false,
        invalid: false,
        liveWording: "Restful",
        parameters: [],
        runtimeDescription: "A night's sleep quality, by its id: restful",
        dialog: null,
        notification: null,
      },
    ]);
    expect(listed.unused).toEqual([]);
  });

  test("says whether each notification shows as a success or an error", async () => {
    const draft = await createDraft("core");

    const { items } = await listEntries(draft.id);

    const kinds = Object.fromEntries(items.map(({ key, notification }) => [key, notification]));
    expect(kinds["core.preferences.saved"]).toEqual({ kind: "success" });
    expect(kinds["core.toast.failed"]).toEqual({ kind: "error" });
    expect(kinds["core.toast.conflict"]).toEqual({ kind: "error" });
    expect(kinds["core.toast.region"]).toBeNull();
  });

  test("places each dialog entry in its dialog group, so a dialog can be shown whole", async () => {
    const draft = await createDraft("system.content");

    const { items } = await listEntries(draft.id);

    const dialogs = items.filter(({ key }) => key.startsWith("system.content.discard."));
    expect(dialogs.map(({ key, dialog }) => ({ key, dialog }))).toEqual([
      { key: "system.content.discard.title", dialog: { group: "discard-draft", part: "title" } },
      {
        key: "system.content.discard.description",
        dialog: { group: "discard-draft", part: "description" },
      },
      { key: "system.content.discard.action", dialog: { group: "discard-draft", part: "action" } },
      { key: "system.content.discard.discarded", dialog: null },
    ]);
  });

  test("refuses a version that doesn't exist", async () => {
    const administrator = await createAdministrator();

    const result = await invoke(
      "system.content.listEntries",
      { version: "0190a1b2-0000-7000-8000-000000000000" },
      { kind: "user", id: administrator.id },
    );

    expect(result).toMatchObject({ ok: false, error: { code: "not_found" } });
  });
});

async function saveAs(administratorId: string, version: string, key: string, wording: string) {
  return invoke(
    "system.content.saveEntry",
    { version, key, wording },
    {
      kind: "user",
      id: administratorId,
    },
  );
}

async function save(version: string, key: string, wording: string) {
  return administer("system.content.saveEntry", { version, key, wording });
}

describe("system.content.saveEntry", () => {
  test("customizes the entry in the selected draft only", async () => {
    const draft = await createDraft(OWNER);
    const other = await createDraft(OWNER);

    const saved = await save(draft.id, "modules.sleep.lastNight", "  Yesterday evening ");

    expect(saved).toEqual({
      entry: expect.objectContaining({
        key: "modules.sleep.lastNight",
        wording: "Yesterday evening",
        customized: true,
      }),
      warnings: [],
    });
    expect(await entryIn(draft.id, "modules.sleep.lastNight")).toMatchObject({
      defaultWording: "Last night",
      wording: "Yesterday evening",
      customized: true,
    });
    expect(await entryIn(other.id, "modules.sleep.lastNight")).toMatchObject({
      wording: "Last night",
      customized: false,
    });
  });

  test("keeps the last of several saves to one entry", async () => {
    const draft = await createDraft(OWNER);

    await save(draft.id, "modules.sleep.lastNight", "Yesterday");
    await save(draft.id, "modules.sleep.lastNight", "Overnight");

    expect(await entryIn(draft.id, "modules.sleep.lastNight")).toMatchObject({
      wording: "Overnight",
    });
  });

  test("removes the customization when the wording equals the default", async () => {
    const draft = await createDraft(OWNER);
    await save(draft.id, "modules.sleep.lastNight", "Yesterday");

    const saved = await save(draft.id, "modules.sleep.lastNight", "Last night");

    expect(saved).toMatchObject({ entry: { wording: "Last night", customized: false } });
    expect(await entryIn(draft.id, "modules.sleep.lastNight")).toMatchObject({ customized: false });
  });

  test("saves wording that leaves out a parameter the default uses, with a warning", async () => {
    const draft = await createDraft(OWNER);

    const saved = await save(draft.id, HOURS, "A good night's sleep on {night}");

    expect(saved).toMatchObject({
      entry: { wording: "A good night's sleep on {night}", customized: true },
      warnings: [{ rule: "dropped_parameter", parameters: ["count"] }],
    });
  });

  test("saves reworded plural options using the default's parameters", async () => {
    const draft = await createDraft(OWNER);
    const wording = "{night}: {count, plural, one {an hour} other {# hours}} asleep";

    expect(await save(draft.id, HOURS, wording)).toMatchObject({ warnings: [] });
    expect(await entryIn(draft.id, HOURS)).toMatchObject({ wording, customized: true });
  });

  test.each([
    ["empty wording", "   ", { field: "wording", rule: "empty" }],
    ["invalid ICU", "{count, plural, one {# hour}", { field: "wording", rule: "invalid_icu" }],
    [
      "a plural without its other option",
      "{count, plural, one {# hour}}",
      { field: "wording", rule: "invalid_icu" },
    ],
    ["markup", "Slept <b>{count}</b> hours on {night}", { field: "wording", rule: "invalid_icu" }],
    [
      "a parameter the default never receives",
      "{count} hours on {night} at {place}",
      { field: "wording", rule: "unknown_parameter", parameters: ["place"] },
    ],
  ])("refuses %s, leaving the entry as it was", async (_, wording, violation) => {
    const administrator = await createAdministrator();
    const draft = await createDraft(OWNER);

    const result = await saveAs(administrator.id, draft.id, HOURS, wording);

    expect(result).toMatchObject({
      ok: false,
      error: { code: "rule_violation", details: { violations: [violation] } },
    });
    expect(await entryIn(draft.id, HOURS)).toMatchObject({ customized: false });
  });

  test("refuses a key the owner doesn't have", async () => {
    const administrator = await createAdministrator();
    const draft = await createDraft(OWNER);

    const result = await saveAs(administrator.id, draft.id, "modules.sleep.nothing", "Hi");

    expect(result).toMatchObject({ ok: false, error: { code: "not_found" } });
  });

  test("refuses a discarded draft", async () => {
    const administrator = await createAdministrator();
    const draft = await createDraft(OWNER);
    await administer("system.content.discardDraft", { id: draft.id });

    const result = await saveAs(administrator.id, draft.id, "modules.sleep.lastNight", "Hi");

    expect(result).toMatchObject({ ok: false, error: { code: "not_found" } });
  });
});

describe("system.content.resetEntry", () => {
  test("removes the customization from the selected draft only", async () => {
    const draft = await createDraft(OWNER);
    const other = await createDraft(OWNER);
    await save(draft.id, "modules.sleep.lastNight", "Yesterday");
    await save(other.id, "modules.sleep.lastNight", "Overnight");

    const reset = await administer("system.content.resetEntry", {
      version: draft.id,
      key: "modules.sleep.lastNight",
    });

    expect(reset).toMatchObject({ entry: { wording: "Last night", customized: false } });
    expect(await entryIn(draft.id, "modules.sleep.lastNight")).toMatchObject({ customized: false });
    expect(await entryIn(other.id, "modules.sleep.lastNight")).toMatchObject({
      wording: "Overnight",
    });
  });

  test("customizes a reset entry again", async () => {
    const draft = await createDraft(OWNER);
    await save(draft.id, "modules.sleep.lastNight", "Yesterday");
    await administer("system.content.resetEntry", {
      version: draft.id,
      key: "modules.sleep.lastNight",
    });

    await save(draft.id, "modules.sleep.lastNight", "Overnight");

    expect(await entryIn(draft.id, "modules.sleep.lastNight")).toMatchObject({
      wording: "Overnight",
      customized: true,
    });
  });

  test("leaves an entry that isn't customized as it is", async () => {
    const draft = await createDraft(OWNER);

    const reset = await administer("system.content.resetEntry", { version: draft.id, key: HOURS });

    expect(reset).toMatchObject({ entry: { wording: HOURS_DEFAULT, customized: false } });
  });
});
