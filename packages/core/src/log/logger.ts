import { systemClock } from "../time/clock.ts";

/**
 * Structured operational logging. Fields carry ids and outcomes only: never user data
 * (values, notes) or whole inputs and outputs.
 */
export interface Logger {
  info(fields: Record<string, unknown>, message: string): void;
  error(fields: Record<string, unknown>, message: string): void;
}

function writeLine(level: string, fields: Record<string, unknown>, message: string): void {
  // The timestamp is incidental to the log line, so it does not use the injected clock.
  const line = { level, time: systemClock.now().toISOString(), msg: message, ...fields };
  process.stdout.write(`${JSON.stringify(line)}\n`);
}

/** One JSON object per line on stdout. */
export const jsonLogger: Logger = {
  info: (fields, message) => writeLine("info", fields, message),
  error: (fields, message) => writeLine("error", fields, message),
};
