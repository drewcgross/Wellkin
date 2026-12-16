import { useMutation } from "@tanstack/react-query";
import {
  DEV_FINDINGS_PATH,
  type FiledFinding,
  type FindingContext,
  FindingKind,
  type FindingRequest,
  filedFindingSchema,
  type RuntimeEvidence,
  findingFailureSchema,
} from "@wellkin/core/dev";
import { useClock } from "@wellkin/core/web";
import { type FormEvent, useId, useRef, useState } from "react";

// Longer than the server's own limit on gh, so the server's reason arrives before this gives up.
const FILING_TIMEOUT_MS = 90_000;

type Persona = FindingContext["persona"];

interface Draft {
  kind: FindingKind;
  title: string;
  note: string;
}

const EMPTY_DRAFT: Draft = { kind: FindingKind.Defect, title: "", note: "" };

const KIND_LABELS: Record<FindingKind, string> = {
  [FindingKind.Defect]: "Defect",
  [FindingKind.Enhancement]: "Enhancement",
};

/** What the browser shows right now, stamped onto a Finding. */
function stampContext(persona: Persona, now: Date): FindingContext {
  return {
    url: window.location.href,
    persona,
    viewport: { width: window.innerWidth, height: window.innerHeight },
    userAgent: navigator.userAgent,
    capturedAt: now.toISOString(),
  };
}

/** Files the Finding, failing with the reason the server gave, or why there was none. */
async function fileFinding(request: FindingRequest): Promise<FiledFinding> {
  const response = await fetch(DEV_FINDINGS_PATH, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify(request),
    signal: AbortSignal.timeout(FILING_TIMEOUT_MS),
  });
  const body: unknown = await response.json().catch(() => undefined);
  if (response.ok) return filedFindingSchema.parse(body);
  const failure = findingFailureSchema.safeParse(body);
  throw new Error(
    failure.success
      ? failure.data.error.message
      : `${DEV_FINDINGS_PATH} answered ${response.status}. Is the server running with WELLKIN_AUTH=dev?`,
  );
}

export interface ReportTabProps {
  /** The selected persona, named in the Finding so it can be reproduced as the same user. */
  persona: Persona;
  /** The console errors and failed API calls recorded so far, sent with the Finding. */
  readEvidence: () => RuntimeEvidence[];
}

/**
 * Files a Finding: a Defect or Enhancement, with a title and note as typed. The draft survives
 * any failure; nothing here touches the persona or the route.
 */
export function ReportTab({ persona, readEvidence }: ReportTabProps) {
  const clock = useClock();
  const [draft, setDraft] = useState<Draft>(EMPTY_DRAFT);
  const filing = useMutation({ mutationFn: fileFinding });
  const titleRef = useRef<HTMLInputElement>(null);
  const titleId = useId();
  const noteId = useId();

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    filing.mutate({
      ...draft,
      context: stampContext(persona, clock.now()),
      evidence: readEvidence(),
    });
  }

  function reportAnother() {
    filing.reset();
    setDraft(EMPTY_DRAFT);
    // The form mounts again on this render; focus its first field once it has.
    requestAnimationFrame(() => titleRef.current?.focus());
  }

  if (filing.isSuccess) {
    return (
      <div className="text-text flex flex-col gap-2 p-2">
        <p role="status">Filed as issue #{filing.data.number}.</p>
        {filing.data.warnings.length > 0 && (
          <ul className="text-warning list-disc pl-4">
            {filing.data.warnings.map((warning) => (
              <li key={warning}>{warning}</li>
            ))}
          </ul>
        )}
        <div className="flex gap-2">
          <a
            href={filing.data.url}
            target="_blank"
            rel="noreferrer"
            className="text-primary underline"
          >
            Open issue
          </a>
          <button type="button" onClick={reportAnother} className="text-primary underline">
            Report another
          </button>
        </div>
      </div>
    );
  }

  return (
    <form onSubmit={submit} className="text-text flex flex-col gap-2 p-2">
      <fieldset className="flex gap-4">
        <legend className="mb-1 font-bold">Kind</legend>
        {Object.values(FindingKind).map((kind) => (
          <label key={kind} className="flex items-center gap-1">
            <input
              type="radio"
              name="kind"
              value={kind}
              checked={draft.kind === kind}
              onChange={() => setDraft({ ...draft, kind })}
            />
            {KIND_LABELS[kind]}
          </label>
        ))}
      </fieldset>
      <label htmlFor={titleId} className="font-bold">
        Title
      </label>
      <input
        ref={titleRef}
        id={titleId}
        required
        value={draft.title}
        onChange={(event) => setDraft({ ...draft, title: event.target.value })}
        className="border-border bg-surface rounded-md border p-1"
      />
      <label htmlFor={noteId} className="font-bold">
        What you saw
      </label>
      <textarea
        id={noteId}
        required
        rows={5}
        value={draft.note}
        onChange={(event) => setDraft({ ...draft, note: event.target.value })}
        className="border-border bg-surface rounded-md border p-1"
      />
      {filing.isError && (
        <p role="alert" className="text-error">
          {filing.error.message}
        </p>
      )}
      <button
        type="submit"
        disabled={filing.isPending}
        className="border-warning bg-warning-subtle text-warning self-end rounded-md border-2 border-dashed px-3 py-1 font-bold"
      >
        {filing.isPending ? "Filing…" : "File issue"}
      </button>
    </form>
  );
}
