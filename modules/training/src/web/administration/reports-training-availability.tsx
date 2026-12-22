import { useQuery } from "@tanstack/react-query";
import { FailedResult, useClient } from "@wellkin/client";
import { ErrorCode } from "@wellkin/core";
import { Availability, ModuleAvailability } from "@wellkin/core/web";
import { type ReactNode, useState } from "react";
import { vocabulariesQuery } from "./vocabularies-query.ts";

/**
 * Reports whether Training answers, from the read the Training catalogue opens with, so the frame can
 * leave its Administration item out while Training is dark (ADR 0012). Any other failure counts as
 * available: the page says what went wrong.
 *
 * A failed read goes back to pending when it is fetched again, so the last answer stands until the
 * next one arrives, rather than the item flashing back while Training is asked again.
 */
export function ReportsTrainingAvailability({ children }: { children: ReactNode }) {
  const vocabularies = useQuery(vocabulariesQuery(useClient()));
  const [lastAnswer, setLastAnswer] = useState<Availability | null>(null);
  const answer = vocabularies.isPending
    ? null
    : vocabularies.error instanceof FailedResult &&
        vocabularies.error.failure.code === ErrorCode.Unavailable
      ? Availability.Dark
      : Availability.Available;
  if (answer !== null && answer !== lastAnswer) setLastAnswer(answer);
  return (
    <ModuleAvailability
      module="training"
      availability={answer ?? lastAnswer ?? Availability.Checking}
    >
      {children}
    </ModuleAvailability>
  );
}
