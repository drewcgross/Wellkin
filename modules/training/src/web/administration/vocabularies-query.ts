import { type QueryClient, queryOptions } from "@tanstack/react-query";
import { type Capabilities, FailedResult, valueOf, type WellkinClient } from "@wellkin/client";
import { ErrorCode } from "@wellkin/core";

/** Every administrator-maintained vocabulary, retired items included. */
export type Vocabularies = Capabilities["modules.training.listVocabularies"]["output"];
/** A vocabulary item as administrators see it. */
export type VocabularyItem = Vocabularies["equipment"][number];
/** Which vocabulary an item belongs to, as the capabilities name it. */
export type Vocabulary =
  Capabilities["modules.training.createVocabularyItem"]["input"]["vocabulary"];

/** Answers asking again won't change: not an administrator, or Training is dark. */
const SETTLED: readonly string[] = [ErrorCode.Forbidden, ErrorCode.Unavailable];

/**
 * The vocabularies, retried once on a failure that might pass: a refusal or a dark module shows
 * the page-not-found state, or hides the menu item, at once.
 */
export const vocabulariesQuery = (client: WellkinClient) =>
  queryOptions({
    queryKey: ["modules.training.listVocabularies"],
    queryFn: ({ signal }) =>
      valueOf(client.invoke("modules.training.listVocabularies", {}, { signal })),
    retry: (failures, error) =>
      failures < 1 && !(error instanceof FailedResult && SETTLED.includes(error.failure.code)),
  });

/**
 * After a vocabulary item changes: the vocabularies, and every exercise read, which carry the
 * items' names and whether they are retired.
 */
export async function invalidateVocabularies(queryClient: QueryClient): Promise<void> {
  await Promise.all(
    [
      "modules.training.listVocabularies",
      "modules.training.listExercises",
      "modules.training.listSystemExercises",
      "modules.training.getExercise",
    ].map((key) => queryClient.invalidateQueries({ queryKey: [key] })),
  );
}
