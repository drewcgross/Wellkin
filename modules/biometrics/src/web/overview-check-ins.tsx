import {
  ButtonLink,
  DashboardCards,
  DashboardSection,
  TextLink,
  useOwnPrimaryAction,
  useStartTaskHere,
  useText,
} from "@wellkin/core/web";
import { ChevronRight, Plus } from "lucide-react";
import { useId } from "react";
import { Link } from "react-router";
import { type BiometricsText, useBiometricsText } from "./biometrics-text.ts";
import { type CheckIn, checkInDescription, checkInName } from "./check-ins-query.ts";
import { type Measurement, measurementName } from "./display.ts";
import { CHECK_INS_PATH, NEW_CHECK_IN_PATH } from "./paths.ts";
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
  const introId = useId();
  // Start check-in is the page's primary action, so the module's Record recedes beside it.
  useOwnPrimaryAction(true);
  return (
    <section
      aria-labelledby={titleId}
      className="bg-accent-surface border-accent-border flex flex-wrap items-center justify-between gap-4 rounded-2xl border p-6"
    >
      <div className="flex min-w-0 flex-1 basis-64 flex-col gap-1">
        <h2 id={titleId} className="text-2xl">
          {say({ key: "modules.biometrics.overview.checkInTitle" })}
        </h2>
        <p id={introId}>
          {say({ key: "modules.biometrics.overview.checkInIntro", values: { name } })}
        </p>
      </div>
      {/* The label stays fixed; the intro above names the check-in it starts. */}
      <ButtonLink to={start} aria-describedby={introId} className="shrink-0">
        {say({ key: "modules.biometrics.checkIns.start" })}
        <ChevronRight aria-hidden className="size-5" />
      </ButtonLink>
    </section>
  );
}

/**
 * A pill for each of the user's check-ins, in their order: its name over its measurements, the whole
 * pill starting it. The check-ins themselves are managed on their own tab.
 */
export function CheckInPills({
  checkIns,
  measurements,
}: {
  checkIns: readonly CheckIn[];
  measurements: readonly Measurement[];
}) {
  const say = useBiometricsText();
  const startHere = useStartTaskHere({
    key: "modules.biometrics.tabs.overview",
  } satisfies BiometricsText);
  return (
    <DashboardSection
      heading={{ key: "modules.biometrics.overview.checkInsTitle" } satisfies BiometricsText}
      link={
        <TextLink to={CHECK_INS_PATH} chevron>
          {say({ key: "modules.biometrics.overview.manageGroups" })}
        </TextLink>
      }
    >
      {checkIns.length === 0 ? (
        <div className="flex flex-col items-start gap-3">
          <p className="text-text-muted">
            {say({ key: "modules.biometrics.overview.noCheckIns" })}
          </p>
          <ButtonLink to={NEW_CHECK_IN_PATH} state={startHere} variant="secondary">
            <Plus aria-hidden className="size-5" />
            {say({ key: "modules.biometrics.checkIns.new" })}
          </ButtonLink>
        </div>
      ) : (
        <DashboardCards columns={3}>
          {checkIns.map((checkIn) => (
            <CheckInPill key={checkIn.id} checkIn={checkIn} measurements={measurements} />
          ))}
        </DashboardCards>
      )}
    </DashboardSection>
  );
}

/**
 * A check-in's pill: its name, then its description, or its measurements when it has none; the whole
 * pill starts it, so its accessible name is all it shows.
 */
function CheckInPill({
  checkIn,
  measurements,
}: {
  checkIn: CheckIn;
  measurements: readonly Measurement[];
}) {
  const text = useText();
  const say = useBiometricsText();
  const start = useSheetLinks()({ mode: "checkIn", checkIn: checkIn.id });
  const name = checkInName(checkIn, text);
  const description = checkInDescription(checkIn, text);
  const members = checkIn.members.flatMap((id) => {
    const measurement = measurements.find((known) => known.id === id);
    return measurement ? [text(measurementName(measurement))] : [];
  });
  return (
    <li>
      <Link
        to={start}
        className="card text-text hover:bg-selected/50 group flex h-full flex-col gap-1 px-4 py-3 no-underline"
      >
        <h3 className="text-text-strong text-lg">{name}</h3>
        <p className="text-text-muted group-hover:text-text text-sm">
          {description ??
            (members.length === 0
              ? say({ key: "modules.biometrics.checkIns.noMembers" })
              : members.join(", "))}
        </p>
      </Link>
    </li>
  );
}
