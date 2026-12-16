import { useQuery } from "@tanstack/react-query";
import { FailedResult, useClient } from "@wellkin/client";
import { ErrorCode } from "@wellkin/core";
import { Availability, ModuleAvailability, type WebModuleFrame } from "@wellkin/core/web";
import type { ReactNode } from "react";
import { ACCOUNT_MODULE_ID } from "../account-terms.ts";
import { avatarQuery } from "./account-queries.ts";
import { Avatar } from "./avatar.tsx";

/**
 * Reports whether the module answers, from the avatar read the banner makes anyway: while it is
 * dark (`unavailable`), the frame hides its tab and user menu item. Any other failure leaves them
 * shown, where the page says what went wrong.
 */
function ReportsAvailability({ children }: { children: ReactNode }) {
  const avatar = useQuery(avatarQuery(useClient()));
  const dark =
    avatar.error instanceof FailedResult && avatar.error.failure.code === ErrorCode.Unavailable;
  const availability = avatar.isPending
    ? Availability.Checking
    : dark
      ? Availability.Dark
      : Availability.Available;
  return (
    <ModuleAvailability module={ACCOUNT_MODULE_ID} availability={availability}>
      {children}
    </ModuleAvailability>
  );
}

/** The user's avatar in the banner and the user menu, and whether the module answers. */
export const accountFrame: WebModuleFrame = { Provider: ReportsAvailability, Avatar };
