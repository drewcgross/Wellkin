/* oxlint-disable -- PROTOTYPE (#331): throwaway, never merged. */
// PROTOTYPE (#331). What a sample routine and group hold.
export interface Step {
  n: string;
  t: string;
  v: string[];
  f: string[];
  m: Omit<Step, "m">[];
}
export interface Routine {
  id: string;
  name: string;
  level: string;
  time: string;
  mins: number;
  /** Working sets by primary muscle. */ p: Record<string, number>;
  /** Secondary muscles. */ also: string[];
  mt: string;
  n: number;
  desc: string;
  eq: string;
  steps: Step[];
  timed: string[];
  unk: string[];
  /** "r" retired, "n" not ready. */ st: "" | "r" | "n";
  todo: string;
}
export interface Group {
  id: string;
  name: string;
  level: string;
  desc: string;
  rs: string[];
  ret?: boolean;
}
