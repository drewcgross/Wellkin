import { pino } from "pino";

/**
 * Structured operational logging. Fields carry ids and outcomes only: never user data
 * (values, notes) or whole inputs and outputs.
 */
export interface Logger {
  info(fields: Record<string, unknown>, message: string): void;
  /** Something worked around that an operator should know about, such as wording that fell back. */
  warn(fields: Record<string, unknown>, message: string): void;
  error(fields: Record<string, unknown>, message: string): void;
}

/** Pino, one JSON object per line, levels as names. Writes to stdout unless given a stream. */
export function createJsonLogger(destination?: NodeJS.WritableStream): Logger {
  const options = { base: null, formatters: { level: (label: string) => ({ level: label }) } };
  return destination === undefined ? pino(options) : pino(options, destination);
}
