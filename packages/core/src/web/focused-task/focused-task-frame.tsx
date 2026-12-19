import {
  createContext,
  type ReactNode,
  useCallback,
  useContext,
  useLayoutEffect,
  useMemo,
  useState,
} from "react";

interface FocusedTaskFrame {
  /** A focused task is showing. */
  open: boolean;
  /** Says a focused task is showing, until the returned function says it no longer is. */
  declare: () => () => void;
}

const FocusedTaskContext = createContext<FocusedTaskFrame | null>(null);

/**
 * Lets the app frame and module headers know when a focused task is showing, so the navigation
 * around it recedes rather than competing with the task. The app frame provides it once around
 * every page; a task declares itself by rendering `FocusedTask`.
 */
export function FocusedTaskProvider({ children }: { children: ReactNode }) {
  // A count rather than a flag: leaving one task for another mounts the next before the first
  // unmounts, and the frame must not flicker back in between.
  const [openTasks, setOpenTasks] = useState(0);
  const declare = useCallback(() => {
    setOpenTasks((count) => count + 1);
    return () => setOpenTasks((count) => count - 1);
  }, []);
  const frame = useMemo(() => ({ open: openTasks > 0, declare }), [openTasks, declare]);
  return <FocusedTaskContext value={frame}>{children}</FocusedTaskContext>;
}

/** Whether a focused task is showing, so what surrounds it recedes. False outside the provider. */
export function useFocusedTaskOpen(): boolean {
  return useContext(FocusedTaskContext)?.open ?? false;
}

/**
 * Declares a focused task for as long as the calling component shows. A layout effect, so the
 * navigation has receded before the task first paints. Does nothing outside the provider.
 */
export function useDeclareFocusedTask(): void {
  const declare = useContext(FocusedTaskContext)?.declare;
  useLayoutEffect(() => declare?.(), [declare]);
}
