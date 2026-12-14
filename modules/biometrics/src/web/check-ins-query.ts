import { queryOptions } from "@tanstack/react-query";
import { type Capabilities, valueOf, type WellkinClient } from "@wellkin/client";
import type { RenderText } from "@wellkin/core";
import { MAX_CHECK_INS } from "../limits.ts";
import { useSetCommand } from "./set-command.ts";

export type CheckIn = Capabilities["modules.biometrics.listCheckIns"]["output"]["items"][number];

export const CHECK_INS_KEY = "modules.biometrics.listCheckIns";

export const checkInsQuery = (client: WellkinClient) =>
  queryOptions({
    queryKey: [CHECK_INS_KEY],
    queryFn: ({ signal }) => valueOf(client.invoke(CHECK_INS_KEY, {}, { signal })),
  });

/** A check-in's name: the user's own, or a provided check-in's in the user's language. */
export const checkInName = (checkIn: CheckIn, text: RenderText): string =>
  checkIn.name ?? (checkIn.nameKey === null ? "" : text({ key: checkIn.nameKey }));

/**
 * A check-in's description: the user's own, or a provided check-in's default in the user's
 * language; null when it has none, so its measurements are shown instead.
 */
export const checkInDescription = (checkIn: CheckIn, text: RenderText): string | null =>
  checkIn.description ??
  (checkIn.descriptionKey === null ? null : text({ key: checkIn.descriptionKey }));

type CheckInCommand =
  | "modules.biometrics.createCheckIn"
  | "modules.biometrics.editCheckIn"
  | "modules.biometrics.reorderCheckIns"
  | "modules.biometrics.deleteCheckIn";

/** A check-in command that refreshes the check-ins once it settles; see `useSetCommand`. */
export const useCheckInCommand = <C extends CheckInCommand>(
  command: C,
  onDone?: (value: Capabilities[C]["output"]) => void,
) =>
  useSetCommand(
    {
      listKey: CHECK_INS_KEY,
      limitReached: {
        key: "modules.biometrics.checkIns.tooMany",
        values: { limit: String(MAX_CHECK_INS) },
      },
    },
    command,
    onDone,
  );
