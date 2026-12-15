import type { Capability } from "../capability/capability.ts";
import type { Database } from "../db/database.ts";
import type { DeclaredMetric } from "../metric/metric.ts";
import type { ContentMetadata } from "../text/content-metadata.ts";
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
  /** The metrics it offers every user, each read through one of its own capabilities. */
  metrics?: readonly DeclaredMetric[];
  /**
   * Id of its own query capability that answers `userMetricsInput` with `userMetricsOutput`: the
   * metrics it offers only the calling user (their custom measures), listed after `metrics`.
   */
  userMetrics?: string;
  /** The module's UI text, every key under `modules.<id>.`. Shared with its web manifest. */
  messages: Catalogue;
  /** Metadata for its messages' content entries, from the same entrypoint as `messages`. */
  messageMetadata?: ContentMetadata | undefined;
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
  problems.push(...moduleMetricProblems(module));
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

function moduleMetricProblems(module: ServerModule): string[] {
  const problems = (module.metrics ?? []).flatMap((metric) => metricProblems(module, metric));
  if (module.userMetrics !== undefined && !capabilityIdsOf(module).has(module.userMetrics)) {
    problems.push(`user metrics capability ${module.userMetrics} is not the module's`);
  }
  return problems;
}

const capabilityIdsOf = (module: ServerModule) => new Set(module.capabilities.map(({ id }) => id));

/** Every way `metric`, declared by `module`, breaks the contract; empty when it conforms. */
export function metricProblems(module: ServerModule, metric: DeclaredMetric): string[] {
  const prefix = `modules.${module.id}.`;
  const problems: string[] = [];
  if (!metric.id.startsWith(prefix) || metric.id.length === prefix.length) {
    problems.push(`metric ${metric.id} is not under ${prefix}`);
  }
  if (typeof metric.name === "string" && !(metric.name in module.messages)) {
    problems.push(`metric ${metric.id}: name ${metric.name} is not a key of its messages`);
  }
  if (!capabilityIdsOf(module).has(metric.values)) {
    problems.push(`metric ${metric.id}: values capability ${metric.values} is not the module's`);
  }
  if ("dimension" in metric && dimensionOf(metric.canonicalUnit) !== metric.dimension) {
    problems.push(
      `metric ${metric.id}: unit ${metric.canonicalUnit} does not measure ${metric.dimension}`,
    );
  }
  if ("scale" in metric) {
    const { min, max } = metric.scale;
    if (!Number.isInteger(min) || !Number.isInteger(max) || min >= max) {
      problems.push(
        `metric ${metric.id}: scale ${min} to ${max} is not whole numbers, low to high`,
      );
    }
  }
  return problems;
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
