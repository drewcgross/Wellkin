import { describe, expect, test } from "vitest";
import { z } from "zod";
import { versionOutput } from "./content-version.ts";
import { createContentTestKit } from "./testing/content-test-kit.ts";

const { createAdministrator, invoke, administer, createDraft } = await createContentTestKit();

const SLEEP = "modules.sleep";
const LAST_NIGHT = "modules.sleep.lastNight";
const RESTFUL = "modules.sleep.quality.restful";

const customizationsOutput = z.object({
  version: versionOutput,
  items: z.array(z.object({ key: z.string(), wording: z.string() })),
});

async function versionCustomizations(version: string) {
  return customizationsOutput.parse(
    await administer("system.content.versionCustomizations", { version }),
  );
}

async function save(version: string, key: string, wording: string) {
  await administer("system.content.saveEntry", { version, key, wording });
}

describe("system.content.versionCustomizations", () => {
  test("gives a draft's customizations, without the ones reset to default", async () => {
    const draft = await createDraft(SLEEP);
    await save(draft.id, LAST_NIGHT, "Yesterday");
    await save(draft.id, RESTFUL, "Deep");
    await administer("system.content.resetEntry", { version: draft.id, key: RESTFUL });

    expect(await versionCustomizations(draft.id)).toEqual({
      version: draft,
      items: [{ key: LAST_NIGHT, wording: "Yesterday" }],
    });
  });

  test("gives a published version's customizations with its state", async () => {
    const draft = await createDraft(SLEEP);
    await save(draft.id, LAST_NIGHT, "Overnight");
    await administer("system.content.publishDraft", { id: draft.id });

    expect(await versionCustomizations(draft.id)).toEqual({
      version: { ...draft, state: "live" },
      items: [{ key: LAST_NIGHT, wording: "Overnight" }],
    });
  });

  test("refuses a discarded draft as not found", async () => {
    const draft = await createDraft(SLEEP);
    await administer("system.content.discardDraft", { id: draft.id });
    const administrator = await createAdministrator();

    const result = await invoke(
      "system.content.versionCustomizations",
      { version: draft.id },
      { kind: "user", id: administrator.id },
    );

    expect(result).toMatchObject({ ok: false, error: { code: "not_found" } });
  });
});
