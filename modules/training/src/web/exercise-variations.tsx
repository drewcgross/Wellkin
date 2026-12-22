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
      <ul className="divide-border flex max-w-prose flex-col divide-y">
        {query.data.items.map((variation) => (
          <VariationRow key={variation.id} variation={variation} of={exercise} />
        ))}
      </ul>
    </section>
  );
}

/**
 * One variation: its name, Yours if it is the user's own, its equipment with a mark when it needs
 * equipment the user has, and its muscles beside the open exercise's, with its own favourite star
 * beside the link. What it records stays on its own page. The link keeps the address's query
 * and the history state, which hold the library's filters and search.
 */
function VariationRow({ variation, of }: { variation: Variation; of: Exercise }) {
  const say = useTrainingText();
  const requirement = useRequirementText();
  const { search, state } = useLocation();
  const muscles = variationMuscles(of, variation);
  const fits = useEquipmentFit(variation.equipmentRequirement) === "compatible";
  return (
    <li className="flex items-center gap-1">
      <Link
        to={{ pathname: exercisePath(variation.id), search }}
        state={state}
        className="text-text-muted hover:bg-accent-surface/50 hover:text-text flex min-w-0 flex-1 items-center justify-between gap-2 rounded-xl px-3 py-3 no-underline"
      >
        <span className="flex flex-col">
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
        <ChevronRight aria-hidden className="size-5 shrink-0" />
      </Link>
      <FavouriteStar exercise={variation} />
    </li>
  );
}
