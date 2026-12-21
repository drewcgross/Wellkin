import { useQuery } from "@tanstack/react-query";
import { useClient } from "@wellkin/client";
import {
  AdministrationActions,
  LeaveGuards,
  type OnRendered,
  type OwnerWording,
  OwnerWordingProvider,
  TextRecorder,
  useLeaveGuard,
} from "@wellkin/core/web";
import {
  createContext,
  type ReactNode,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { usePreview, versionWordingQuery } from "./preview.tsx";

/** The Administration menu action that opens the page editor dock over the current page. */
export const EDIT_PAGE_ACTION = "system.content.edit-page";

/** The owner whose pages are the Content Studio's: the dock isn't offered there. */
export const CONTENT_OWNER = "system.content";

/** The draft the dock edits: chosen or created by the administrator, never implied. */
export interface DockDraft {
  id: string;
  number: number;
  /** What the draft is for, as it was when chosen; none when it has no description. */
  description: string | null;
}

/** What the open dock edits: one owner, and once chosen, one of its drafts. */
export interface DockSession {
  owner: string;
  draft: DockDraft | null;
}

/**
 * Each key rendered since the dock opened, of every owner, with every text it rendered: the dock
 * lists its owner's on the page to edit and other owners' read-only.
 */
export type RenderedText = ReadonlyMap<string, ReadonlySet<string>>;

interface PageEditorState {
  session: DockSession | null;
  /** Binds the dock to `draft`; its wording then shows on the page. */
  choose: (draft: DockDraft | null) => void;
  /** Moves the dock to `owner`, staying on the page; it then needs one of that owner's drafts. */
  switchTo: (owner: string) => void;
  /** Closes the dock, asking first while an edit is unsaved. */
  close: () => void;
  /** The dock's editor reports whether it holds an edit not saved to the draft. */
  setUnsaved: (unsaved: boolean) => void;
  /** Read when the dock looks for its owner's content entries on the page. */
  rendered: () => RenderedText;
  /** Set while an unsaved edit holds up closing the dock or leaving the page. */
  pending: { proceed: () => void; stay: () => void } | null;
}

// A reload or closing the tab would lose an unsaved edit too; the browser asks in its own words.
const askBeforeUnload = (event: BeforeUnloadEvent) => event.preventDefault();

const PageEditorContext = createContext<PageEditorState | null>(null);

/** The page editor dock's state; only below `PageEditorProvider`. */
export function usePageEditor(): PageEditorState {
  const state = useContext(PageEditorContext);
  if (!state) throw new Error("usePageEditor needs a PageEditorProvider");
  return state;
}

/**
 * Holds the page editor dock around the whole frame. It offers Edit this page in the
 * Administration menu, except on the Content Studio's pages and during a preview. Once open, the
 * dock is bound to the page's owner: it stays open across that owner's pages and closes on
 * another owner's. Switched to another owner whose text the page shows, it stays open on the page
 * it switched on and on that owner's pages. While a draft is chosen, the owner's text renders with the draft's wording,
 * on this administrator's client only. An unsaved edit asks before the dock closes or the page
 * changes; an edit saved to the draft doesn't. It shares the router's one blocker with the page's
 * own guards, which sit inside it and so ask first (`LeaveGuards`).
 */
export function PageEditorProvider({
  pageOwner,
  children,
}: {
  pageOwner: string;
  children: ReactNode;
}) {
  const client = useClient();
  const { previewing } = usePreview();
  const [state, setState] = useState<{ session: DockSession | null; pageOwner: string }>({
    session: null,
    pageOwner,
  });
  // Follows the page owner while rendering rather than in an effect, so another owner's page
  // never renders with the dock's draft wording.
  let session = state.session;
  if (state.pageOwner !== pageOwner) {
    session = session?.owner === pageOwner ? session : null;
    setState({ session, pageOwner });
  }
  const [unsaved, setUnsaved] = useState(false);
  const [closing, setClosing] = useState(false);
  const blocker = useLeaveGuard(
    ({ currentLocation, nextLocation }) =>
      unsaved && currentLocation.pathname !== nextLocation.pathname,
  );
  useEffect(() => {
    if (!unsaved) return undefined;
    window.addEventListener("beforeunload", askBeforeUnload);
    return () => window.removeEventListener("beforeunload", askBeforeUnload);
  }, [unsaved]);

  const recorded = useRef(new Map<string, Set<string>>());
  // Written as text renders, not state: recording must not render the page again. The dock reads
  // it when it scans the page.
  const record = useCallback<OnRendered>((key, output) => {
    if (output.trim() === "") return;
    const outputs = recorded.current.get(key) ?? new Set<string>();
    outputs.add(output);
    recorded.current.set(key, outputs);
  }, []);

  const readRendered = useCallback(() => recorded.current, []);
  const shut = useCallback(() => {
    recorded.current = new Map();
    setUnsaved(false);
    setClosing(false);
    setState((current) => ({ ...current, session: null }));
  }, []);
  const open = useCallback(() => {
    recorded.current = new Map();
    setState((current) => ({ ...current, session: { owner: pageOwner, draft: null } }));
  }, [pageOwner]);
  const choose = useCallback(
    (draft: DockDraft | null) =>
      setState((current) => ({
        ...current,
        session: current.session && { ...current.session, draft },
      })),
    [],
  );
  const switchTo = useCallback(
    (owner: string) =>
      setState((current) => ({
        ...current,
        session: current.session && { owner, draft: null },
      })),
    [],
  );
  const close = useCallback(() => (unsaved ? setClosing(true) : shut()), [unsaved, shut]);

  let pending: PageEditorState["pending"] = null;
  if (closing) pending = { proceed: shut, stay: () => setClosing(false) };
  else if (blocker.state === "blocked") {
    pending = {
      proceed: () => {
        setUnsaved(false);
        blocker.proceed();
      },
      stay: () => blocker.reset(),
    };
  }

  const shown = previewing ? null : session;
  const value = useMemo<PageEditorState>(
    () => ({
      session: shown,
      choose,
      switchTo,
      close,
      setUnsaved,
      rendered: readRendered,
      pending,
    }),
    [shown, choose, switchTo, close, readRendered, pending],
  );
  const draft = shown?.draft ?? null;
  const wording = useQuery({
    ...versionWordingQuery(client, draft?.id ?? ""),
    enabled: draft !== null,
  });
  const replacing = useMemo<OwnerWording | null>(
    () =>
      shown && draft && wording.data
        ? {
            owner: shown.owner,
            wording: Object.fromEntries(wording.data.items.map((item) => [item.key, item.wording])),
          }
        : null,
    [shown, draft, wording.data],
  );
  const offered = pageOwner !== CONTENT_OWNER && previewing === null;
  const actions = useMemo(() => (offered ? { [EDIT_PAGE_ACTION]: open } : {}), [offered, open]);

  return (
    <PageEditorContext value={value}>
      <AdministrationActions actions={actions}>
        <OwnerWordingProvider replacing={replacing}>
          <TextRecorder onRendered={shown ? record : null}>
            {/* The page's guards sit inside the editor's, so a page's own unsaved form asks first. */}
            <LeaveGuards>{children}</LeaveGuards>
          </TextRecorder>
        </OwnerWordingProvider>
      </AdministrationActions>
    </PageEditorContext>
  );
}
