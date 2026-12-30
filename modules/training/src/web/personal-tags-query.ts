import { queryOptions, useMutation, useQueryClient } from "@tanstack/react-query";
import {
  type Capabilities,
  FailedResult,
  useClient,
  valueOf,
  type WellkinClient,
} from "@wellkin/client";
import { ErrorCode } from "@wellkin/core";
import { errorToastText, toast } from "@wellkin/core/web";
import type { TrainingText } from "./training-text.ts";

export type PersonalTags = Capabilities["modules.training.listPersonalTags"]["output"];
export type PersonalTag = PersonalTags["tags"][number];

const PERSONAL_TAGS_KEY = ["modules.training.listPersonalTags"];

/** The user's personal tags, by name, each with the exercises it is on. */
export const personalTagsQuery = (client: WellkinClient) =>
  queryOptions({
    queryKey: PERSONAL_TAGS_KEY,
    queryFn: ({ signal }) =>
      valueOf(client.invoke("modules.training.listPersonalTags", {}, { signal })),
  });

/** A tag as an exercise shows it: its id and name. */
export interface TagItem {
  id: string;
  name: string;
}

/** The tags on each exercise, by the exercise's id, in the tags' order (by name). */
export function tagsByExercise(tags: readonly PersonalTag[]): ReadonlyMap<string, TagItem[]> {
  const byExercise = new Map<string, TagItem[]>();
  for (const { id, name, exercises } of tags) {
    for (const exercise of exercises) {
      byExercise.set(exercise, [...(byExercise.get(exercise) ?? []), { id, name }]);
    }
  }
  return byExercise;
}

/** `exercises`, each with the user's tags on it: what the tag facet and the detail read. */
export function withPersonalTags<T extends { id: string }>(
  exercises: readonly T[],
  tags: readonly PersonalTag[],
): (T & { personalTags: TagItem[] })[] {
  const byExercise = tagsByExercise(tags);
  return exercises.map((exercise) => ({
    ...exercise,
    personalTags: byExercise.get(exercise.id) ?? [],
  }));
}

/** Says a change failed, offering `retry` unless trying again can't help. */
function failed(error: Error, retry: () => void) {
  const code = error instanceof FailedResult ? error.failure.code : ErrorCode.Internal;
  // A blank name never reaches Wellkin, so the only rule left to break is the most tags.
  if (code === ErrorCode.RuleViolation) {
    toast.error({ key: "modules.training.tags.tooMany" } satisfies TrainingText);
    return;
  }
  toast.error(errorToastText(code), { action: { kind: "retry", run: retry } });
}

/** What a tag change did, to announce once Wellkin has kept it. */
export type KeptTagChange = { change: "added" | "removed"; name: string };

/**
 * Putting the user's tags on `exercise` and taking them off. A change shows once Wellkin has
 * kept it and the tags are read again; a failure leaves them as they were and says so, offering
 * Retry. `onKept` hears each kept change.
 */
export function usePersonalTagChanges(exercise: string, onKept: (kept: KeptTagChange) => void) {
  const client = useClient();
  const queryClient = useQueryClient();
  const reread = () => queryClient.invalidateQueries({ queryKey: PERSONAL_TAGS_KEY });
  const add = useMutation({
    mutationFn: async (name: string) => {
      const result = await client.invoke("modules.training.addPersonalTag", { exercise, name });
      if (!result.ok) throw new FailedResult(result.error);
      return result.value.tag;
    },
    onSuccess: async (tag) => {
      await reread();
      onKept({ change: "added", name: tag.name });
    },
    onError: (error, name) => failed(error, () => add.mutate(name)),
  });
  const remove = useMutation({
    mutationFn: async (tag: TagItem) => {
      const result = await client.invoke("modules.training.removePersonalTag", {
        exercise,
        tag: tag.id,
      });
      if (!result.ok) throw new FailedResult(result.error);
      return tag;
    },
    onSuccess: async (tag) => {
      await reread();
      onKept({ change: "removed", name: tag.name });
    },
    onError: (error, tag) => failed(error, () => remove.mutate(tag)),
  });
  return { add, remove, pending: add.isPending || remove.isPending };
}
