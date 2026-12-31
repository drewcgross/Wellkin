import { TextLink } from "@wellkin/core/web";
import { CircleCheck, Info } from "lucide-react";
import { SavingEffect, savingEffect } from "../../../routine/group-status.ts";
import { useTrainingText } from "../../training-text.ts";
import { ADMINISTRATION_ROUTINES_PATH } from "../paths.ts";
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
}: {
  /** As last saved; null for a new group. */
  saved: Standing | null;
  draft: Standing;
  /** How many routines are in it, seen or not. */
  count: number;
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
          <div className="flex flex-wrap gap-x-5 @max-[600px]:mt-1.5">
            {/* Taken back by the margin, the links' height doesn't space the line out. */}
            {others.length === 0 ? (
              <TextLink to={`${ADMINISTRATION_ROUTINES_PATH}/${first.id}`} className="-my-2.5">
                {say({ key: "modules.training.administration.groups.status.review" })}
              </TextLink>
            ) : (
              draft.notReady.map(({ id, name }) => (
                <TextLink key={id} to={`${ADMINISTRATION_ROUTINES_PATH}/${id}`}>
                  {/* oxlint-disable-next-line wellkin/fixed-control-label -- the link's text is the name of the routine it opens */}
                  {name}
                </TextLink>
              ))
            )}
          </div>
        )}
      </div>
    </div>
  );
}
