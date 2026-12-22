import { useQuery } from "@tanstack/react-query";
import { useClient } from "@wellkin/client";
import { Button, FormField, Tag, useText } from "@wellkin/core/web";
import { Plus } from "lucide-react";
import { type FormEvent, type KeyboardEvent, useId, useRef, useState } from "react";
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
 * to take it off, and an action to put one on. The action opens a field in place, which suggests
 * the user's other tags and makes a new one from a new name; Escape or Cancel puts it away.
 * Tags are only ever the user's: the exercise itself never changes. Each change saves at once,
 * and is announced once kept; a kept tag puts the field away and focus back on the action.
 */
export function PersonalTags({ exercise }: { exercise: string }) {
  const say = useTrainingText();
  const text = useText();
  const id = useId();
  const opener = useRef<HTMLButtonElement>(null);
  const [adding, setAdding] = useState(false);
  const [draft, setDraft] = useState("");
  const [blank, setBlank] = useState(false);
  const [kept, setKept] = useState<KeptTagChange>();
  const tags = useQuery(personalTagsQuery(useClient()));
  const close = () => {
    setAdding(false);
    setDraft("");
    setBlank(false);
    // The action outlives the field, and after a removal it is the nearest place left.
    opener.current?.focus();
  };
  const { add, remove, pending } = usePersonalTagChanges(exercise, (change) => {
    setKept(change);
    // Also after a Retry from the toast, whose save didn't start here.
    if (change.change === "added") close();
  });
  if (!tags.isSuccess) return null;
  const on = tagsByExercise(tags.data.tags).get(exercise) ?? [];
  const others = tags.data.tags.filter((tag) => !on.some(({ id: onId }) => onId === tag.id));

  const submit = (event: FormEvent) => {
    event.preventDefault();
    if (pending) return;
    const name = draft.trim();
    setBlank(name === "");
    if (name !== "") add.mutate(name);
  };
  const escape = (event: KeyboardEvent) => {
    if (event.key !== "Escape") return;
    event.preventDefault();
    close();
  };
  const takeOff = (tag: TagItem) => {
    if (pending) return;
    // The button goes with its tag, so the add action keeps the user's place.
    remove.mutate(tag, { onSuccess: () => opener.current?.focus() });
  };
  const openLabel = say({ key: "modules.training.tags.open" });

  return (
    <div className="contents">
      <dt className="text-text-muted leading-6">{say({ key: "modules.training.tags" })}</dt>
      <dd className="flex flex-col gap-2">
        <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
          {on.length > 0 && (
            <ul className="contents">
              {on.map((tag) => (
                <li key={tag.id} className="flex">
                  <Tag
                    remove={{
                      label: {
                        key: "modules.training.tags.remove",
                        values: { name: tag.name },
                      } satisfies TrainingText,
                      onRemove: () => takeOff(tag),
                      unavailable: pending,
                    }}
                  >
                    {tag.name}
                  </Tag>
                </li>
              ))}
            </ul>
          )}
          {/* The 44px target reaches past the row, so the row stays a line of text high. */}
          <Button
            ref={opener}
            variant="link"
            aria-expanded={adding}
            aria-controls={adding ? `${id}-add` : undefined}
            aria-label={on.length > 0 ? openLabel : undefined}
            onClick={() => (adding ? close() : setAdding(true))}
            className={on.length > 0 ? "text-text -my-2.5 px-0" : "-my-2.5 gap-1 text-sm"}
          >
            <Plus aria-hidden className={on.length > 0 ? "size-5" : "size-4"} />
            {on.length === 0 && openLabel}
          </Button>
        </div>
        {adding && (
          <form
            id={`${id}-add`}
            onSubmit={submit}
            onKeyDown={escape}
            noValidate
            className="flex max-w-md flex-wrap items-start gap-2"
          >
            <FormField
              className="min-w-0 grow basis-56"
              label={{ key: "modules.training.tags.add" } satisfies TrainingText}
              labelInside
              // Opening the field is asking to type in it.
              autoFocus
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
            <Button variant="link" className="text-text" onClick={close}>
              {text({ key: "core.actions.cancel" })}
            </Button>
            <datalist id={`${id}-suggestions`}>
              {others.map((tag) => (
                <option key={tag.id} value={tag.name} />
              ))}
            </datalist>
          </form>
        )}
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
