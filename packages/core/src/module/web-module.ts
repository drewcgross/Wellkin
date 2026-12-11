import type { ComponentType } from "react";
import { checkCatalogues } from "../text/conformance.ts";
import type { Catalogue } from "../text/translator.ts";
import { MODULE_ID, uniqueIds } from "./module-ids.ts";

/** A route the module contributes; its page loads only when first visited. */
export interface WebModuleRoute {
  /** Under the module's URL prefix `/<id>`. */
  path: string;
  /** The shape React Router's `lazy` accepts. */
  lazy: () => Promise<{ Component: ComponentType }>;
}

/** The module's entry in the app's icon rail. */
export interface WebModuleNav {
  /** Where the entry links: `/<id>` or below it. The entry is active anywhere under `/<id>`. */
  path: string;
  /** A Lucide icon, or any component taking the same props. */
  icon: ComponentType<{ size?: number; "aria-hidden"?: true }>;
  /** Key in `messages` of the entry's label. */
  label: string;
}

/**
 * The web half of the wellness module contract (spec #21), exported by a module's `/web`
 * entrypoint. Its id matches the module's server manifest.
 */
export interface WebModule {
  id: string;
  nav: WebModuleNav;
  routes: readonly WebModuleRoute[];
  /** The same catalogue as the server manifest's, from the module's `/messages` entrypoint. */
  messages: Catalogue;
}

function isUnder(path: string, prefix: string): boolean {
  return path === prefix || path.startsWith(`${prefix}/`);
}

/** Every way `module` breaks the contract; empty when it conforms. */
export function webModuleProblems(module: WebModule): string[] {
  const problems: string[] = [];
  if (!MODULE_ID.test(module.id)) problems.push(`id ${module.id} is not kebab-case`);
  const prefix = `/${module.id}`;
  if (!isUnder(module.nav.path, prefix)) {
    problems.push(`nav path ${module.nav.path} is not under ${prefix}`);
  }
  for (const { path } of module.routes) {
    if (!isUnder(path, prefix)) problems.push(`route ${path} is not under ${prefix}`);
  }
  if (!(module.nav.label in module.messages)) {
    problems.push(`nav label ${module.nav.label} is not a key of its messages`);
  }
  for (const { key, problem } of checkCatalogues([
    { owner: `modules.${module.id}`, catalogue: module.messages },
  ])) {
    problems.push(`message ${key}: ${problem}`);
  }
  return problems;
}

/** Throws unless every module is registered once and conforms; the SPA calls it at startup. */
export function assertWebModules(modules: readonly WebModule[]): void {
  uniqueIds(modules, "web");
  for (const module of modules) {
    const problems = webModuleProblems(module);
    if (problems.length > 0) {
      throw new Error(`Module ${module.id} breaks the module contract: ${problems.join("; ")}`);
    }
  }
}
