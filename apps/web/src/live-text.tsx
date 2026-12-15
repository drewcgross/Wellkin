import { queryOptions, useQuery } from "@tanstack/react-query";
import {
  createTextRenderer,
  type RenderText,
  replaceOwnerWording,
  type Wording,
} from "@wellkin/core";
import { TextProvider } from "@wellkin/core/web";
import { type ReactNode, useCallback, useMemo } from "react";
import { appCatalogue } from "../modules.ts";
import { client, valueOf } from "./api.ts";

/**
 * The published wording, loaded once at startup (ADR 0010): users see a publish on their next
 * load. Keyed by its capability id, so the Content Studio refetches it after publishing and an
 * administrator sees their own publish at once.
 */
export const liveTextQuery = () =>
  queryOptions({
    queryKey: ["system.content.liveCustomizations"],
    queryFn: ({ signal }) =>
      valueOf(client.invoke("system.content.liveCustomizations", {}, { signal })),
    staleTime: Number.POSITIVE_INFINITY,
    // Without it the app still works on its default wording, so don't hold the first page back.
    retry: false,
  });

/** `messages` (the live customizations, or a preview's) as the one override text source. */
function liveRenderer(messages: Wording): RenderText {
  return createTextRenderer({
    bundled: appCatalogue,
    overrides: [{ id: "system.content.live", messages }],
    // The browser has no log sink: an invalid customization quietly renders its default wording.
    // Administrators review customizations in the Content Studio, not in users' consoles.
    warn: () => undefined,
  });
}

const NONE: Wording = {};

/**
 * Renders the app's text with the live customizations applied. Nothing renders until they have
 * loaded or failed, so the default wording never flashes before the published one; when they
 * can't load (content management dark or unreachable) the default wording applies.
 */
export function LiveTextProvider({ children }: { children: ReactNode }) {
  const live = useQuery(liveTextQuery());
  const messages = useMemo(
    () =>
      live.data
        ? Object.fromEntries(live.data.items.map(({ key, wording }) => [key, wording]))
        : NONE,
    [live.data],
  );
  // Without live customizations (failed to load), `messages` is empty: the default wording.
  const render = useMemo(() => liveRenderer(messages), [messages]);
  // Preview on an administrator's client: one owner's live wording swapped for a version's.
  const withOwnerWording = useCallback(
    (owner: string, wording: Wording) =>
      liveRenderer(replaceOwnerWording(messages, owner, wording)),
    [messages],
  );
  if (live.isPending) return null;
  return (
    <TextProvider render={render} withOwnerWording={withOwnerWording}>
      {children}
    </TextProvider>
  );
}
