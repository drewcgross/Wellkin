import { z } from "zod";
import { CapabilityError, ErrorCode } from "./result.ts";

// Optimistic concurrency for changes to one versioned record (CODING_STANDARDS: `expectedVersion`):
// the caller passes back the version it last read, and a write lands only on that version. The
// owning module's guarded UPDATE (`WHERE id = $1 AND version = $2`) stays with its table.

/** The `expectedVersion` input field of a capability that changes one `record` ("reading"). */
export function expectedVersionField(record: string) {
  return z
    .number()
    .int()
    .positive()
    .meta({
      description: `The ${record}'s \`version\` as last read; a stale one fails with conflict.`,
    });
}

/** The `conflict` for a change to `record` made against a version other than `currentVersion`. */
export function staleVersion(record: string, currentVersion: number): CapabilityError {
  return new CapabilityError(ErrorCode.Conflict, `The ${record} changed since expectedVersion`, {
    currentVersion,
  });
}

/** Fails with `conflict`, reporting the current version, unless `row` is at `expected`. */
export function assertVersion(record: string, row: { version: number }, expected: number): void {
  if (row.version !== expected) throw staleVersion(record, row.version);
}
