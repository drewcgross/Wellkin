import { CircleCheck, Info } from "lucide-react";
import type { ReactNode } from "react";
import { SavingEffect, savingEffect } from "../../../routine/group-status.ts";
import { useTrainingText } from "../../training-text.ts";
import type { Standing } from "./groups-query.ts";
import { statusDetail, statusTitle } from "./visibility-text.ts";

/**
 * Whether users see the group, and why: the only place its editor says so. It is always about the
 * routines on screen, and says "after saving" only where saving would change what users see.
 */
export function GroupStatus({
  saved,
  draft,
  count,
  onReview,
}: {
  /** As last saved; null for a new group. */
  saved: Standing | null;
  draft: Standing;
  /** How many routines are in it, seen or not. */
  count: number;
  /** Opens a routine that isn't ready, from the control named `control`. */
  onReview: (routine: string, control: string) => void;
}) {
  const say = useTrainingText();
  const effect = savingEffect(saved, draft);
  const isSeen =
    draft.seen !== null && effect !== SavingEffect.First && effect !== SavingEffect.Shows;
  const [first, ...others] = draft.notReady;
  return (
    <div role="status" className="flex items-start gap-2.5">
      {isSeen ? (
        <CircleCheck aria-hidden className="text-success mt-0.5 size-5 shrink-0" />
      ) : (
        <Info aria-hidden className="mt-0.5 size-5 shrink-0" />
      )}
      <div className="flex min-w-0 flex-wrap items-baseline gap-x-2.5">
        <p className="text-text-strong font-semibold">{say(statusTitle(effect, draft))}</p>
        <p className="text-text-muted min-w-0 break-words">
          {statusDetail(effect, draft, count, say)}
        </p>
        {first !== undefined && (
          <div className="flex flex-wrap gap-x-5 gap-y-5 @max-[600px]:mt-1.5">
            {others.length === 0 ? (
              <LineButton routine={first.id} onReview={onReview}>
                {say({ key: "modules.training.administration.groups.status.review" })}
              </LineButton>
            ) : (
              draft.notReady.map(({ id, name }) => (
                <LineButton key={id} routine={id} onReview={onReview}>
                  {name}
                </LineButton>
              ))
            )}
          </div>
        )}
      </div>
    </div>
  );
}

/** Reads as a link with text close by: as tall as its line, its target over the text around it. */
function LineButton({
  routine,
  onReview,
  children,
}: {
  routine: string;
  onReview: (routine: string, control: string) => void;
  children: ReactNode;
}) {
  const name = `review-${routine}`;
  return (
    <button
      type="button"
      name={name}
      onClick={() => onReview(routine, name)}
      className="text-primary relative min-h-6 rounded-sm text-left font-semibold break-words after:absolute after:inset-x-0 after:-inset-y-2.5 hover:underline"
    >
      {children}
    </button>
  );
}
