import { useQuery } from "@tanstack/react-query";
import { useClient } from "@wellkin/client";
import { Button, FormField } from "@wellkin/core/web";
import { X } from "lucide-react";
import { type FormEvent, useId, useRef, useState } from "react";
import { PERSONAL_TAG_NAME_MAX_LENGTH } from "../personal-tag-name.ts";
import {
  type KeptTagChange,
  personalTagsQuery,
  type TagItem,
  tagsByExercise,
  usePersonalTagChanges,
} from "./personal-tags-query.ts";
import { type TrainingText, useTrainingText } from "./training-text.ts";

/**
 * Your tags, a row of an exercise's quieter metadata: the user's own tags on it, each with a way
 * to take it off, and a field to put one on by typing its name, which suggests the user's other
 * tags and makes a new one from a new name. Tags are only ever the user's: the exercise itself
 * never changes. Each change saves at once, and is announced once kept.
 */
export function PersonalTags({ exercise }: { exercise: string }) {
  const say = useTrainingText();
  const id = useId();
  const field = useRef<HTMLInputElement>(null);
  const [draft, setDraft] = useState("");
  const [blank, setBlank] = useState(false);
  const [kept, setKept] = useState<KeptTagChange>();
  const tags = useQuery(personalTagsQuery(useClient()));
  const { add, remove, pending } = usePersonalTagChanges(exercise, setKept);
  if (!tags.isSuccess) return null;
  const on = tagsByExercise(tags.data.tags).get(exercise) ?? [];
  const others = tags.data.tags.filter((tag) => !on.some(({ id: onId }) => onId === tag.id));

  const submit = (event: FormEvent) => {
    event.preventDefault();
    if (pending) return;
    const name = draft.trim();
    setBlank(name === "");
    if (name !== "") add.mutate(name, { onSuccess: () => setDraft("") });
  };
  const takeOff = (tag: TagItem) => {
    if (pending) return;
    // The button goes with its tag, so the field keeps the user's place.
    remove.mutate(tag, { onSuccess: () => field.current?.focus() });
  };

  return (
    <div className="contents">
      <dt className="text-text-muted">{say({ key: "modules.training.tags" })}</dt>
      <dd className="flex flex-col gap-2">
        {on.length > 0 && (
          <ul className="flex flex-wrap gap-1">
            {on.map((tag) => (
              <li
                key={tag.id}
                className="bg-accent-surface text-text flex items-center rounded-full ps-3"
              >
                {tag.name}
                <button
                  type="button"
                  aria-label={say({
                    key: "modules.training.tags.remove",
                    values: { name: tag.name },
                  })}
                  aria-disabled={pending}
                  onClick={() => takeOff(tag)}
                  className="text-text-muted hover:text-text inline-flex min-h-11 min-w-11 items-center justify-center rounded-full"
                >
                  <X aria-hidden className="size-4" />
                </button>
              </li>
            ))}
          </ul>
        )}
        <form onSubmit={submit} noValidate className="max-w-xs">
          <FormField
            ref={field}
            label={{ key: "modules.training.tags.add" } satisfies TrainingText}
            labelInside
            list={`${id}-suggestions`}
            autoComplete="off"
            maxLength={PERSONAL_TAG_NAME_MAX_LENGTH}
            value={draft}
            onChange={(event) => {
              setDraft(event.target.value);
              setBlank(false);
            }}
            error={
              blank ? ({ key: "modules.training.tags.blank" } satisfies TrainingText) : undefined
            }
            action={
              <Button type="submit" variant="secondary" aria-disabled={pending}>
                {say({ key: "modules.training.tags.addAction" })}
              </Button>
            }
          />
          <datalist id={`${id}-suggestions`}>
            {others.map((tag) => (
              <option key={tag.id} value={tag.name} />
            ))}
          </datalist>
        </form>
        <p role="status" className="sr-only">
          {kept &&
            say({
              key:
                kept.change === "added"
                  ? "modules.training.tags.added"
                  : "modules.training.tags.removed",
              values: { name: kept.name },
            })}
        </p>
      </dd>
    </div>
  );
}
