import { Info } from "lucide-react";
import { exercisesText } from "../../names-text.ts";
import { useTrainingText } from "../../training-text.ts";

/**
 * What a count of working sets by muscle can't say: exercises with no working sets, and those that
 * don't say which muscles they work. Nothing where it says all.
 */
export function MuscleGaps({
  uncounted,
  unspecified,
  isIncomplete = unspecified.length > 0,
}: {
  /** The names of the exercises without working sets, or how many where they can't be named. */
  uncounted: readonly string[] | number;
  /** The names of those without muscle information. */
  unspecified: readonly string[];
  /** Whether any have none, where their names aren't known. */
  isIncomplete?: boolean;
}) {
  const say = useTrainingText();
  const isAnyUncounted = typeof uncounted === "number" ? uncounted > 0 : uncounted.length > 0;
  if (!isAnyUncounted && !isIncomplete) return null;
  return (
    <div className="border-border flex flex-col gap-2 border-t pt-3 text-sm">
      {isAnyUncounted && (
        <p className="text-text-muted">
          {say({
            key: "modules.training.administration.groups.coverage.uncounted",
            values: {
              exercises:
                typeof uncounted === "number" ? String(uncounted) : exercisesText(uncounted),
            },
          })}
        </p>
      )}
      {isIncomplete && (
        <div className="flex items-start gap-2.5">
          <Info aria-hidden className="size-5 shrink-0" />
          <div className="min-w-0 break-words">
            <p className="text-text-strong font-semibold">
              {say({ key: "modules.training.administration.groups.coverage.incomplete" })}
            </p>
            <p className="text-text-muted">
              {say(
                unspecified.length > 0
                  ? {
                      key: "modules.training.administration.groups.coverage.incomplete.of",
                      values: { exercises: exercisesText(unspecified) },
                    }
                  : {
                      key: "modules.training.administration.groups.coverage.incomplete.about",
                    },
              )}
            </p>
          </div>
        </div>
      )}
    </div>
  );
}
