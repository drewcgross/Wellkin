import { useQuery } from "@tanstack/react-query";
import { useClient } from "@wellkin/client";
import { Button, useText } from "@wellkin/core/web";
import { Check, ChevronRight, CircleAlert } from "lucide-react";
import { useId } from "react";
import { Link, useLocation } from "react-router";
import { useEquipmentFit } from "./equipment-query.ts";
import { type Exercise, type Variation, variationsQuery } from "./exercises-query.ts";
import { FavouriteStar } from "./favourite-toggle.tsx";
import { exercisePath } from "./paths.ts";
import { useRequirementText } from "./requirement-text.ts";
import { useTrainingText } from "./training-text.ts";
import { variationMuscles } from "./variation-muscles.ts";

/**
 * The open exercise's variations, named by its family ("Push-up variations"): the family's other
 * exercises the user may see, each with what tells them apart (equipment, and the muscles it
 * mainly works when they differ). Left out when the exercise has no family or is alone in it.
 * Opening one keeps the library as the user left it.
 */
export function ExerciseVariations({ exercise }: { exercise: Exercise }) {
  const say = useTrainingText();
  const text = useText();
  const id = useId();
  const family = exercise.family;
  const query = useQuery({
    ...variationsQuery(useClient(), exercise.id),
    enabled: family !== null,
  });
  if (family === null) return null;
  if (query.isError) {
    return (
      <div role="alert" className="flex flex-wrap items-center gap-3">
        <CircleAlert aria-hidden className="text-error size-5" />
        <span>{say({ key: "modules.training.variations.loadFailed" })}</span>
        <Button variant="secondary" onClick={() => void query.refetch()}>
          {text({ key: "core.actions.tryAgain" })}
        </Button>
      </div>
    );
  }
  if (!query.isSuccess || query.data.items.length === 0) return null;
  return (
    <section aria-labelledby={`${id}-variations`} className="flex flex-col gap-2">
      <h3 id={`${id}-variations`} className="text-xl">
        {say({ key: "modules.training.variations.title", values: { family: family.name } })}
      </h3>
      <ul className="card divide-border flex max-w-prose flex-col divide-y overflow-hidden">
        {query.data.items.map((variation) => (
          <VariationRow key={variation.id} variation={variation} of={exercise} />
        ))}
      </ul>
    </section>
  );
}

/**
 * One variation, in two areas, each with its own hover, pressed and focus. The link: its name,
 * Yours if it is the user's own, its equipment with a mark when it needs equipment the user has,
 * and its muscles beside the open exercise's, with the chevron at its end, so the whole area
 * reads as the way in. Then its favourite star, set apart by a divider and as tall as the row,
 * which only marks it. What it records stays on its own page. The link keeps the address's query
 * and the history state, which hold the library's filters and search. The muted text turns full
 * strength on the tint, which leaves it short of 4.5:1.
 */
function VariationRow({ variation, of }: { variation: Variation; of: Exercise }) {
  const say = useTrainingText();
  const requirement = useRequirementText();
  const { search, state } = useLocation();
  const muscles = variationMuscles(of, variation);
  const fits = useEquipmentFit(variation.equipmentRequirement) === "compatible";
  return (
    <li className="flex items-stretch">
      <Link
        to={{ pathname: exercisePath(variation.id), search }}
        state={state}
        className="text-text-muted hover:text-text active:text-text hover:bg-selected/50 active:bg-selected flex min-w-0 flex-1 items-center gap-3 px-4 py-3 no-underline focus-visible:-outline-offset-2"
      >
        <span className="flex min-w-0 flex-1 flex-col">
          <span className="text-text-strong font-medium">{variation.name}</span>
          <span className="flex flex-wrap gap-x-2 text-sm">
            <span>{requirement(variation.equipmentRequirement)}</span>
            {fits && (
              <span className="flex items-center gap-1">
                <Check aria-hidden className="size-4" />
                {say({ key: "modules.training.fit.compatible" })}
              </span>
            )}
            {variation.origin === "private" && (
              <span className="font-semibold">
                {say({ key: "modules.training.catalogue.yours" })}
              </span>
            )}
          </span>
          {muscles !== null && <span className="text-sm">{say(muscles)}</span>}
        </span>
        <ChevronRight aria-hidden className="text-primary size-5 shrink-0" />
      </Link>
      <FavouriteStar kind="exercise" item={variation} apart />
    </li>
  );
}
