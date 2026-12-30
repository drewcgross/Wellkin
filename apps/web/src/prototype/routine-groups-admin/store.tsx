/* oxlint-disable -- PROTOTYPE (#331): throwaway, never merged. */
// PROTOTYPE (#331). One in-memory store of groups, started from a board's state (`Init`).
// Everything lasts until the story reloads.
import { createContext, type ReactNode, type RefObject, useContext, useRef, useState } from "react";
import { G0, type Group } from "./data.ts";

export const GROUPS_PATH = "/training/administration/routine-groups";
export const groupPath = (id: string) => `${GROUPS_PATH}/${id}`;

/** The state a board starts in; the names are the canvas's. */
export interface Init {
  /** Null keeps the library shut where a new group would open it. */
  side?: "lib" | "prev" | null;
  /** The routine previewed, and whether it was opened from the library. */
  pid?: string;
  from?: "lib";
  q?: string;
  /** Routines added since the group was saved. */
  add?: string[];
  /** The long name and description. */
  long?: boolean;
  /** A routine picked up, or already put down, at a position from 1. */
  lift?: [string, number];
  dropped?: boolean;
  empty?: boolean;
  load?: "pending" | "error";
  /** The save that failed, and how the next one goes. */
  fail?: "conflict" | "save";
  nextSave?: "conflict" | "save" | "hold";
}

interface Store {
  groups: Group[];
  setGroups: (change: (groups: Group[]) => Group[]) => void;
  load: Init["load"] | undefined;
  reload: () => void;
  /** The first page's starting state; empty once it has been used. */
  init: RefObject<Init>;
  /** Where the list was left: the group opened, and how far it was scrolled. */
  back: RefObject<{ id: string; top: number } | null>;
}

const StoreContext = createContext<Store | null>(null);

export function StoreProvider({ init, children }: { init: Init; children: ReactNode }) {
  const [groups, setGroups] = useState<Group[]>(() => (init.empty ? [] : G0));
  const [load, setLoad] = useState(init.load);
  const first = useRef(init);
  const back = useRef<{ id: string; top: number } | null>(null);
  return (
    <StoreContext
      value={{ groups, setGroups, load, reload: () => setLoad(undefined), init: first, back }}
    >
      {children}
    </StoreContext>
  );
}

export function useStore(): Store {
  const store = useContext(StoreContext);
  if (!store) throw new Error("useStore needs a StoreProvider");
  return store;
}

/** The nearest part around `el` that scrolls. */
export function scroller(el: HTMLElement | null): HTMLElement | null {
  for (let e = el; e && e !== document.body; e = e.parentElement) {
    if (/auto|scroll/.test(getComputedStyle(e).overflowY) && e.scrollHeight > e.clientHeight)
      return e;
  }
  return null;
}
