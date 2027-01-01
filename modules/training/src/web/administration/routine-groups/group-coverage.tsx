import { useQuery } from "@tanstack/react-query";
import { useClient } from "@wellkin/client";
import { ChevronRight } from "lucide-react";
import { type GroupCoverage as Counted, groupCoverage } from "../../../routine/group-coverage.ts";
import { systemExercisesQuery } from "../../exercises-query.ts";
import { MuscleFigure, Swatch } from "../../muscle-figure.tsx";
import { exercisesText } from "../../names-text.ts";
import { MuscleSets } from "../../routines/routine-support.tsx";
import { useNarrowPage } from "../../routines/use-narrow-page.ts";
import { useTrainingText } from "../../training-text.ts";
import type { GroupRoutine } from "./groups-query.ts";
import { MuscleGaps } from "./muscle-gaps.tsx";

/**
 * The working sets the group's routines prescribe for each primary muscle, one performance of
 * each: those users would get, naming the others. Never a week's volume, nor a recommendation
 * (R-7). A phone opens it on asking.
 */
export function GroupCoverage({ routines }: { routines: readonly GroupRoutine[] }) {
  const say = useTrainingText();
  const isNarrow = useNarrowPage();
  const coverage = groupCoverage(routines);
  const title = say({ key: "modules.training.administration.groups.coverage" });
  const about = [
    say(
      coverage.leftOut.length === 0
        ? { key: "modules.training.administration.groups.coverage.all" }
        : {
            key: "modules.training.administration.groups.coverage.some",
            values: { count: coverage.counted },
          },
    ),
    ...(coverage.leftOut.length === 0
      ? []
      : [
          say({
            key: "modules.training.administration.groups.coverage.leavesOut",
            values: { names: exercisesText(coverage.leftOut) },
          }),
        ]),
  ].join(" ");
  const aboutIt = <p className="text-text-muted text-sm break-words">{about}</p>;
  if (isNarrow) {
    return (
      <details className="group">
        <summary className="text-text-strong flex min-h-11 cursor-pointer list-none items-center gap-1.5 rounded-sm font-semibold [&::-webkit-details-marker]:hidden">
          <ChevronRight
            aria-hidden
            className="size-4.5 shrink-0 group-open:rotate-90 motion-safe:transition-transform"
          />
          {title}
        </summary>
        <div className="mt-2">
          <Card>
            {aboutIt}
            <Coverage coverage={coverage} />
          </Card>
        </div>
      </details>
    );
  }
  return (
    <Card>
      <div>
        <h3 className="text-lg">{title}</h3>
        {aboutIt}
      </div>
      <Coverage coverage={coverage} />
    </Card>
  );
}

const Card = ({ children }: { children: React.ReactNode }) => (
  <div className="border-border bg-surface flex flex-col gap-3 rounded-2xl border px-5 py-4 @max-[480px]:px-3 @max-[480px]:py-3">
    {children}
  </div>
);

function Coverage({ coverage }: { coverage: Counted }) {
  const say = useTrainingText();
  const { counted, primary, secondary, uncounted, unspecified } = coverage;
  const { namesOf, isFailed } = useExerciseNames([...uncounted, ...unspecified]);
  const worked = { primary: primary.map(({ id }) => id), secondary };
  return (
    <>
      <div className="flex items-center gap-8 @max-[480px]:gap-4 @max-[300px]:flex-col @max-[300px]:items-start">
        <div className="flex shrink-0 gap-2.5" aria-hidden>
          <MuscleFigure side="front" worked={worked} size="coverage" />
          <MuscleFigure side="back" worked={worked} size="coverage" />
        </div>
        {primary.length > 0 ? (
          <div className="min-w-0 flex-1 @max-[300px]:w-full">
            <MuscleSets
              primary={primary}
              className="grid grid-cols-2 gap-x-6 text-sm @max-[560px]:grid-cols-1"
            />
            <p className="text-text-muted mt-2 flex flex-wrap gap-x-4 gap-y-1 text-sm">
              {(["primary", "secondary"] as const).map((kind) => (
                <span key={kind} className="inline-flex items-center gap-1.5">
                  <Swatch kind={kind} />
                  {say({
                    key:
                      kind === "primary"
                        ? "modules.training.administration.groups.coverage.counted"
                        : "modules.training.administration.groups.coverage.notCounted",
                  })}
                </span>
              ))}
            </p>
          </div>
        ) : (
          <p>
            {say({
              key:
                counted > 0
                  ? "modules.training.administration.groups.coverage.noSets"
                  : "modules.training.administration.groups.coverage.noneReady",
            })}
          </p>
        )}
      </div>
      <MuscleGaps
        uncounted={isFailed ? uncounted.length : namesOf(uncounted)}
        unspecified={namesOf(unspecified)}
        isIncomplete={unspecified.length > 0}
      />
    </>
  );
}

/** Names exercises by id, once they are read: only where there are `ids` to name. */
function useExerciseNames(ids: readonly string[]) {
  const { data, isError } = useQuery({
    ...systemExercisesQuery(useClient(), true),
    enabled: ids.length > 0,
  });
  const names = new Map(data?.items.map(({ id, name }) => [id, name]));
  return {
    namesOf: (asked: readonly string[]) => asked.flatMap((id) => names.get(id) ?? []),
    /** They couldn't be read, now or before. */
    isFailed: isError && data === undefined,
  };
}
