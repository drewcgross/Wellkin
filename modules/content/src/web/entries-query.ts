import { queryOptions } from "@tanstack/react-query";
import { valueOf, type WellkinClient } from "@wellkin/client";
import type { DialogPart, NotificationKind, PresentationType } from "@wellkin/core";
import type { EntryParameter } from "../wording.ts";

/** One content entry as a version presents it. */
export interface Entry {
  key: string;
  group: string;
  presentation: PresentationType;
  defaultWording: string;
  /** The version's wording: its customization, or the default. */
  wording: string;
  customized: boolean;
  /** The customization no longer fits the entry, so its default wording applies. */
  invalid: boolean;
  /** What users see now: the live version's wording, or the default. */
  liveWording: string;
  parameters: readonly EntryParameter[];
  /** Where a key built at runtime shows; null for any other key. */
  runtimeDescription: string | null;
  /** For a dialog entry, its dialog group and the part it supplies there; null for any other. */
  dialog: { group: string; part: DialogPart } | null;
  /** For a notification, whether it shows as a success or an error; null for any other. */
  notification: { kind: NotificationKind } | null;
}

/** A customization of a key no longer in its owner's catalogue: kept, but used nowhere. */
export interface UnusedCustomization {
  key: string;
  wording: string;
}

/** The version, every content entry of its owner, and its customizations no longer used. */
export const entriesQuery = (client: WellkinClient, version: string) =>
  queryOptions({
    queryKey: ["system.content.listEntries", { version }],
    queryFn: ({ signal }) =>
      valueOf(client.invoke("system.content.listEntries", { version }, { signal })),
  });
