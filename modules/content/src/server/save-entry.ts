import { CapabilityError, ErrorCode } from "@wellkin/core";
import { defineCapability, type ServerModule } from "@wellkin/core/server";
import { z } from "zod";
import { checkWording, WORDING_MAX, WordingRule } from "../wording.ts";
import {
  defaultWording,
  entryOf,
  entryOutput,
  keyField,
  liveCustomizationsOf,
  ownerContent,
  parametersOfEntry,
  storeWording,
} from "./content-entry.ts";
import { findDraft, versionId } from "./content-version.ts";
import { ADMINISTRATOR_ONLY } from "./administrator-only.ts";

const input = z.strictObject({
  version: versionId,
  key: keyField,
  wording: z
    .string()
    .trim()
    .max(WORDING_MAX)
    .meta({
      description: `The entry's new wording as ICU, trimmed, up to ${WORDING_MAX} characters. Plain text only: markup is refused.`,
    }),
});

/** Wording the save kept although it may not read as intended. */
const warning = z.object({
  rule: z.literal("dropped_parameter"),
  parameters: z.array(z.string()).meta({
    description: "Parameters the default wording uses that the saved wording leaves out.",
  }),
});

/** `system.content.saveEntry`, over the catalogues of the registered content owners. */
export function saveEntry(registered: readonly ServerModule[]) {
  return defineCapability({
    id: "system.content.saveEntry",
    kind: "command",
    ...ADMINISTRATOR_ONLY,
    description:
      "Save one content entry's wording to a draft; other versions are unaffected. Wording identical to the default removes the customization instead. Refused with rule_violation on `wording`: `empty` for blank wording, `invalid_icu` for wording that isn't valid ICU or holds markup, `unknown_parameter` (with `parameters`) for parameters the default wording never receives. Wording that leaves out a parameter the default uses is saved with a `dropped_parameter` warning. The last save wins. Fails with not_found for a version that doesn't exist or was discarded, an owner that isn't registered, or a key the owner doesn't have; with rule_violation on `id` (`published`) for a published version. Administrators only.",
    input,
    output: z.object({ entry: entryOutput, warnings: z.array(warning) }),
    async handler(ctx, request) {
      const row = await findDraft(ctx, request.version);
      const content = ownerContent(registered, row);
      const fallback = defaultWording(content, request.key);
      const check = checkWording(parametersOfEntry(content, request.key), request.wording);
      if (!check.ok) {
        const parameters = check.rule === WordingRule.UnknownParameter ? check.parameters : [];
        throw new CapabilityError(ErrorCode.RuleViolation, "The wording can't be used", {
          violations: [
            {
              field: "wording",
              rule: check.rule,
              ...(parameters.length > 0 ? { parameters } : {}),
            },
          ],
        });
      }
      const wording = request.wording === fallback ? null : request.wording;
      await storeWording(ctx, row.id, request.key, wording);
      return {
        entry: entryOf(
          content,
          request.key,
          wording ?? undefined,
          (await liveCustomizationsOf(ctx, row.owner, request.key)).get(request.key),
        ),
        warnings:
          check.dropped.length > 0
            ? [{ rule: "dropped_parameter" as const, parameters: check.dropped }]
            : [],
      };
    },
  });
}
