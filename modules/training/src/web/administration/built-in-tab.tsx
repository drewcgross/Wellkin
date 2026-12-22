import { Identifier } from "@wellkin/core/web";
import { useId } from "react";
import { MUSCLE_GROUPS } from "../../vocabulary/muscle-groups.ts";
import { PERFORMANCE_FIELDS } from "../../vocabulary/performance-fields.ts";
import { type TrainingText, useTrainingText } from "../training-text.ts";

/**
 * The vocabularies that ship with releases, read-only: muscle groups, which the anatomy
 * illustration draws, and performance fields, whose recording behaviour is code. Each item's id
 * shows beside its name, retired ones marked.
 */
export function BuiltInTab() {
  const say = useTrainingText();
  return (
    <div className="flex max-w-3xl flex-col gap-6">
      <p className="text-text-muted">
        {say({ key: "modules.training.administration.builtIn.description" })}
      </p>
      <BuiltInList
        title={{ key: "modules.training.administration.builtIn.muscleGroups" }}
        items={MUSCLE_GROUPS}
      />
      <BuiltInList
        title={{ key: "modules.training.administration.builtIn.performanceFields" }}
        items={PERFORMANCE_FIELDS}
      />
    </div>
  );
}

function BuiltInList({
  title,
  items,
}: {
  title: TrainingText;
  items: readonly { id: string; name: string; retired: boolean }[];
}) {
  const say = useTrainingText();
  const headingId = useId();
  return (
    <section aria-labelledby={headingId} className="flex flex-col gap-3">
      <h2 id={headingId} className="text-2xl">
        {say(title)}
      </h2>
      <ul aria-labelledby={headingId} className="card flex flex-col px-4">
        {items.map((item) => (
          <li
            key={item.id}
            className="border-border flex items-center gap-3 border-b py-2 last:border-b-0"
          >
            <span className="flex min-w-0 flex-wrap items-baseline gap-x-2">
              <span className={item.retired ? "text-text-muted" : undefined}>{item.name}</span>
              <Identifier>{item.id}</Identifier>
            </span>
            {item.retired && (
              <span className="text-text-muted ms-auto text-sm font-semibold">
                {say({ key: "modules.training.administration.item.retired" })}
              </span>
            )}
          </li>
        ))}
      </ul>
    </section>
  );
}
