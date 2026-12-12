import type { Capability } from "../capability/capability.ts";
import type { Database } from "../db/database.ts";
import type { MetricDeclaration } from "../metric/metric.ts";
import { checkCatalogues } from "../text/conformance.ts";
import type { Catalogue } from "../text/translator.ts";
import { dimensionOf } from "../units/convert.ts";
import { MODULE_ID, moduleSchema, uniqueIds } from "./module-ids.ts";

/**
 * The server half of the wellness module contract (spec #21), exported by a module's `/server`
 * entrypoint. Core knows a module only through this; composition roots register it.
 */
export interface ServerModule {
  /** Kebab-case, frozen once data exists. Also the web manifest's id and the URL prefix. */
  id: string;
  /** Key of the module's display name in `messages`. */
  name: string;
  /** Always `mod_<id>`: the only Postgres schema the module owns. */
  schema: string;
  /** Absolute path of the module's Drizzle Kit migrations folder. */
  migrations: string;
  /**
   * Runs after the module's migrations on every migrate, e.g. to sync reference data from
   * code. Must be idempotent; a throw stops the migration run.
   */
  afterMigrate?: (db: Database) => Promise<void>;
  /** Every id is `modules.<id>.<name>`. */
  capabilities: readonly Capability[];
  /** The metrics it offers other modules, each read through one of its own capabilities. */
  metrics?: readonly MetricDeclaration[];
  /** The module's UI text, every key under `modules.<id>.`. Shared with its web manifest. */
  messages: Catalogue;
}

/** Every way `module` breaks the contract; empty when it conforms. */
export function serverModuleProblems(module: ServerModule): string[] {
  const problems: string[] = [];
  if (!MODULE_ID.test(module.id)) problems.push(`id ${module.id} is not kebab-case`);
  if (module.schema !== moduleSchema(module.id)) {
    problems.push(`schema ${module.schema} is not ${moduleSchema(module.id)}`);
  }
  const prefix = `modules.${module.id}.`;
  for (const { id } of module.capabilities) {
    if (!id.startsWith(prefix) || id.length === prefix.length) {
      problems.push(`capability ${id} is not under ${prefix}`);
    }
  }
  if (!(module.name in module.messages)) {
    problems.push(`name ${module.name} is not a key of its messages`);
  }
  problems.push(...metricProblems(module));
  for (const { key, problem } of checkCatalogues([
    { owner: `modules.${module.id}`, catalogue: module.messages },
  ])) {
    problems.push(`message ${key}: ${problem}`);
  }
  return problems;
}

function metricProblems(module: ServerModule): string[] {
  const prefix = `modules.${module.id}.`;
  const capabilityIds = new Set(module.capabilities.map(({ id }) => id));
  return (module.metrics ?? []).flatMap((metric) => {
    const problems: string[] = [];
    if (!metric.id.startsWith(prefix) || metric.id.length === prefix.length) {
      problems.push(`metric ${metric.id} is not under ${prefix}`);
    }
    if (!(metric.name in module.messages)) {
      problems.push(`metric ${metric.id}: name ${metric.name} is not a key of its messages`);
    }
    if (!capabilityIds.has(metric.values)) {
      problems.push(`metric ${metric.id}: values capability ${metric.values} is not the module's`);
    }
    if (dimensionOf(metric.canonicalUnit) !== metric.dimension) {
      problems.push(
        `metric ${metric.id}: unit ${metric.canonicalUnit} does not measure ${metric.dimension}`,
      );
    }
    return problems;
  });
}

/** Throws unless every module is registered once and conforms to the contract. */
export function assertServerModules(modules: readonly ServerModule[]): void {
  uniqueIds(modules, "server");
  for (const module of modules) {
    const problems = serverModuleProblems(module);
    if (problems.length > 0) {
      throw new Error(`Module ${module.id} breaks the module contract: ${problems.join("; ")}`);
    }
  }
}

/**
 * Every registered module's capabilities, in registry order, for the composition root to add to
 * core's. Validates the modules first, so a broken registration fails at startup.
 */
export function moduleCapabilities(modules: readonly ServerModule[]): Capability[] {
  assertServerModules(modules);
  return modules.flatMap((module) => module.capabilities);
}
