import { queryOptions, useQuery } from "@tanstack/react-query";
import { useClient, valueOf, type WellkinClient } from "@wellkin/client";
import { CORE_OWNER, ownerPagesPath } from "@wellkin/core";
import { type OwnerWording, OwnerWordingProvider } from "@wellkin/core/web";
import { createContext, type ReactNode, useCallback, useContext, useMemo, useState } from "react";
import { useNavigate } from "react-router";

/** The version an administrator previews, and whose wording it is. */
export interface PreviewTarget {
  owner: string;
  /** The version's id. */
  version: string;
}

interface PreviewState {
  previewing: PreviewTarget | null;
  /** Shows `target`'s owner's pages with its wording, until another owner's page or `end`. */
  start: (target: PreviewTarget) => void;
  end: () => void;
}

const PreviewContext = createContext<PreviewState>({
  previewing: null,
  start: () => undefined,
  end: () => undefined,
});

/** The preview in progress, and how to start or end one. */
export function usePreview(): PreviewState {
  return useContext(PreviewContext);
}

/** One version's customizations, as a preview replaces its owner's live wording with them. */
export const versionWordingQuery = (client: WellkinClient, version: string) =>
  queryOptions({
    queryKey: ["system.content.versionCustomizations", { version }],
    queryFn: ({ signal }) =>
      valueOf(client.invoke("system.content.versionCustomizations", { version }, { signal })),
  });

// A core preview persists app-wide; any other ends on the first page of another owner.
const covers = (target: PreviewTarget, pageOwner: string) =>
  target.owner === CORE_OWNER || target.owner === pageOwner;

/**
 * Holds the preview around the whole frame. While one runs, every page renders its owner's
 * wording from the previewed version and every other owner's as it is live. Only this
 * administrator's client changes: nothing about the version reaches anyone else.
 */
export function PreviewProvider({
  pageOwner,
  children,
}: {
  pageOwner: string;
  children: ReactNode;
}) {
  const client = useClient();
  const navigate = useNavigate();
  const [state, setState] = useState<{ target: PreviewTarget | null; pageOwner: string }>({
    target: null,
    pageOwner,
  });
  // Follows the page owner while rendering rather than in an effect, so a page of another owner
  // never renders with the preview's wording.
  let target = state.target;
  if (state.pageOwner !== pageOwner) {
    target = target && covers(target, pageOwner) ? target : null;
    setState({ target, pageOwner });
  }
  const start = useCallback(
    (next: PreviewTarget) => {
      setState((current) => ({ ...current, target: next }));
      if (next.owner !== pageOwner) void navigate(ownerPagesPath(next.owner));
    },
    [navigate, pageOwner],
  );
  const end = useCallback(() => setState((current) => ({ ...current, target: null })), []);
  const value = useMemo(() => ({ previewing: target, start, end }), [target, start, end]);
  const wording = useQuery({
    ...versionWordingQuery(client, target?.version ?? ""),
    enabled: target !== null,
  });
  const replacing = useMemo<OwnerWording | null>(
    () =>
      target && wording.data
        ? {
            owner: target.owner,
            wording: Object.fromEntries(wording.data.items.map((item) => [item.key, item.wording])),
          }
        : null,
    [target, wording.data],
  );
  return (
    <PreviewContext value={value}>
      <OwnerWordingProvider replacing={replacing}>{children}</OwnerWordingProvider>
    </PreviewContext>
  );
}
