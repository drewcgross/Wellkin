import { QueryClient, QueryClientProvider, useQuery } from "@tanstack/react-query";
import { DEV_USER_STORAGE_KEY } from "@wellkin/core";
import { DEV_USERS_PATH, type DevUser, devUsersSchema } from "@wellkin/core/dev";
import { useClock } from "@wellkin/core/web";
import { type KeyboardEvent, type ReactNode, useEffect, useId, useRef, useState } from "react";
import { DEV_TOOLS_MARKER } from "../marker.ts";
import { ReportTab } from "./report-tab.tsx";
import { installRuntimeEvidence, type RuntimeEvidenceBuffer } from "./runtime-evidence.ts";

export interface DevToolsProps {
  /** The app's cache: switching users clears it, so no data crosses from one persona to another. */
  queryClient: QueryClient;
  /** The app's navigation; switching users returns Home. */
  navigate: (to: string) => unknown;
  /** The app, rendered once a user is selected and remounted on every switch. */
  children: ReactNode;
}

/**
 * The DEV toolbar (issue #21, "Toolbar"): a dashed-amber DEV pill, bottom-right, opening a panel
 * with two tabs: Users, the persona switcher, and Report, which files a Finding as a GitHub issue.
 * Dev only; the SPA wraps itself in it behind `import.meta.env.DEV`.
 */
export function DevTools(props: DevToolsProps) {
  // Its own cache, so clearing the app's never drops the persona list.
  const [toolbarQueries] = useState(
    () => new QueryClient({ defaultOptions: { queries: { retry: false, staleTime: Infinity } } }),
  );
  return (
    <QueryClientProvider client={toolbarQueries}>
      <Switcher {...props} />
    </QueryClientProvider>
  );
}

async function fetchDevUsers(signal: AbortSignal): Promise<DevUser[]> {
  const response = await fetch(DEV_USERS_PATH, {
    signal: AbortSignal.any([signal, AbortSignal.timeout(5_000)]),
  });
  if (!response.ok) throw new Error(`${DEV_USERS_PATH} answered ${response.status}`);
  return devUsersSchema.parse(await response.json());
}

/**
 * The persona list, selecting the first persona when this browser has none (or one the
 * database no longer has). Selected here, before the app renders, so it never calls as nobody.
 */
async function loadDevUsers(signal: AbortSignal): Promise<DevUser[]> {
  const users = await fetchDevUsers(signal);
  const stored = localStorage.getItem(DEV_USER_STORAGE_KEY);
  const [first] = users;
  if (first && !users.some((user) => user.id === stored)) {
    localStorage.setItem(DEV_USER_STORAGE_KEY, first.id);
  }
  return users;
}

function Switcher({ queryClient, navigate, children }: DevToolsProps) {
  const users = useQuery({
    queryKey: ["dev", "users"],
    queryFn: ({ signal }) => loadDevUsers(signal),
  });
  // localStorage, not a query: it is this browser's choice, read by the client on every call.
  const [switchedTo, setSwitchedTo] = useState<string | null>(null);
  const currentId =
    switchedTo ?? (users.isSuccess ? localStorage.getItem(DEV_USER_STORAGE_KEY) : null);
  const [open, setOpen] = useState(false);
  const [tab, setTab] = useState<TabName>("Users");
  const panelId = useId();
  const evidence = useRuntimeEvidence();
  const toolbarRef = useRef<HTMLDivElement>(null);

  /**
   * Runs `work` with the toolbar out of sight, so a screenshot shows only the app. Set on the
   * element, not through state, so it is hidden before the next frame is painted, not after.
   */
  async function hideToolbarWhile<T>(work: () => Promise<T>): Promise<T> {
    const toolbar = toolbarRef.current;
    if (toolbar) toolbar.hidden = true;
    try {
      await nextPaint();
      return await work();
    } finally {
      if (toolbar) toolbar.hidden = false;
    }
  }

  async function switchTo(user: DevUser) {
    setOpen(false);
    // Stop in-flight queries first, so none lands the previous user's data after the clear.
    await queryClient.cancelQueries();
    localStorage.setItem(DEV_USER_STORAGE_KEY, user.id);
    queryClient.clear();
    // Remounts the app (keyed below): clear() leaves mounted queries orphaned, not refetching.
    setSwitchedTo(user.id);
    await navigate("/");
  }

  const current = users.data?.find((user) => user.id === currentId);
  // Held back until the list settles and a user is selected. If it can't load, the app renders
  // anyway and shows its own unauthenticated failure.
  const appReady = users.isError || users.isSuccess;

  return (
    <>
      {appReady && (
        // Back on the app's cache: the toolbar's own provider must not leak into the app.
        <QueryClientProvider key={currentId} client={queryClient}>
          {children}
        </QueryClientProvider>
      )}
      <div
        ref={toolbarRef}
        {...{ [DEV_TOOLS_MARKER]: "" }}
        className="fixed right-4 bottom-4 z-50 font-mono text-sm"
      >
        {/* Hidden, not unmounted, so a Finding's draft survives closing the panel. */}
        <section
          id={panelId}
          hidden={!open}
          aria-label="Dev tools"
          className="border-warning bg-surface absolute right-0 bottom-full mb-2 w-96 rounded-md border-2 border-dashed p-2 shadow-lg"
        >
          <Tabs
            users={
              <Panel users={users} currentId={currentId} onSwitch={(user) => void switchTo(user)} />
            }
            selected={tab}
            onSelect={setTab}
            report={
              <ReportTab
                persona={current ? { id: current.id, name: current.displayName } : null}
                readEvidence={() => evidence.current?.entries() ?? []}
                shown={open && tab === "Report"}
                hideToolbarWhile={hideToolbarWhile}
              />
            }
          />
        </section>
        <button
          type="button"
          aria-expanded={open}
          aria-controls={panelId}
          onClick={() => setOpen((isOpen) => !isOpen)}
          className="border-warning bg-warning-subtle text-warning rounded-full border-2 border-dashed px-3 py-1 font-bold"
        >
          DEV{current ? ` · ${current.displayName}` : ""}
        </button>
      </div>
    </>
  );
}

/** Records console errors and failed API calls for as long as the toolbar is mounted. */
function useRuntimeEvidence() {
  const clock = useClock();
  const buffer = useRef<RuntimeEvidenceBuffer | null>(null);
  useEffect(() => {
    const installed = installRuntimeEvidence(() => clock.now());
    buffer.current = installed;
    return () => {
      installed.uninstall();
      buffer.current = null;
    };
  }, [clock]);
  return buffer;
}

/** Resolves once the browser has painted a frame after now. */
function nextPaint(): Promise<void> {
  return new Promise((resolve) => {
    requestAnimationFrame(() => requestAnimationFrame(() => resolve()));
  });
}

interface PanelProps {
  users: ReturnType<typeof useQuery<DevUser[]>>;
  currentId: string | null;
  onSwitch: (user: DevUser) => void;
}

function Panel({ users, currentId, onSwitch }: PanelProps) {
  if (users.isPending) return <p className="text-text p-2">Loading personas…</p>;
  if (users.isError) {
    return (
      <p className="text-error p-2">
        Couldn't load {DEV_USERS_PATH}. Is the server running with WELLKIN_AUTH=dev?
      </p>
    );
  }
  if (users.data.length === 0) {
    return <p className="text-text p-2">No personas yet. Run pnpm db:seed.</p>;
  }
  return (
    <ul className="flex flex-col gap-1">
      {users.data.map((user) => {
        const selected = user.id === currentId;
        return (
          <li key={user.id}>
            <button
              type="button"
              aria-pressed={selected}
              onClick={() => onSwitch(user)}
              className={`text-text hover:bg-selected/50 w-full rounded-md p-2 text-left ${selected ? "bg-selected/50" : ""}`}
            >
              <span className="block font-bold">
                {selected ? "▸ " : ""}
                {user.displayName}
              </span>
              <span className="block">{user.purpose}</span>
              <span className="block text-xs">{[user.unitSystem, ...user.tags].join(" · ")}</span>
            </button>
          </li>
        );
      })}
    </ul>
  );
}

const TAB_NAMES = ["Users", "Report"] as const;
type TabName = (typeof TAB_NAMES)[number];

interface TabsProps {
  selected: TabName;
  onSelect: (tab: TabName) => void;
  users: ReactNode;
  report: ReactNode;
}

/**
 * The panel's tabs, with arrow keys moving between them (WAI-ARIA tabs pattern). The selection is
 * the toolbar's, so Report knows when it is on screen.
 */
function Tabs({ selected, onSelect: setSelected, ...panels }: TabsProps) {
  const tabRefs = useRef(new Map<TabName, HTMLButtonElement>());
  const id = useId();
  const content: Record<TabName, ReactNode> = { Users: panels.users, Report: panels.report };

  function onKeyDown(event: KeyboardEvent) {
    const step = { ArrowRight: 1, ArrowLeft: -1 }[event.key];
    if (step === undefined) return;
    event.preventDefault();
    const next = TAB_NAMES.at((TAB_NAMES.indexOf(selected) + step) % TAB_NAMES.length) ?? "Users";
    setSelected(next);
    tabRefs.current.get(next)?.focus();
  }

  return (
    <>
      <div role="tablist" aria-label="Dev tools" className="mb-2 flex gap-1" onKeyDown={onKeyDown}>
        {TAB_NAMES.map((name) => (
          <button
            key={name}
            ref={(tab) => {
              if (tab) tabRefs.current.set(name, tab);
            }}
            type="button"
            role="tab"
            id={`${id}-${name}-tab`}
            aria-selected={selected === name}
            aria-controls={`${id}-${name}-panel`}
            tabIndex={selected === name ? 0 : -1}
            onClick={() => setSelected(name)}
            className={`text-text rounded-md px-3 py-1 ${selected === name ? "bg-selected/50 font-bold" : "hover:bg-selected/50"}`}
          >
            {name}
          </button>
        ))}
      </div>
      {TAB_NAMES.map((name) => (
        <div
          key={name}
          role="tabpanel"
          id={`${id}-${name}-panel`}
          aria-labelledby={`${id}-${name}-tab`}
          hidden={selected !== name}
        >
          {content[name]}
        </div>
      ))}
    </>
  );
}
