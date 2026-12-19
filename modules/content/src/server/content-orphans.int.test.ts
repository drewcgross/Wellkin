import { createTextRenderer } from "@wellkin/core";
import type { Invocation, ServerModule } from "@wellkin/core/server";
import { describe, expect, test } from "vitest";
import { z } from "zod";
import { contentServer } from "../../server.ts";
import { changeOutput } from "./content-changes.ts";
import { createContentTestKit } from "./testing/content-test-kit.ts";
import { standInModule } from "./testing/stand-in-module.ts";

// Customizations made against an earlier release of an owner's catalogue (ADR 0010): a key that
// has since left it, or wording whose parameters it no longer passes. Neither is lost.

const { ctx, createAdministrator, administer, listEntries, entryIn } = await createContentTestKit();

const OWNER = "modules.sleep";
const NAP = "modules.sleep.nap";
const HOURS = "modules.sleep.summary.hours";

/** The stand-in module as an earlier release had it: one more entry, one more parameter. */
const earlierRelease: ServerModule = {
  ...standInModule,
  messages: {
    ...standInModule.messages,
    [NAP]: "Nap",
    [HOURS]: "{count, plural, one {# hour} other {# hours}} of sleep on {night} in {place}",
  },
  messageMetadata: {
    entries: {
      ...standInModule.messageMetadata?.entries,
      [HOURS]: {
        parameters: {
          count: { description: "Whole hours slept", sample: 7 },
          night: { description: "The night's date", sample: "Dec 14" },
          place: { description: "Where the user slept", sample: "Lisbon" },
        },
      },
    },
  },
};

/** A draft of the stand-in owner customized while the earlier release was registered. */
async function draftFromEarlierRelease(wordings: Record<string, string>) {
  const administrator = await createAdministrator();
  const earlier = ctx.registering([earlierRelease, contentServer]);
  const as: Invocation = {
    principal: { kind: "user", id: administrator.id },
    subject: { kind: "global" },
  };
  const run = async (capabilityId: string, input: unknown) => {
    const result = await earlier.dispatcher.invoke(capabilityId, input, as);
    if (!result.ok) throw new Error(`${capabilityId} failed: ${result.error.code}`);
    return result.value;
  };
  const id = ctx.ids.next();
  await run("system.content.createDraft", { id, owner: OWNER });
  for (const [key, wording] of Object.entries(wordings)) {
    await run("system.content.saveEntry", { version: id, key, wording });
  }
  return { id, run };
}

/** The stand-in owner's text as a user's app renders it now, with the live customizations. */
async function renderedForAUser() {
  const user = await ctx.createUser();
  const result = await ctx.dispatcher.invoke(
    "system.content.liveCustomizations",
    {},
    ctx.as.user(user.id),
  );
  if (!result.ok) throw new Error(`liveCustomizations failed: ${result.error.code}`);
  const { items } = z
    .object({ items: z.array(z.object({ key: z.string(), wording: z.string() })) })
    .parse(result.value);
  return createTextRenderer({
    bundled: standInModule.messages,
    overrides: [
      {
        id: "system.content.live",
        messages: Object.fromEntries(items.map(({ key, wording }) => [key, wording])),
      },
    ],
    warn: () => undefined,
  });
}

/** How many content entries publishing `version` would change, as its confirmation says. */
async function changesIn(version: string) {
  const summary = await administer("system.content.changeSummary", { version });
  return z.object({ changed: z.number() }).parse(summary).changed;
}

describe("a customization whose key has left the catalogue", () => {
  test("is kept and listed as no longer used, apart from the entries", async () => {
    const draft = await draftFromEarlierRelease({ [NAP]: "Afternoon nap" });

    const listed = await listEntries(draft.id);

    expect(listed.items.map(({ key }) => key)).not.toContain(NAP);
    expect(listed.unused).toEqual([{ key: NAP, wording: "Afternoon nap" }]);
  });

  test("has no effect once published, and stays in the next draft", async () => {
    const draft = await draftFromEarlierRelease({ [NAP]: "Afternoon nap" });
    await draft.run("system.content.publishDraft", { id: draft.id });

    const render = await renderedForAUser();
    const next = await draftFromEarlierRelease({});

    expect(() => render({ key: NAP })).toThrow(`Unknown UI text key: ${NAP}`);
    expect((await listEntries(next.id)).unused).toEqual([{ key: NAP, wording: "Afternoon nap" }]);
  });
});

describe("a customization whose parameters the entry no longer receives", () => {
  const wording = "{count, plural, one {# hour} other {# hours}} in {place}";

  test("is kept and flagged invalid", async () => {
    const draft = await draftFromEarlierRelease({ [HOURS]: wording });

    const entry = await entryIn(draft.id, HOURS);

    expect(entry).toMatchObject({ wording, customized: true, invalid: true });
  });

  test("leaves the default wording in place, for users and as the live wording", async () => {
    const draft = await draftFromEarlierRelease({ [HOURS]: wording });
    await draft.run("system.content.publishDraft", { id: draft.id });

    const render = await renderedForAUser();
    const next = await draftFromEarlierRelease({});

    expect(render({ key: HOURS, values: { count: 7, night: "Dec 14" } })).toBe(
      "7 hours of sleep on Dec 14",
    );
    expect(await entryIn(next.id, HOURS)).toMatchObject({
      wording,
      invalid: true,
      liveWording: standInModule.messages[HOURS],
    });
  });

  test("is no change to publish, as the default wording applies with it or without it", async () => {
    const draft = await draftFromEarlierRelease({ [HOURS]: wording });
    const publishing = await changesIn(draft.id);
    await draft.run("system.content.publishDraft", { id: draft.id });
    const next = await draftFromEarlierRelease({});
    await administer("system.content.resetEntry", { version: next.id, key: HOURS });
    const replacing = await draftFromEarlierRelease({ [HOURS]: "{count} hours" });

    expect(publishing).toBe(0);
    expect(await changesIn(next.id)).toBe(0);
    expect(await changesIn(replacing.id)).toBe(1);
    const published = z
      .object({ changes: z.array(changeOutput) })
      .parse(await administer("system.content.publishDraft", { id: replacing.id }));
    expect(published.changes).toEqual([
      { key: HOURS, liveWording: standInModule.messages[HOURS], wording: "{count} hours" },
    ]);
  });

  test("a valid customization is not flagged", async () => {
    const draft = await draftFromEarlierRelease({ [HOURS]: "{count} hours" });

    expect(await entryIn(draft.id, HOURS)).toMatchObject({ customized: true, invalid: false });
  });
});
