import { CapabilityError, ErrorCode } from "@wellkin/core";
import { defineCapability, type ServerModule } from "@wellkin/core/server";
import { z } from "zod";
import { StoredVersionState } from "../version-terms.ts";
import { changeOutput, changesOf } from "./content-changes.ts";
import { ownerContent } from "./content-entry.ts";
import {
  findVersion,
  liveVersionOf,
  lockOwner,
  moveLivePointer,
  presented,
  VersionRule,
  versionId,
  versionOutput,
} from "./content-version.ts";
import { ADMINISTRATOR_ONLY } from "./administrator-only.ts";

/** `system.content.makeLive`, for the content owners of the registered modules. */
export function makeLive(registered: readonly ServerModule[]) {
  return defineCapability({
    id: "system.content.makeLive",
    kind: "command",
    ...ADMINISTRATOR_ONLY,
    description:
      "Make a past version its owner's live version again: that exact version, not a copy, so no new version is created and the version list stays as it was. The live version becomes a past version; other owners are untouched. It brings back wording only: entries the version doesn't customize show today's default wording. Users see the wording the next time they load the app. Returns the version and the content entries whose wording changed, as `system.content.listChanges` listed them. Fails with not_found for a version that doesn't exist or was discarded, or whose owner isn't registered, and with rule_violation on `id` for a draft (`draft`: publish it instead) or the version already live (`live`). Administrators only.",
    input: z.strictObject({ id: versionId }),
    output: z.object({ version: versionOutput, changes: z.array(changeOutput) }),
    async handler(ctx, { id }) {
      const row = await findVersion(ctx, id);
      const content = ownerContent(registered, row);
      if (row.state === StoredVersionState.Draft) refuse(VersionRule.Draft);
      await lockOwner(ctx, row.owner);
      const live = await liveVersionOf(ctx, row.owner);
      if (live?.id === row.id) refuse(VersionRule.Live);
      const changes = await changesOf(ctx, content, row.id, live?.id ?? null);
      await moveLivePointer(ctx, row.owner, row.id);
      return { version: presented(row, row.id), changes };
    },
  });
}

function refuse(rule: (typeof VersionRule)[keyof typeof VersionRule]): never {
  throw new CapabilityError(ErrorCode.RuleViolation, "Only a past version can be made live", {
    violations: [{ field: "id", rule }],
  });
}
