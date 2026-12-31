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
  /** The names of the exercises without working sets. */
  uncounted: readonly string[];
  /** The names of those without muscle information. */
  unspecified: readonly string[];
  /** Whether any have none, where their names aren't known. */
  isIncomplete?: boolean;
}) {
  const say = useTrainingText();
  if (uncounted.length === 0 && !isIncomplete) return null;
  return (
    <div className="border-border flex flex-col gap-2 border-t pt-3 text-sm">
      {uncounted.length > 0 && (
        <p className="text-text-muted">
          {say({
            key: "modules.training.administration.groups.coverage.uncounted",
            values: { exercises: exercisesText(uncounted) },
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
