import { queryOptions, useQuery } from "@tanstack/react-query";
import { createTextRenderer, type RenderText } from "@wellkin/core";
import { TextProvider } from "@wellkin/core/web";
import { type ReactNode, useMemo } from "react";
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

const bundledOnly = createTextRenderer({ bundled: appCatalogue });

/** The live customizations as the one override text source over the bundled catalogue. */
function liveRenderer(items: readonly { key: string; wording: string }[]): RenderText {
  return createTextRenderer({
    bundled: appCatalogue,
    overrides: [
      {
        id: "system.content.live",
        messages: Object.fromEntries(items.map(({ key, wording }) => [key, wording])),
      },
    ],
    // The browser has no log sink: an invalid customization quietly renders its default wording.
    // Administrators review customizations in the Content Studio, not in users' consoles.
    warn: () => undefined,
  });
}

/**
 * Renders the app's text with the live customizations applied. Nothing renders until they have
 * loaded or failed, so the default wording never flashes before the published one; when they
 * can't load (content management dark or unreachable) the default wording applies.
 */
export function LiveTextProvider({ children }: { children: ReactNode }) {
  const live = useQuery(liveTextQuery());
  const render = useMemo(
    () => (live.data ? liveRenderer(live.data.items) : bundledOnly),
    [live.data],
  );
  if (live.isPending) return null;
  return <TextProvider render={render}>{children}</TextProvider>;
}
