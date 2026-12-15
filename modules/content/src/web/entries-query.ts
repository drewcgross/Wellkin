import { queryOptions } from "@tanstack/react-query";
import { valueOf, type WellkinClient } from "@wellkin/client";
import type { PresentationType } from "@wellkin/core";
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
  /** What users see now: the live version's wording, or the default. */
  liveWording: string;
  parameters: readonly EntryParameter[];
  /** Where a key built at runtime shows; null for any other key. */
  runtimeDescription: string | null;
}

/** The version and every content entry of its owner. */
export const entriesQuery = (client: WellkinClient, version: string) =>
  queryOptions({
    queryKey: ["system.content.listEntries", { version }],
    queryFn: ({ signal }) =>
      valueOf(client.invoke("system.content.listEntries", { version }, { signal })),
  });
