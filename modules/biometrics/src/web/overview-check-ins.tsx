import { ButtonLink, useText } from "@wellkin/core/web";
import { Plus } from "lucide-react";
import { useId } from "react";
import { useBiometricsText } from "./biometrics-text.ts";
import { CheckInCard } from "./check-in-card.tsx";
import { type CheckIn, checkInName } from "./check-ins-query.ts";
import type { Measure } from "./display.ts";
import { NEW_CHECK_IN_PATH } from "./paths.ts";
import { useSheetLinks } from "./sheet-request.ts";

/**
 * Invites the user to their first check-in. The wording is time-neutral: a check-in is never due,
 * so nothing here says when, or that one was missed.
 */
export function CheckInInvitation({ checkIn }: { checkIn: CheckIn }) {
  const text = useText();
  const say = useBiometricsText();
  const name = checkInName(checkIn, text);
  const start = useSheetLinks()({ mode: "checkIn", checkIn: checkIn.id });
  const titleId = useId();
  return (
    <section
      aria-labelledby={titleId}
      className="surface-brand bg-brand-surface text-on-brand-surface flex flex-col items-start gap-3 rounded-xl p-6"
    >
      <h2 id={titleId} className="text-2xl">
        {say({ key: "modules.biometrics.overview.checkInTitle" })}
      </h2>
      <p>{say({ key: "modules.biometrics.overview.checkInIntro", values: { name } })}</p>
      <ButtonLink to={start} variant="secondary">
        {say({ key: "modules.biometrics.checkIns.startNamed", values: { name } })}
      </ButtonLink>
    </section>
  );
}

/** A card for each of the user's check-ins, in their order, each with its measures and Start. */
export function CheckInCards({
  checkIns,
  measures,
}: {
  checkIns: readonly CheckIn[];
  measures: readonly Measure[];
}) {
  const say = useBiometricsText();
  const sheetLink = useSheetLinks();
  const titleId = useId();
  return (
    <section aria-labelledby={titleId} className="flex flex-col gap-4">
      <h2 id={titleId} className="text-text-strong text-2xl">
        {say({ key: "modules.biometrics.overview.checkInsTitle" })}
      </h2>
      {checkIns.length === 0 ? (
        <div className="flex flex-col items-start gap-3">
          <p className="text-text-muted">
            {say({ key: "modules.biometrics.overview.noCheckIns" })}
          </p>
          <ButtonLink to={NEW_CHECK_IN_PATH} variant="secondary">
            <Plus aria-hidden className="size-5" />
            {say({ key: "modules.biometrics.checkIns.new" })}
          </ButtonLink>
        </div>
      ) : (
        <ul className="grid grid-cols-[repeat(auto-fill,minmax(min(100%,16rem),1fr))] gap-4">
          {checkIns.map((checkIn) => (
            <CheckInCard
              key={checkIn.id}
              checkIn={checkIn}
              measures={measures}
              renderActions={(name) => (
                <ButtonLink
                  to={sheetLink({ mode: "checkIn", checkIn: checkIn.id })}
                  className="mt-auto self-start"
                  aria-label={say({
                    key: "modules.biometrics.checkIns.startNamed",
                    values: { name },
                  })}
                >
                  {say({ key: "modules.biometrics.checkIns.start" })}
                </ButtonLink>
              )}
            />
          ))}
        </ul>
      )}
    </section>
  );
}
