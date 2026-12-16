import { type ModuleIdentity, ModuleKind, ownerOf, urlPrefixOf } from "./module-ids.ts";

/** The content owner of every page outside a module (home, My account) and of core's own text. */
export const CORE_OWNER = "core";

function isUnder(path: string, prefix: string): boolean {
  return path === prefix || path.startsWith(`${prefix}/`);
}

/**
 * The content owner whose page `pathname` is: each registered module owns the pages under its URL
 * prefix (the Content Studio's belong to `system.content`), and core owns the rest. Preview and
 * the page editor follow it, so they act on the owner of what the administrator is looking at.
 */
export function pageOwnerOf(pathname: string, modules: readonly ModuleIdentity[]): string {
  const module = modules.find((candidate) => isUnder(pathname, urlPrefixOf(candidate)));
  return module ? ownerOf(module) : CORE_OWNER;
}

/** Where `owner`'s pages start: `/` for core, else its module's URL prefix. */
export function ownerPagesPath(owner: string): string {
  if (owner === CORE_OWNER) return "/";
  const id = owner.slice(owner.indexOf(".") + 1);
  const kind =
    Object.values(ModuleKind).find((candidate) => ownerOf({ id, kind: candidate }) === owner) ??
    ModuleKind.Wellness;
  return urlPrefixOf({ id, kind });
}
