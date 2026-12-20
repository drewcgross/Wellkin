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
import { type Blocker, type BlockerFunction, IDLE_BLOCKER, useBlocker } from "react-router";

/** One guard below `LeaveGuards`: asked, through the latest `shouldBlock`, whether to hold a leave. */
interface LeaveGuard {
  shouldBlock: BlockerFunction;
}

interface SharedBlocker {
  /** Adds a guard, asked after those already added; returns its removal. */
  add: (guard: LeaveGuard) => () => void;
  blocker: Blocker;
  /** The guard holding the current leave, which alone sees `blocker` blocked. */
  holder: LeaveGuard | null;
}

const SharedBlockerContext = createContext<SharedBlocker | null>(null);

/**
 * The one router blocker every guard below it shares, as a router supports only one at a time:
 * React Router asks only the last blocker registered, and warns. When several guards would hold a
 * leave, such as a focused task inside the page editor, the guard added last holds it, so the user
 * is asked once. The frame puts it around every page; a guard with none above it brings its own.
 */
export function LeaveGuards({ children }: { children: ReactNode }) {
  const outer = useContext(SharedBlockerContext);
  return outer ? children : <OneBlocker>{children}</OneBlocker>;
}

function OneBlocker({ children }: { children: ReactNode }) {
  const guards = useRef<LeaveGuard[]>([]);
  const [holder, setHolder] = useState<LeaveGuard | null>(null);
  const blocker = useBlocker((leave) => {
    const holding = guards.current.findLast((guard) => guard.shouldBlock(leave)) ?? null;
    setHolder(holding);
    return holding !== null;
  });
  const add = useCallback((guard: LeaveGuard) => {
    guards.current = [...guards.current, guard];
    return () => {
      guards.current = guards.current.filter((added) => added !== guard);
    };
  }, []);
  const shared = useMemo(() => ({ add, blocker, holder }), [add, blocker, holder]);
  return <SharedBlockerContext value={shared}>{children}</SharedBlockerContext>;
}

/**
 * Holds a leave while `shouldBlock` says so, through the blocker `LeaveGuards` shares, and returns
 * it as `useBlocker` would: blocked only while this guard holds the leave. Only below `LeaveGuards`.
 */
export function useLeaveGuard(shouldBlock: BlockerFunction): Blocker {
  const shared = useContext(SharedBlockerContext);
  if (!shared) throw new Error("useLeaveGuard needs LeaveGuards");
  const latest = useRef(shouldBlock);
  useEffect(() => {
    latest.current = shouldBlock;
  });
  const [guard] = useState<LeaveGuard>(() => ({
    shouldBlock: (leave) => latest.current(leave),
  }));
  const { add } = shared;
  useEffect(() => add(guard), [add, guard]);
  return shared.holder === guard ? shared.blocker : IDLE_BLOCKER;
}
