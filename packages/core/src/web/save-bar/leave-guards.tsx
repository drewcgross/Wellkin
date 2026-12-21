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

/** A guard as added: how many `LeaveGuards` it sits inside, the outermost being 0. */
interface Added {
  guard: LeaveGuard;
  depth: number;
}

interface SharedBlocker {
  /** Adds a guard at `depth`; returns its removal. */
  add: (guard: LeaveGuard, depth: number) => () => void;
  blocker: Blocker;
  /** The guard holding the current leave, which alone sees `blocker` blocked. */
  holder: LeaveGuard | null;
  /** How many `LeaveGuards` the guards here sit inside, the outermost being 0. */
  depth: number;
}

const SharedBlockerContext = createContext<SharedBlocker | null>(null);

/**
 * The one router blocker every guard below it shares, as a router supports only one at a time:
 * React Router asks only the last blocker registered, and warns. The app frame puts one around
 * every page; a story or test that renders a guard without the frame puts its own.
 *
 * One inside another shares the outer blocker and ranks its guards inside the outer's, so that
 * when guards would both hold a leave, the innermost asks, alone: the page editor puts one around
 * the page, whose form's guard then asks before the editor's. Guards at the same depth go by the
 * one added last.
 */
export function LeaveGuards({ children }: { children: ReactNode }) {
  const outer = useContext(SharedBlockerContext);
  return outer ? <Inner outer={outer}>{children}</Inner> : <OneBlocker>{children}</OneBlocker>;
}

function Inner({ outer, children }: { outer: SharedBlocker; children: ReactNode }) {
  const inner = useMemo(() => ({ ...outer, depth: outer.depth + 1 }), [outer]);
  return <SharedBlockerContext value={inner}>{children}</SharedBlockerContext>;
}

/** The innermost of `added` that would hold `leave`, the last added among equals, or none. */
function holderOf(added: readonly Added[], leave: Parameters<BlockerFunction>[0]) {
  const innermostFirst = added.toReversed().toSorted((a, b) => b.depth - a.depth);
  return innermostFirst.find(({ guard }) => guard.shouldBlock(leave))?.guard ?? null;
}

function OneBlocker({ children }: { children: ReactNode }) {
  const added = useRef<Added[]>([]);
  // The guard that would hold the last leave asked about. Only the predicate sees the leave, so it
  // notes the guard here, which renders nothing; the guard holds it once the blocker is blocked.
  const asked = useRef<LeaveGuard | null>(null);
  const blocker = useBlocker((leave) => {
    asked.current = holderOf(added.current, leave);
    return asked.current !== null;
  });
  const [holder, setHolder] = useState<LeaveGuard | null>(null);
  useEffect(() => {
    setHolder(blocker.state === "blocked" ? asked.current : null);
  }, [blocker]);
  const add = useCallback((guard: LeaveGuard, depth: number) => {
    const entry = { guard, depth };
    added.current = [...added.current, entry];
    return () => {
      added.current = added.current.filter((other) => other !== entry);
    };
  }, []);
  const shared = useMemo(() => ({ add, blocker, holder, depth: 0 }), [add, blocker, holder]);
  return <SharedBlockerContext value={shared}>{children}</SharedBlockerContext>;
}

/**
 * Holds a leave while `shouldBlock` says so, through the blocker `LeaveGuards` shares, and returns
 * it as `useBlocker` would: blocked only while this guard holds the leave. Throws without a
 * `LeaveGuards` above it, rather than bring a second blocker.
 */
export function useLeaveGuard(shouldBlock: BlockerFunction): Blocker {
  const shared = useContext(SharedBlockerContext);
  if (!shared) {
    throw new Error(
      "useLeaveGuard needs a LeaveGuards above it: the app frame provides one; a story or test without the frame renders its own",
    );
  }
  const latest = useRef(shouldBlock);
  useEffect(() => {
    latest.current = shouldBlock;
  });
  const [guard] = useState<LeaveGuard>(() => ({
    shouldBlock: (leave) => latest.current(leave),
  }));
  const { add, depth } = shared;
  useEffect(() => add(guard, depth), [add, guard, depth]);
  return shared.holder === guard ? shared.blocker : IDLE_BLOCKER;
}
