import type { Hono } from "hono";
import { appCapabilities } from "../capability/core-capabilities.ts";
import type { Capability, Principal } from "../capability/capability.ts";
import { createDispatcher, type Dispatcher, type Invocation } from "../capability/dispatcher.ts";
import { createRegistry } from "../capability/registry.ts";
import type { Database, Transaction } from "../db/database.ts";
import { createApi } from "../http/api.ts";
import { migrateModules } from "../module/migrate-modules.ts";
import type { ServerModule } from "../module/server-module.ts";
import { type IdGenerator, sequentialIds } from "../ids/ids.ts";
import type { Logger } from "../log/logger.ts";
import { type Clock, fixedClock } from "../time/clock.ts";
import { type User, UnitSystem } from "../user/user.ts";
import { findUserById, type NewUser, insertUser } from "../user/user-store.ts";
import { runSeed } from "../seed/seed-run.ts";
import { createTestDatabase } from "./test-database.ts";

export interface LogLine {
  level: "info" | "warn" | "error";
  message: string;
  fields: Record<string, unknown>;
}

export interface TestContextOptions {
  /** Added to core's own capabilities, e.g. a module's under test. */
  capabilities?: readonly Capability[];
  /** Wellness modules under test: migrated into the file's database and registered. */
  modules?: readonly ServerModule[];
  /** Defaults to 2026-03-01T09:30:00Z. */
  now?: Date;
  /** A clock to use in place of the fixed `now`, e.g. one a test moves on between writes. */
  clock?: Clock;
}

export interface TestContext {
  dispatcher: Dispatcher;
  /** The HTTP transport over the same dispatcher, with the dev principal resolver. */
  app: Hono;
  db: Database;
  clock: Clock;
  ids: IdGenerator;
  /** Every line the dispatcher logged, in order. */
  logs: LogLine[];
  /** Stores a user with persona-neutral defaults for any field not given. */
  createUser(overrides?: Partial<NewUser>): Promise<User>;
  /**
   * Runs `work` as one dev seed run (the seed principal, its own tracing ids), e.g. to arrange
   * state with a module's seed builders instead of many capability calls.
   */
  seed(work: (tx: Transaction) => Promise<void>): Promise<void>;
  /**
   * The dispatcher and HTTP transport the server would run with only `modules` registered, over
   * this context's database: a module left out has gone dark, its schema and data kept (ADR 0002).
   */
  registering(modules: readonly ServerModule[]): Pick<TestContext, "dispatcher" | "app">;
  /** Invocations acting on `userId` as each kind of principal. */
  as: Record<Principal["kind"], (userId: string) => Invocation>;
}

/** An invocation by a `kind` principal on `userId`; a user principal is that user. */
function acting(kind: Principal["kind"], principalId?: string) {
  return (userId: string): Invocation => ({
    principal: { kind, id: principalId ?? userId },
    subject: { kind: "user", userId },
  });
}

/**
 * Dispatcher, database, user factory and fixed clock for one integration test file.
 * Call once at the top of an `*.int.test.ts` file, like `createTestDatabase`.
 */
export async function createTestContext(options: TestContextOptions = {}): Promise<TestContext> {
  const { db } = await createTestDatabase();
  const clock = options.clock ?? fixedClock(options.now ?? new Date("2026-03-01T09:30:00Z"));
  const ids = sequentialIds(clock);
  const logs: LogLine[] = [];
  const logger: Logger = {
    info: (fields, message) => logs.push({ level: "info", message, fields }),
    warn: (fields, message) => logs.push({ level: "warn", message, fields }),
    error: (fields, message) => logs.push({ level: "error", message, fields }),
  };
  const modules = options.modules ?? [];
  await migrateModules(db, modules);
  const serve = (registered: readonly ServerModule[]) => {
    const registry = createRegistry([
      ...appCapabilities(registered),
      ...(options.capabilities ?? []),
    ]);
    const dispatcher = createDispatcher({ db, registry, clock, ids, logger });
    return {
      dispatcher,
      app: createApi({ env: { WELLKIN_AUTH: "dev" }, db, registry, dispatcher }),
    };
  };

  return {
    ...serve(modules),
    registering: serve,
    db,
    clock,
    ids,
    logs,
    async createUser(overrides = {}) {
      // Users have history, so the insert is attributed, as the dev seed's are.
      const { value: id } = await runSeed(db, ids, clock, (tx) =>
        insertUser(
          tx,
          { clock, ids },
          {
            unitSystem: UnitSystem.Metric,
            timeZone: "UTC",
            ...overrides,
          },
        ),
      );
      const user = await findUserById(db, id);
      if (!user) throw new Error(`User ${id} was not stored`);
      return user;
    },
    async seed(work) {
      await runSeed(db, ids, clock, work);
    },
    as: {
      user: acting("user"),
      agent: acting("agent", "test-agent"),
      system: acting("system", "test-system"),
      seed: acting("seed", "test-seed"),
    },
  };
}
