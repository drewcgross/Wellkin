/** The fixed set of failure codes a capability can return (issue #21, "Result"). */
export const ErrorCode = {
  InvalidInput: "invalid_input",
  Unauthenticated: "unauthenticated",
  Forbidden: "forbidden",
  NotFound: "not_found",
  Conflict: "conflict",
  RuleViolation: "rule_violation",
  Unavailable: "unavailable",
  Internal: "internal",
} as const;
export type ErrorCode = (typeof ErrorCode)[keyof typeof ErrorCode];

export interface CapabilityFailure {
  code: ErrorCode;
  /** Developer English; never shown to users. */
  message: string;
  details?: unknown;
}

/** The wire contract of every invocation, built only by the dispatcher. */
export type Result<T> =
  | { ok: true; value: T; meta?: Record<string, unknown> }
  | { ok: false; error: CapabilityFailure };

/**
 * Thrown by handlers (and the dispatcher) to fail with a contract code. Any other thrown
 * error becomes `internal`.
 */
export class CapabilityError extends Error {
  override readonly name = "CapabilityError";
  readonly code: ErrorCode;
  readonly details: unknown;

  constructor(code: ErrorCode, message: string, details?: unknown) {
    super(message);
    this.code = code;
    this.details = details;
  }

  toFailure(): CapabilityFailure {
    return this.details === undefined
      ? { code: this.code, message: this.message }
      : { code: this.code, message: this.message, details: this.details };
  }
}
