import { useQuery } from "@tanstack/react-query";
import { FailedResult, useClient } from "@wellkin/client";
import { ErrorCode, LOCALE } from "@wellkin/core";
import { Button, DelayedSpinner, TextLink, useText } from "@wellkin/core/web";
import { Check, CircleAlert } from "lucide-react";
import { useId } from "react";
import { performanceFieldOf } from "../vocabulary/performance-fields.ts";
import { CopyExerciseButton } from "./copy-exercise.tsx";
import { AddDescription, ExerciseActions } from "./exercise-actions.tsx";
import { useEquipmentFit } from "./equipment-query.ts";
import { ReferenceImages } from "./exercise-references.tsx";
import { useExerciseScope } from "./exercise-scope.tsx";
import { ExerciseVariations } from "./exercise-variations.tsx";
import { type Exercise, exerciseQuery } from "./exercises-query.ts";
import { FavouriteStar } from "./favourite-toggle.tsx";
import { MusclesPanel } from "./muscle-figure.tsx";
import { PersonalTags } from "./personal-tags.tsx";
import { ReferenceLinks } from "./reference-links.tsx";
import { useRequirementText } from "./requirement-text.ts";
import { type TrainingText, useTrainingText } from "./training-text.ts";
import { UsedInRoutines } from "./used-in-routines.tsx";

/**
 * The exercise `id`, loaded on its own: a spinner while it loads, a failure with Try again, and a
 * plain message with the way to the library when there is no such exercise for the user.
 */
export function ExerciseDetail({ id }: { id: string }) {
  const say = useTrainingText();
  const text = useText();
  const { listPath } = useExerciseScope();
  const query = useQuery(exerciseQuery(useClient(), id));
  if (query.isSuccess) return <ExerciseView exercise={query.data} />;
  if (query.isError) {
    if (query.error instanceof FailedResult && query.error.failure.code === ErrorCode.NotFound) {
      return (
        <div className="flex flex-col items-start gap-2">
          <p>{say({ key: "modules.training.detail.notFound" })}</p>
          <TextLink to={listPath}>{say({ key: "modules.training.exercises" })}</TextLink>
        </div>
      );
    }
    return (
      <div role="alert" className="flex flex-wrap items-center gap-3">
        <CircleAlert aria-hidden className="text-error size-5" />
        <span>{say({ key: "modules.training.detail.loadFailed" })}</span>
        <Button variant="secondary" onClick={() => void query.refetch()}>
          {text({ key: "core.actions.tryAgain" })}
        </Button>
      </div>
    );
  }
  return <DelayedSpinner className="min-h-80" />;
}

/**
 * An exercise's page: its name with its favourite star beside it, and whose it is, with any other
 * names; beside them Make a copy, and for the user's own exercise Edit and Retire or Restore; what
 * it is and how to do it; then one information region: the muscle groups it works as its focal point, the facts that decide whether
 * it suits (activity and equipment) beside them, and the quieter metadata below; then its
 * variations and its references. Over system exercises, in the Training catalogue, an
 * administrator edits, retires and restores them, and what is the user's own is left out;
 * the system routines that use the exercise come last.
 */
export function ExerciseView({ exercise }: { exercise: Exercise }) {
  const say = useTrainingText();
  const requirement = useRequirementText();
  const id = useId();
  const others = new Intl.ListFormat(LOCALE, { type: "conjunction" });
  const scope = useExerciseScope();
  // What may be changed here: the user's own exercise, or in the Training catalogue a system one.
  const own = scope.changes(exercise);
  const byline: TrainingText =
    exercise.origin === "private"
      ? { key: "modules.training.detail.private" }
      : { key: "modules.training.detail.system" };
  return (
    <section aria-labelledby={`${id}-name`} className="flex max-w-4xl flex-col gap-8">
      <div className="flex flex-col gap-3">
        <div className="flex flex-wrap items-start justify-between gap-x-4 gap-y-2">
          <div className="flex min-w-0 flex-col">
            {/* The star belongs to the exercise, not its actions: just after the name, on its
                last line however it wraps. Outside the heading, which names the page. */}
            <div className="text-3xl">
              <h2 id={`${id}-name`} className="inline text-3xl break-words">
                {exercise.name}
              </h2>
              {!scope.system && (
                <span className="-my-1 ms-1 inline-block align-middle">
                  <FavouriteStar kind="exercise" item={exercise} />
                </span>
              )}
            </div>
            <p className="text-text-muted flex flex-wrap gap-x-2">
              <span>{say(byline)}</span>
              {exercise.alternateNames.length > 0 && (
                <>
                  <Separator />
                  <span>
                    {say({
                      key: "modules.training.detail.alsoCalled",
                      values: { names: others.format(exercise.alternateNames) },
                    })}
                  </span>
                </>
              )}
              {exercise.retiredAt !== null && (
                <>
                  <Separator />
                  <span className="font-semibold">
                    {say({ key: "modules.training.detail.retired" })}
                  </span>
                </>
              )}
            </p>
          </div>
          {/* Beside the name when there is room, as the accepted prototype (issue 241) placed them;
              below it when not. */}
          <div className="flex flex-wrap items-center gap-2">
            {!scope.system && <CopyExerciseButton exercise={exercise} />}
            {own && <ExerciseActions exercise={exercise} />}
          </div>
        </div>
        {own && exercise.retiredAt !== null && (
          <p className="text-text-muted">
            {say({
              key: scope.system
                ? "modules.training.administration.exercises.retiredNote"
                : "modules.training.detail.retiredNote",
            })}
          </p>
        )}
        {exercise.description !== null ? (
          <p className="max-w-prose text-lg">{exercise.description}</p>
        ) : (
          own && (
            <div>
              <AddDescription exercise={exercise} />
            </div>
          )
        )}
      </div>
      <div className="@container">
        <div className="card grid grid-cols-[minmax(0,1fr)] gap-6 p-5 @2xl:p-6">
          {/* Facts beside the figure and its legend, not pushed to the card's far edge. */}
          <div className="flex flex-col gap-6 @2xl:flex-row @2xl:items-center @2xl:gap-12">
            <MusclesPanel worked={exercise.muscleGroups} />
            <dl className="flex flex-col gap-4">
              <div>
                <dt className="text-text-muted text-sm">
                  {say({ key: "modules.training.detail.activity" })}
                </dt>
                <dd className="text-lg font-semibold">
                  {exercise.activityCategory?.name ??
                    say({ key: "modules.training.activity.unspecified" })}
                </dd>
              </div>
              <div>
                <dt className="text-text-muted text-sm">
                  {say({ key: "modules.training.detail.equipment" })}
                </dt>
                <dd className="text-lg font-semibold">
                  {requirement(exercise.equipmentRequirement)}
                </dd>
                {!scope.system && <FitLine exercise={exercise} />}
              </div>
            </dl>
          </div>
          <Metadata exercise={exercise} />
        </div>
      </div>
      {exercise.instructions.length > 0 && (
        <section aria-labelledby={`${id}-steps`} className="flex flex-col gap-2">
          <h3 id={`${id}-steps`} className="text-xl">
            {say({ key: "modules.training.detail.instructions" })}
          </h3>
          <ol className="flex max-w-prose list-decimal flex-col gap-2 pl-6">
            {exercise.instructions.map((step, index) => (
              // Steps are plain text with no ids, and two may read alike: their place is their identity.
              <li key={index}>{step}</li>
            ))}
          </ol>
        </section>
      )}
      {!scope.system && <ExerciseVariations exercise={exercise} />}
      <ReferenceLinks exercise={exercise}>
        <ReferenceImages exercise={exercise} />
      </ReferenceLinks>
      {scope.system && <UsedInRoutines exerciseId={exercise.id} />}
    </section>
  );
}

/** The "·" between parts of one line (COPY_VOICE.md); a screen reader reads the parts alone. */
function Separator() {
  return <span aria-hidden>·</span>;
}

/**
 * Whether the exercise fits the user's equipment, under its equipment: only when it needs some
 * and the user has listed theirs.
 */
function FitLine({ exercise }: { exercise: Exercise }) {
  const say = useTrainingText();
  const fit = useEquipmentFit(exercise.equipmentRequirement);
  if (fit === null) return null;
  return (
    <dd className="text-text-muted flex items-center gap-1 text-sm">
      {fit === "compatible" && <Check aria-hidden className="size-4" />}
      {say({
        key:
          fit === "compatible"
            ? "modules.training.fit.compatible"
            : "modules.training.fit.incompatible",
      })}
    </dd>
  );
}

/**
 * The quieter facts: family, how the movement works, what can be recorded for it, how its load is
 * recorded, and the user's own tags. Load recorded qualifies the load, not the movement,
 * so it follows Records as its own fact, as the editor asks it apart from Movement; it only
 * matters, so only shows, when load is recorded.
 */
function Metadata({ exercise }: { exercise: Exercise }) {
  const say = useTrainingText();
  const personal = !useExerciseScope().system;
  const list = new Intl.ListFormat(LOCALE, { type: "conjunction" });
  const records = exercise.performanceFields.flatMap(
    (field) => performanceFieldOf(field)?.name ?? [],
  );
  return (
    // Each fact goes under its label where the two don't fit side by side.
    <dl className="border-border grid grid-cols-[auto_1fr] gap-x-4 gap-y-1 border-t pt-4 text-sm @max-[15rem]:grid-cols-1">
      {exercise.family !== null && (
        <div className="contents">
          <dt className="text-text-muted">{say({ key: "modules.training.detail.family" })}</dt>
          <dd>{exercise.family.name}</dd>
        </div>
      )}
      <div className="contents">
        <dt className="text-text-muted">{say({ key: "modules.training.detail.movement" })}</dt>
        <dd>{say({ key: `modules.training.laterality.${exercise.laterality}` })}</dd>
      </div>
      {records.length > 0 && (
        <div className="contents">
          <dt className="text-text-muted">{say({ key: "modules.training.detail.records" })}</dt>
          <dd>{list.format(records)}</dd>
        </div>
      )}
      {exercise.loadBasis !== null && (
        <div className="contents">
          <dt className="text-text-muted">{say({ key: "modules.training.detail.loadBasis" })}</dt>
          <dd>{say({ key: `modules.training.loadBasis.${exercise.loadBasis}` })}</dd>
        </div>
      )}
      {personal && <PersonalTags kind="exercise" id={exercise.id} />}
    </dl>
  );
}
