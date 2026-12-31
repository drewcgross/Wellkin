import { FailedResult } from "@wellkin/client";
import type { ErrorCode } from "@wellkin/core";

/** Whether `error` is Wellkin refusing a request with `code`. */
export const isFailure = (error: unknown, code: ErrorCode): boolean =>
  error instanceof FailedResult && error.failure.code === code;
