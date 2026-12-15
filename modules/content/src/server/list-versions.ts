import {
  decodeCursor,
  defineCapability,
  listInputFields,
  listOutput,
  pageOf,
  pageSize,
  type ServerModule,
} from "@wellkin/core/server";
import { and, desc, eq, isNull, lt } from "drizzle-orm";
import { z } from "zod";
import {
  assertOwner,
  liveVersionOf,
  ownerField,
  presented,
  versionOutput,
} from "./content-version.ts";
import { version } from "./schema.ts";
import { ADMINISTRATOR_ONLY } from "./administrator-only.ts";

/** `system.content.listVersions`, for the content owners of the registered modules. */
export function listVersions(registered: readonly ServerModule[]) {
  return defineCapability({
    id: "system.content.listVersions",
    kind: "query",
    ...ADMINISTRATOR_ONLY,
    description:
      "List a content owner's versions, newest number first, each with its number, description and state (draft, live or past). Discarded drafts are not listed. Paged: pass `nextCursor` back as `cursor`. Fails with not_found for an owner that isn't registered. Administrators only.",
    input: z.strictObject({
      owner: ownerField,
      cursor: listInputFields.cursor,
      limit: listInputFields.limit,
    }),
    output: listOutput(versionOutput),
    async handler(ctx, { owner, cursor, limit }) {
      assertOwner(registered, owner);
      const after = cursor === undefined ? undefined : decodeCursor(cursor);
      const size = pageSize(limit);
      // A number is unique per owner, so it alone orders the page.
      const rows = await ctx.db
        .select()
        .from(version)
        .where(
          and(
            eq(version.owner, owner),
            isNull(version.deletedAt),
            after === undefined ? undefined : lt(version.number, Number(after.sortKey)),
          ),
        )
        .orderBy(desc(version.number))
        .limit(size + 1);
      const page = pageOf(rows, size, (row) => ({ sortKey: String(row.number), id: row.id }));
      const live = await liveVersionOf(ctx, owner);
      return {
        items: page.items.map((row) => presented(row, live?.id ?? null)),
        nextCursor: page.nextCursor,
      };
    },
  });
}
