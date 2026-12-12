import {
  appCapabilities,
  type Capability,
  createDispatcher,
  createRegistry,
  type Dispatcher,
  type ServerModule,
} from "@wellkin/core/server";
import { createTestContext, fixedClock, sequentialIds } from "@wellkin/core/testing";
import { goalsServer } from "../../../server.ts";
import { type GoalRevision, reviseGoalForTest } from "./goal-revision.ts";
import { createScaleModule } from "./scale-module.ts";

// Test only: one integration test file's context for Goals, with the stand-in metric module and
// dispatchers over the same database at another time or with the metric's module gone dark.

const silent = { info: () => {}, error: () => {} };

export async function createGoalsTestKit() {
  const scale = createScaleModule();
  const ctx = await createTestContext({ modules: [scale.module, goalsServer] });

  function dispatcher(
    modules: readonly ServerModule[],
    now: Date,
    extra: readonly Capability[] = [],
  ): Dispatcher {
    const clock = fixedClock(now);
    return createDispatcher({
      db: ctx.db,
      registry: createRegistry([...appCapabilities(modules), ...extra]),
      clock,
      ids: sequentialIds(clock),
      logger: silent,
    });
  }

  return {
    ctx,
    scale,
    /** The app as it was at `now`, e.g. to set a goal that has since passed its deadline. */
    at: (now: string) => dispatcher([scale.module, goalsServer], new Date(now)),
    /** The app now, with the stand-in metric module unregistered (ADR 0002). */
    dark: () => dispatcher([goalsServer], ctx.clock.now()),
    /**
     * Changes the user's goal `id` at `at` as an edit or close would, recorded in its history; a
     * stand-in for those capabilities.
     */
    revise: async (userId: string, id: string, at: string, revision: GoalRevision) => {
      valueOf(
        await dispatcher([scale.module, goalsServer], new Date(at), [reviseGoalForTest]).invoke(
          reviseGoalForTest.id,
          { id, ...revision },
          ctx.as.user(userId),
        ),
      );
    },
  };
}

/** The value of an ok Result; fails the test otherwise. */
export function valueOf(result: Awaited<ReturnType<Dispatcher["invoke"]>>): unknown {
  if (!result.ok) throw new Error(`Expected ok, got ${result.error.code}: ${result.error.message}`);
  return result.value;
}
