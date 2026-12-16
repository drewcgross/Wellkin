import { grantAdministrator, listOutput, type Principal } from "@wellkin/core/server";
import { createTestContext } from "@wellkin/core/testing";
import { contentServer } from "../../../server.ts";
import { entryOutput } from "../content-entry.ts";
import { versionOutput } from "../content-version.ts";
import { z } from "zod";
import { standInModule } from "./stand-in-module.ts";

// Test only: one integration test file's context for the Content Studio, with the stand-in
// wellness module registered as a content owner, and invocations on the global subject.

export async function createContentTestKit() {
  const ctx = await createTestContext({ modules: [standInModule, contentServer] });

  /** A new user with an administrator grant, as backend configuration would make one. */
  async function createAdministrator() {
    const user = await ctx.createUser();
    await grantAdministrator(ctx.db, ctx, {
      userId: user.id,
      grantedBy: { kind: "system", id: "operator" },
    });
    return user;
  }

  /** Invokes `capabilityId` as `principal` on the global subject; the raw Result. */
  function invoke(capabilityId: string, input: unknown, principal: Principal) {
    return ctx.dispatcher.invoke(capabilityId, input, { principal, subject: { kind: "global" } });
  }

  /** As `invoke`, as a fresh administrator unless one is given, failing the test unless ok. */
  async function administer(capabilityId: string, input: unknown, administratorId?: string) {
    const id = administratorId ?? (await createAdministrator()).id;
    const result = await invoke(capabilityId, input, { kind: "user", id });
    if (!result.ok) {
      throw new Error(`Expected ok, got ${result.error.code}: ${result.error.message}`);
    }
    return result.value;
  }

  /** Creates a draft of `owner` as an administrator; the created version. */
  async function createDraft(owner: string, description?: string) {
    const input = {
      id: ctx.ids.next(),
      owner,
      ...(description === undefined ? {} : { description }),
    };
    return versionOutput.parse(await administer("system.content.createDraft", input));
  }

  /** One page of `owner`'s versions, as an administrator sees it. */
  async function listVersions(
    owner: string,
    page: { limit?: number; cursor?: string | null } = {},
  ) {
    const { limit, cursor } = page;
    const listed = await administer("system.content.listVersions", {
      owner,
      ...(limit === undefined ? {} : { limit }),
      ...(cursor === undefined || cursor === null ? {} : { cursor }),
    });
    return listOutput(versionOutput).parse(listed);
  }

  /** Every content entry of the version, as an administrator sees it. */
  async function listEntries(version: string) {
    const listed = await administer("system.content.listEntries", { version });
    return z
      .object({
        version: versionOutput,
        liveVersion: z.number().nullable(),
        items: z.array(entryOutput),
        unused: z.array(z.object({ key: z.string(), wording: z.string() })),
      })
      .parse(listed);
  }

  /** The version's entry `key`, as an administrator sees it. */
  async function entryIn(version: string, key: string) {
    const { items } = await listEntries(version);
    const entry = items.find((item) => item.key === key);
    if (!entry) throw new Error(`No entry ${key} in version ${version}`);
    return entry;
  }

  return {
    ctx,
    createAdministrator,
    invoke,
    administer,
    createDraft,
    listVersions,
    listEntries,
    entryIn,
  };
}
