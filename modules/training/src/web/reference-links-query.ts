import { type QueryClient, queryOptions } from "@tanstack/react-query";
import { type Capabilities, valueOf, type WellkinClient } from "@wellkin/client";
import type { FieldErrorMessages } from "@wellkin/core/web";
import { ReferenceLinkRule } from "../reference-links.ts";
import type { TrainingText } from "./training-text.ts";

/** A reference link as an exercise's page shows it. */
export type ReferenceLink =
  Capabilities["modules.training.listReferenceLinks"]["output"]["items"][number];

const KEY = "modules.training.listReferenceLinks";

export const referenceLinksQuery = (client: WellkinClient, exercise: string) =>
  queryOptions({
    queryKey: [KEY, exercise],
    queryFn: ({ signal }) => valueOf(client.invoke(KEY, { exercise }, { signal })),
  });

/** Refetches the links of every exercise loaded. */
export const invalidateReferenceLinks = (queryClient: QueryClient) =>
  queryClient.invalidateQueries({ queryKey: [KEY] });

/** What a link's own name is on screen: its label, else its address. */
export const linkName = (link: Pick<ReferenceLink, "url" | "label">) => link.label ?? link.url;

const hiddenCharacters: TrainingText = {
  key: "modules.training.references.error.hiddenCharacters",
};

/** The dialog's copy for each way a link's fields go wrong, in the browser or at the server. */
export const linkErrorMessages: FieldErrorMessages = {
  url: {
    [ReferenceLinkRule.Required]: { key: "modules.training.references.error.required" },
    [ReferenceLinkRule.Invalid]: { key: "modules.training.references.error.invalid" },
    [ReferenceLinkRule.NotHttps]: { key: "modules.training.references.error.notHttps" },
    [ReferenceLinkRule.NotAllowed]: { key: "modules.training.references.error.notAllowed" },
    [ReferenceLinkRule.LiveStream]: { key: "modules.training.references.error.liveStream" },
    [ReferenceLinkRule.NotVideo]: { key: "modules.training.references.error.notVideo" },
    too_big: { key: "modules.training.references.error.urlTooLong" },
    custom: hiddenCharacters,
  },
  label: {
    too_big: { key: "modules.training.references.error.labelTooLong" },
    custom: hiddenCharacters,
  },
  exercise: {
    [ReferenceLinkRule.TooMany]: { key: "modules.training.references.error.tooMany" },
  },
} satisfies Record<string, Record<string, TrainingText>>;
