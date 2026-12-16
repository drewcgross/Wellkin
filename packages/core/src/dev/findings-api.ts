import { z } from "zod";
import { DEV_API_PREFIX } from "./dev-api.ts";

// The Finding contract: a developer's observation, filed from the DEV toolbar as a GitHub issue.
// Shared by the server and dev-tools like the rest of the dev API, so it imports nothing
// server-side.

export const DEV_FINDINGS_PATH = `${DEV_API_PREFIX}/findings`;

/** Defect becomes a `bug` issue, Enhancement an `enhancement` one. */
export const FindingKind = { Defect: "defect", Enhancement: "enhancement" } as const;
export type FindingKind = (typeof FindingKind)[keyof typeof FindingKind];

// GitHub caps an issue title at 256 characters and a body at 65,536; the note leaves room for
// the rest of the body.
const TITLE_MAX = 256;
const NOTE_MAX = 50_000;

/** What the browser knew when the Finding was stamped. */
export const findingContextSchema = z.object({
  url: z.url(),
  /** The selected persona; null when none is (the persona list failed to load). */
  persona: z.object({ id: z.uuid(), name: z.string().min(1) }).nullable(),
  /** CSS pixels. */
  viewport: z.object({ width: z.int().positive(), height: z.int().positive() }),
  userAgent: z.string().min(1),
  capturedAt: z.iso.datetime({ offset: true }),
});
export type FindingContext = z.infer<typeof findingContextSchema>;

/** How many runtime evidence entries the toolbar keeps, and a Finding may carry. */
export const RUNTIME_EVIDENCE_LIMIT = 20;
/**
 * The longest message or error body one entry keeps; the toolbar truncates to it. Twenty full
 * entries plus the longest note still fit GitHub's 65,536-character issue body.
 */
export const RUNTIME_EVIDENCE_TEXT_MAX = 500;

export const RuntimeEvidenceKind = {
  ConsoleError: "console-error",
  FailedRequest: "failed-request",
} as const;
export type RuntimeEvidenceKind = (typeof RuntimeEvidenceKind)[keyof typeof RuntimeEvidenceKind];

const evidenceText = z.string().max(RUNTIME_EVIDENCE_TEXT_MAX);

/** One thing that went wrong in the page while the DEV toolbar was mounted. */
export const runtimeEvidenceSchema = z.discriminatedUnion("kind", [
  z.object({
    kind: z.literal(RuntimeEvidenceKind.ConsoleError),
    at: z.iso.datetime({ offset: true }),
    /** The `console.error` arguments, joined as text. */
    message: evidenceText,
  }),
  z.object({
    kind: z.literal(RuntimeEvidenceKind.FailedRequest),
    at: z.iso.datetime({ offset: true }),
    method: z.string().min(1),
    /** Path and query, without the origin. */
    path: z.string().min(1),
    /** The HTTP status; null when no response arrived (network failure or abort). */
    status: z.int().min(100).max(599).nullable(),
    /** The response body, or the fetch error when no response arrived. */
    body: evidenceText,
  }),
]);
export type RuntimeEvidence = z.infer<typeof runtimeEvidenceSchema>;

// Checked, not trimmed: a title and note reach the issue exactly as typed.
const notBlank = (max: number) => z.string().max(max).regex(/\S/, { error: "Must not be blank" });

/** `POST /api/dev/findings`. */
export const findingRequestSchema = z.object({
  kind: z.enum([FindingKind.Defect, FindingKind.Enhancement]),
  title: notBlank(TITLE_MAX),
  note: notBlank(NOTE_MAX),
  context: findingContextSchema,
  /** Recent console errors and failed API calls, oldest first. */
  evidence: z.array(runtimeEvidenceSchema).max(RUNTIME_EVIDENCE_LIMIT),
});
export type FindingRequest = z.infer<typeof findingRequestSchema>;

/** The issue a Finding became. A warning names something filed incompletely, to fix by hand. */
export const filedFindingSchema = z.object({
  number: z.int().positive(),
  url: z.url(),
  warnings: z.array(z.string()),
});
export type FiledFinding = z.infer<typeof filedFindingSchema>;

export const FindingErrorCode = {
  /** The body is not a Finding. */
  InvalidFinding: "invalid_finding",
  /** `gh` is missing or not logged in; the developer can fix it and retry. */
  GhUnavailable: "gh_unavailable",
  /** `gh` ran but GitHub refused or failed the issue. */
  FilingFailed: "filing_failed",
} as const;
export type FindingErrorCode = (typeof FindingErrorCode)[keyof typeof FindingErrorCode];

/** Why a Finding wasn't filed, in words the toolbar shows as they are. */
export const findingFailureSchema = z.object({
  error: z.object({
    code: z.enum([
      FindingErrorCode.InvalidFinding,
      FindingErrorCode.GhUnavailable,
      FindingErrorCode.FilingFailed,
    ]),
    message: z.string(),
  }),
});
export type FindingFailure = z.infer<typeof findingFailureSchema>;
