import { QueryClient } from "@tanstack/react-query";
import { createClient } from "@wellkin/client";
import { expect, test } from "vitest";
import { exercisesQuery, invalidateExercises } from "./exercises-query.ts";
import { routineQuery, routinesQuery } from "./routines/routines-query.ts";

test("a changed exercise is read again where a routine shows it, not only in the library", async () => {
  const client = createClient();
  const queryClient = new QueryClient();
  const reads = [exercisesQuery(client), routinesQuery(client), routineQuery(client, "leg-day")];
  for (const { queryKey } of reads) queryClient.setQueryData(queryKey as unknown[], {});
  await invalidateExercises(queryClient);
  expect(
    reads.map(({ queryKey }) => queryClient.getQueryState(queryKey as unknown[])?.isInvalidated),
  ).toEqual([true, true, true]);
});
