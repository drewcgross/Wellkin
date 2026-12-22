import type { ComponentType, ReactNode } from "react";
import type { ContentMetadata } from "../text/content-metadata.ts";
import { checkCatalogues } from "../text/conformance.ts";
import type { Catalogue } from "../text/translator.ts";
import {
  MODULE_ID,
  type ModuleIdentity,
  ModuleKind,
  ownerOf,
  uniqueIds,
  urlPrefixOf,
} from "./module-ids.ts";

/** A route the module contributes; its page loads only when first visited. */
export interface WebModuleRoute {
  /**
   * Under the module's URL prefix: `/<id>`, or `/system/<id>` for a system module. Always the full path, also for a child route, which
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
  /**
   * For a card summarising a collection: the page holding all of it, one of the module's routes,
   * and the key in `messages` of its link beside the heading ("View all goals").
   */
  viewAll?: { path: string; label: string };
  /** Receives the user whose Home it is. Lazy (`React.lazy`) so Home loads only what it shows. */
  component: ComponentType<{ userId: string }>;
}

/**
 * A tool in the banner's Administration menu, which only administrators see (ADR 0008). It opens
 * one of the module's pages, or runs an action its frame provider offers (`AdministrationActions`),
 * such as opening the page editor over the current page.
 */
export type AdministrationItem =
  | {
      /** Key in `messages` of the item's label. */
      label: string;
      /** The page it opens, one of the module's routes. */
      path: string;
      action?: never;
    }
  | {
      /** Key in `messages` of the item's label. */
      label: string;
      /**
       * The action's name, unique across modules. The menu lists the item only while the module's
       * frame provider offers the action, so a tool not available on a page isn't shown there.
       */
      action: string;
      path?: never;
    };

/** Where My account lives: a core shell whose tabs modules add (ADR 0011). */
export const ACCOUNT_PATH = "/account";

/** Core's own My account tab, holding the user's preferences. */
export const PREFERENCES_PATH = `${ACCOUNT_PATH}/preferences`;

/** A tab a module adds to My account, beside core's Preferences (ADR 0011). */
export interface AccountTab {
  /** Key in `messages` of the tab's label. */
  label: string;
  /** `/account/<segment>`: one segment, so tabs from different modules never nest. */
  path: string;
  /** Loads the tab's page, which renders inside the My account shell. */
  route: WebModuleRoute["lazy"];
}

/** An item in the banner's user menu, listed before core's Preferences. */
export interface UserMenuItem {
  /** Key in `messages` of the item's label. */
  label: string;
  /** The page it opens: one of the module's My account tabs, or one of its routes. */
  path: string;
}

/** Which avatar the frame asks for: the banner button's, or the user menu's header. */
export type AvatarPlacement = "banner" | "menu";

/**
 * What a system module adds around every page, for state and UI that outlast one page: content
 * preview and the page editor dock. The frame gives it the owner of the page showing
 * (`pageOwnerOf`), so it can follow the administrator from owner to owner.
 */
export interface WebModuleFrame {
  /** Wraps the whole frame, the banner header included, so it can change how text renders. */
  Provider: ComponentType<{ pageOwner: string; children: ReactNode }>;
  /** Shown between the banner header and the page; renders nothing when it has nothing to say. */
  Banner?: ComponentType;
  /**
   * Shown beside the page, after it, for a tool that works on the page in view (the page editor
   * dock); renders nothing while closed. It outlives navigation between pages.
   */
  Dock?: ComponentType;
  /**
   * The user's avatar, for at most one module. In the `menu` placement it sits beside the user's
   * full name, which it renders too. Without one the frame shows a neutral avatar.
   */
  Avatar?: ComponentType<{ placement: AvatarPlacement }>;
}

/**
 * The web half of the module contract (ADR 0009), exported by a module's `/web`
 * entrypoint. Its id and kind match the module's server manifest. A wellness module has a rail
 * entry and may put cards on Home; a system module has neither and contributes administration
 * items instead.
 */
export interface WebModule extends ModuleIdentity {
  id: string;
  /** The module's rail entry. Every wellness module has one; a system module never does. */
  nav?: WebModuleNav;
  routes: readonly WebModuleRoute[];
  /** Home shows these in this order, after earlier-registered modules' cards. Wellness only. */
  cards?: readonly DashboardCard[];
  /**
   * The Administration menu lists these in this order, by registry order. A wellness module adds
   * at most one, opening the page where administrators maintain its system data (ADR 0012).
   */
  administration?: readonly AdministrationItem[];
  /**
   * A wellness module with an administration item: reports whether the module answers to what it
   * wraps (`ModuleAvailability`), from one of its own reads (ADR 0002). The frame renders it only
   * around an administrator's Administration menu, which leaves the item out while the module is
   * dark.
   */
  ReportsAvailability?: ComponentType<{ children: ReactNode }>;
  /**
   * My account shows these tabs in this order, by registry order, before Preferences. Hidden while
   * the module's frame reports it dark (`ModuleAvailability`).
   */
  accountTabs?: readonly AccountTab[];
  /**
   * The user menu lists these in this order, by registry order, before Preferences. Hidden while
   * the module's frame reports it dark (`ModuleAvailability`).
   */
  userMenu?: readonly UserMenuItem[];
  /** What the module adds around every page. System only. */
  frame?: WebModuleFrame;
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
  const prefix = urlPrefixOf(module);
  problems.push(...kindProblems(module));
  if (module.nav && !isUnder(module.nav.path, prefix)) {
    problems.push(`nav path ${module.nav.path} is not under ${prefix}`);
  }
  for (const path of routePaths(module.routes)) {
    if (!isUnder(path, prefix)) problems.push(`route ${path} is not under ${prefix}`);
  }
  if (module.nav && !(module.nav.label in module.messages)) {
    problems.push(`nav label ${module.nav.label} is not a key of its messages`);
  }
  problems.push(
    ...cardProblems(module, prefix),
    ...administrationProblems(module, prefix),
    ...accountProblems(module, prefix),
  );
  for (const { key, problem, detail } of checkCatalogues([
    {
      owner: ownerOf(module),
      catalogue: module.messages,
      metadata: module.messageMetadata,
    },
  ])) {
    problems.push(`message ${key}: ${problem}${detail === undefined ? "" : ` ${detail}`}`);
  }
  return problems;
}

// What each kind contributes to the frame: wellness modules the rail and Home, system modules the
// Administration menu and what surrounds every page (ADR 0009). A wellness module may add one
// Administration item for its own system data (ADR 0012).
function kindProblems(module: WebModule): string[] {
  if (module.kind === ModuleKind.System) {
    return [
      ...(module.nav === undefined ? [] : ["a system module has no rail entry"]),
      ...(module.cards === undefined ? [] : ["a system module has no dashboard cards"]),
    ];
  }
  return [
    ...(module.nav === undefined ? ["a wellness module has a rail entry"] : []),
    ...wellnessAdministrationProblems(module),
    ...(module.frame === undefined ? [] : ["a wellness module adds nothing to the frame"]),
  ];
}

// A wellness module administers only its own system data, from one page (ADR 0012).
function wellnessAdministrationProblems(module: WebModule): string[] {
  const items = module.administration ?? [];
  return [
    ...(items.length > 1 ? ["a wellness module contributes at most one administration item"] : []),
    ...(items.some(({ action }) => action !== undefined)
      ? ["a wellness module's administration item opens a page, never runs an action"]
      : []),
    ...(items.length > 0 && module.ReportsAvailability === undefined
      ? ["a wellness module with an administration item reports its availability"]
      : []),
  ];
}

function administrationProblems(module: WebModule, prefix: string): string[] {
  const problems: string[] = [];
  for (const { label, path, action } of module.administration ?? []) {
    if (path !== undefined && !isUnder(path, prefix)) {
      problems.push(`administration item ${path} is not under ${prefix}`);
    }
    if (action !== undefined && module.frame === undefined) {
      problems.push(
        `administration item ${action} runs an action, but the module adds nothing to the frame`,
      );
    }
    if (!(label in module.messages)) {
      problems.push(`administration item label ${label} is not a key of its messages`);
    }
  }
  return problems;
}

const ACCOUNT_TAB_PATH = new RegExp(`^${ACCOUNT_PATH}/[a-z0-9]+(-[a-z0-9]+)*$`);

function accountProblems(module: WebModule, prefix: string): string[] {
  const problems: string[] = [];
  const tabs = module.accountTabs ?? [];
  for (const { label, path } of tabs) {
    if (path === PREFERENCES_PATH) problems.push(`account tab ${path} is core's`);
    else if (!ACCOUNT_TAB_PATH.test(path)) {
      problems.push(`account tab ${path} is not one segment under ${ACCOUNT_PATH}`);
    }
    if (!(label in module.messages)) {
      problems.push(`account tab label ${label} is not a key of its messages`);
    }
  }
  for (const { label, path } of module.userMenu ?? []) {
    if (!tabs.some((tab) => tab.path === path) && !isUnder(path, prefix)) {
      problems.push(`user menu item ${path} opens neither its account tabs nor its pages`);
    }
    if (!(label in module.messages)) {
      problems.push(`user menu item label ${label} is not a key of its messages`);
    }
  }
  return problems;
}

function cardProblems(module: WebModule, prefix: string): string[] {
  const problems: string[] = [];
  const seen = new Set<string>();
  for (const { id, title, viewAll } of module.cards ?? []) {
    if (seen.has(id)) problems.push(`card id ${id} is repeated`);
    seen.add(id);
    if (!MODULE_ID.test(id)) problems.push(`card id ${id} is not kebab-case`);
    if (!(title in module.messages)) {
      problems.push(`card ${id}: title ${title} is not a key of its messages`);
    }
    if (viewAll && !isUnder(viewAll.path, prefix)) {
      problems.push(`card ${id}: View all ${viewAll.path} is not under ${prefix}`);
    }
    if (viewAll && !(viewAll.label in module.messages)) {
      problems.push(`card ${id}: View all label ${viewAll.label} is not a key of its messages`);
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
  const tabPaths = modules.flatMap(({ accountTabs = [] }) => accountTabs.map(({ path }) => path));
  const repeated = tabPaths.find((path, index) => tabPaths.indexOf(path) !== index);
  if (repeated !== undefined) throw new Error(`Two modules add the My account tab ${repeated}`);
  if (modules.filter(({ frame }) => frame?.Avatar !== undefined).length > 1) {
    throw new Error("Two modules add an avatar to the frame");
  }
}
