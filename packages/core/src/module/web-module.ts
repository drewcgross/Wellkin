import type { ComponentType } from "react";
import type { ContentMetadata } from "../text/content-metadata.ts";
import { checkCatalogues } from "../text/conformance.ts";
import type { Catalogue } from "../text/translator.ts";
import { MODULE_ID, uniqueIds } from "./module-ids.ts";

/** A route the module contributes; its page loads only when first visited. */
export interface WebModuleRoute {
  /**
   * Under the module's URL prefix `/<id>`. Always the full path, also for a child route, which
   * starts with its parent's path; a child with exactly its parent's path is the parent's index.
   */
  path: string;
  /** The shape React Router's `lazy` accepts. A parent's component renders an `<Outlet />`. */
  lazy: () => Promise<{ Component: ComponentType }>;
  /** Routes rendered inside this one, such as a module's pages inside its tabs. */
  children?: readonly WebModuleRoute[];
}

function routePaths(routes: readonly WebModuleRoute[]): string[] {
  return routes.flatMap(({ path, children = [] }) => [path, ...routePaths(children)]);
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
 * A summary a module puts on Home (spec #21 "Dashboard cards"). Core frames it: the title, and
 * the loading, error and unavailable states. The component fetches its own data through
 * capabilities and suspends while it loads (`useSuspenseQuery`); a failed read thrown during
 * render becomes the frame's error state, or its unavailable state when the module is dark.
 */
export interface DashboardCard {
  /** Kebab-case, unique within the module. */
  id: string;
  /** Key in `messages` of the card's heading. */
  title: string;
  /** Receives the user whose Home it is. Lazy (`React.lazy`) so Home loads only what it shows. */
  component: ComponentType<{ userId: string }>;
}

/**
 * The web half of the wellness module contract (spec #21), exported by a module's `/web`
 * entrypoint. Its id matches the module's server manifest.
 */
export interface WebModule {
  id: string;
  nav: WebModuleNav;
  routes: readonly WebModuleRoute[];
  /** Home shows these in this order, after earlier-registered modules' cards. */
  cards?: readonly DashboardCard[];
  /** The same catalogue as the server manifest's, from the module's `/messages` entrypoint. */
  messages: Catalogue;
  /** The same metadata as the server manifest's, from the module's `/messages` entrypoint. */
  messageMetadata?: ContentMetadata | undefined;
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
  for (const path of routePaths(module.routes)) {
    if (!isUnder(path, prefix)) problems.push(`route ${path} is not under ${prefix}`);
  }
  if (!(module.nav.label in module.messages)) {
    problems.push(`nav label ${module.nav.label} is not a key of its messages`);
  }
  problems.push(...cardProblems(module));
  for (const { key, problem, detail } of checkCatalogues([
    {
      owner: `modules.${module.id}`,
      catalogue: module.messages,
      metadata: module.messageMetadata,
    },
  ])) {
    problems.push(`message ${key}: ${problem}${detail === undefined ? "" : ` ${detail}`}`);
  }
  return problems;
}

function cardProblems(module: WebModule): string[] {
  const problems: string[] = [];
  const seen = new Set<string>();
  for (const { id, title } of module.cards ?? []) {
    if (seen.has(id)) problems.push(`card id ${id} is repeated`);
    seen.add(id);
    if (!MODULE_ID.test(id)) problems.push(`card id ${id} is not kebab-case`);
    if (!(title in module.messages)) {
      problems.push(`card ${id}: title ${title} is not a key of its messages`);
    }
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
