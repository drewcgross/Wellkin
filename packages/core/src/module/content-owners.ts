import type { OwnedCatalogue } from "../text/conformance.ts";
import { coreCatalogue } from "../text/core-catalogue.ts";
import { coreMetadata } from "../text/core-metadata.ts";
import { ownerOf } from "./module-ids.ts";
import { CORE_OWNER } from "./page-owner.ts";
import type { ServerModule } from "./server-module.ts";

/** A content owner (core, a wellness module or a system module) with its catalogue. */
export interface ContentOwner extends OwnedCatalogue {
  /** Key in `catalogue` of the owner's display name. */
  name: string;
}

/**
 * Every content owner of an app registering `modules`: core, then each module in registry order.
 * A module left out of the registry (gone dark) owns no content until it returns.
 */
export function contentOwners(modules: readonly ServerModule[]): ContentOwner[] {
  return [
    { owner: CORE_OWNER, name: "core.name", catalogue: coreCatalogue, metadata: coreMetadata },
    ...modules.map(({ name, messages, messageMetadata, ...module }) => ({
      owner: ownerOf(module),
      name,
      catalogue: messages,
      ...(messageMetadata === undefined ? {} : { metadata: messageMetadata }),
    })),
  ];
}
