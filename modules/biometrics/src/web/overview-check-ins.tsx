import type { DescriptorOf } from "@wellkin/core";
import { ButtonLink, useText } from "@wellkin/core/web";
import { Plus } from "lucide-react";
import type { BiometricsMessages } from "../../messages.ts";
import { type CheckIn, checkInName } from "./check-ins-query.ts";
import { type Measure, measureName } from "./display.ts";
import { NEW_CHECK_IN_PATH } from "./paths.ts";
import { useSheetLink, useSheetLinks } from "./sheet-request.ts";

type BiometricsText = DescriptorOf<BiometricsMessages>;

/**
 * Invites the user to their first check-in. The wording is time-neutral: a check-in is never due,
 * so nothing here says when, or that one was missed.
 */
export function CheckInInvitation({ checkIn }: { checkIn: CheckIn }) {
  const text = useText();
  const say = (descriptor: BiometricsText) => text(descriptor);
  const name = checkInName(checkIn, text);
  const start = useSheetLink({ mode: "checkIn", checkIn: checkIn.id });
  return (
    <section
      aria-labelledby="check-in-invitation"
      className="surface-brand bg-brand-surface text-on-brand-surface flex flex-col items-start gap-3 rounded-xl p-6"
    >
      <h2 id="check-in-invitation" className="text-2xl">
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
  const text = useText();
  const say = (descriptor: BiometricsText) => text(descriptor);
  const sheetLink = useSheetLinks();
  return (
    <section aria-labelledby="overview-check-ins" className="flex flex-col gap-4">
      <h2 id="overview-check-ins" className="text-text-strong text-2xl">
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
          {checkIns.map((checkIn) => {
            const name = checkInName(checkIn, text);
            const members = checkIn.members.flatMap((id) => {
              const measure = measures.find((known) => known.id === id);
              return measure ? [text(measureName(measure))] : [];
            });
            return (
              <li
                key={checkIn.id}
                className="border-border bg-surface flex flex-col gap-3 rounded-xl border p-4"
              >
                <h3 className="text-text-strong text-xl">{name}</h3>
                {members.length === 0 ? (
                  <p className="text-text-muted">
                    {say({ key: "modules.biometrics.checkIns.noMembers" })}
                  </p>
                ) : (
                  <ul
                    aria-label={say({
                      key: "modules.biometrics.checkIns.membersOf",
                      values: { name },
                    })}
                    className="flex flex-wrap gap-2"
                  >
                    {members.map((member) => (
                      <li key={member} className="bg-selected/50 rounded-full px-3 py-1 text-sm">
                        {member}
                      </li>
                    ))}
                  </ul>
                )}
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
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}
