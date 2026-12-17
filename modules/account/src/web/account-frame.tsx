import { useQuery } from "@tanstack/react-query";
import { FailedResult, useClient } from "@wellkin/client";
import { ErrorCode } from "@wellkin/core";
import { Availability, ModuleAvailability, type WebModuleFrame } from "@wellkin/core/web";
import { type ReactNode, useState } from "react";
import { ACCOUNT_MODULE_ID } from "../account-terms.ts";
import { avatarQuery } from "./account-queries.ts";
import { Avatar } from "./avatar.tsx";

/**
 * Reports whether the module answers, from the avatar read the banner makes anyway: while it is
 * dark (`unavailable`), the frame hides its tab and user menu item. Any other failure leaves them
 * shown, where the page says what went wrong.
 *
 * A failed read goes back to pending when it is fetched again (a new reader mounting retries it),
 * so the last answer stands until the next one arrives: otherwise a dark module's tab and menu item
 * would flash back while it is asked again.
 */
function ReportsAvailability({ children }: { children: ReactNode }) {
  const avatar = useQuery(avatarQuery(useClient()));
  const [lastAnswer, setLastAnswer] = useState<Availability | null>(null);
  const answer = avatar.isPending
    ? null
    : avatar.error instanceof FailedResult && avatar.error.failure.code === ErrorCode.Unavailable
      ? Availability.Dark
      : Availability.Available;
  if (answer !== null && answer !== lastAnswer) setLastAnswer(answer);
  const availability = answer ?? lastAnswer ?? Availability.Checking;
  return (
    <ModuleAvailability module={ACCOUNT_MODULE_ID} availability={availability}>
      {children}
    </ModuleAvailability>
  );
}

/** The user's avatar in the banner and the user menu, and whether the module answers. */
export const accountFrame: WebModuleFrame = { Provider: ReportsAvailability, Avatar };
