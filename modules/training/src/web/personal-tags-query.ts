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
import { type ItemKind, LISTED_AS } from "./item-kind.ts";
import type { TrainingText } from "./training-text.ts";

export type PersonalTags = Capabilities["modules.training.listPersonalTags"]["output"];
export type PersonalTag = PersonalTags["tags"][number];

const PERSONAL_TAGS_KEY = ["modules.training.listPersonalTags"];

/** The user's personal tags, by name, each with the exercises and routines it is on. */
export const personalTagsQuery = (client: WellkinClient) =>
  queryOptions({
    queryKey: PERSONAL_TAGS_KEY,
    queryFn: ({ signal }) =>
      valueOf(client.invoke("modules.training.listPersonalTags", {}, { signal })),
  });

/** A tag as an exercise or a routine shows it: its id and name. */
export interface TagItem {
  id: string;
  name: string;
}

/** The tags on each item of `kind`, one set of tags serving both, by its id, in the tags' order (by name). */
export function tagsById(
  tags: readonly PersonalTag[],
  kind: ItemKind,
): ReadonlyMap<string, TagItem[]> {
  const byId = new Map<string, TagItem[]>();
  for (const { id, name, ...on } of tags) {
    for (const item of on[LISTED_AS[kind]])
      byId.set(item, [...(byId.get(item) ?? []), { id, name }]);
  }
  return byId;
}

/** `items`, each with the user's tags on it: what the tag facets read. */
export function withPersonalTags<T extends { id: string }>(
  items: readonly T[],
  tags: readonly PersonalTag[],
  kind: ItemKind,
): (T & { personalTags: TagItem[] })[] {
  const byId = tagsById(tags, kind);
  return items.map((item) => ({ ...item, personalTags: byId.get(item.id) ?? [] }));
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

/** How a tag goes on each kind of thing and comes off it. */
const CHANGES = {
  exercise: {
    add: (client: WellkinClient, exercise: string, name: string) =>
      client.invoke("modules.training.addPersonalTag", { exercise, name }),
    remove: (client: WellkinClient, exercise: string, tag: string) =>
      client.invoke("modules.training.removePersonalTag", { exercise, tag }),
  },
  routine: {
    add: (client: WellkinClient, routine: string, name: string) =>
      client.invoke("modules.training.addRoutinePersonalTag", { routine, name }),
    remove: (client: WellkinClient, routine: string, tag: string) =>
      client.invoke("modules.training.removeRoutinePersonalTag", { routine, tag }),
  },
} as const satisfies Record<ItemKind, unknown>;

/**
 * Putting the user's tags on the exercise or routine `id` and taking them off. A change shows once Wellkin has
 * kept it and the tags are read again; a failure leaves them as they were and says so, offering
 * Retry. `onKept` hears each kept change.
 */
export function usePersonalTagChanges(
  kind: ItemKind,
  id: string,
  onKept: (kept: KeptTagChange) => void,
) {
  const client = useClient();
  const queryClient = useQueryClient();
  const reread = () => queryClient.invalidateQueries({ queryKey: PERSONAL_TAGS_KEY });
  const add = useMutation({
    mutationFn: async (name: string) => {
      const result = await CHANGES[kind].add(client, id, name);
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
      const result = await CHANGES[kind].remove(client, id, tag.id);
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
