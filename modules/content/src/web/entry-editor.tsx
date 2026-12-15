import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useClient, valueOf } from "@wellkin/client";
import type { DescriptorOf } from "@wellkin/core";
import { Button, errorToastText, toast, useText } from "@wellkin/core/web";
import { LoaderCircle, RotateCcw, TriangleAlert } from "lucide-react";
import { useId, useLayoutEffect, useRef, useState } from "react";
import type { ContentMessages } from "../../messages.ts";
import { checkWording, type WordingCheck, WordingRule } from "../wording.ts";
import type { Entry } from "./entries-query.ts";
import { EntryStatusLabel } from "./entry-status-label.tsx";
import { ParameterTokens, tokenOf } from "./parameter-tokens.tsx";
import { PRESENTATION_NAMES } from "./presentation-name.ts";
import { failureCode, invalidateContent } from "./versions-query.ts";

type ContentText = DescriptorOf<ContentMessages>;

export interface EntryEditorProps {
  /** The draft the entry is saved to. */
  draft: { id: string; number: number };
  /** The owner's live version's number; null while the default wording is live. */
  liveVersion: number | null;
  /** The entry's owner's display name, already rendered. */
  ownerName: string;
  entry: Entry;
  /** The entry was saved or reset, or the edit cancelled; the owner stops showing the editor. */
  onDone: () => void;
}

/**
 * The shared content entry editor, used by the Content Studio and the page editor dock. It shows
 * the default wording, the live wording and the draft's, checks the draft wording as it is typed,
 * inserts parameters as tokens, previews the wording with the parameters' sample values, and saves
 * one entry to the draft or resets it to its default.
 * Wording is always shown as plain text, never as markup.
 */
export function EntryEditor({ draft, liveVersion, ownerName, entry, onDone }: EntryEditorProps) {
  const text = useText();
  const say = (descriptor: ContentText) => text(descriptor);
  const id = useId();
  const client = useClient();
  const queryClient = useQueryClient();
  const [wording, setWording] = useState(entry.wording);
  const field = useRef<HTMLTextAreaElement>(null);
  // Where the cursor goes once an inserted token is rendered: just after the token.
  const caret = useRef<number | null>(null);
  useLayoutEffect(() => {
    if (caret.current === null || !field.current) return;
    field.current.focus();
    field.current.setSelectionRange(caret.current, caret.current);
    caret.current = null;
  });
  const insert = (token: string) => {
    const start = field.current?.selectionStart ?? wording.length;
    const end = field.current?.selectionEnd ?? wording.length;
    caret.current = start + token.length;
    setWording(wording.slice(0, start) + token + wording.slice(end));
  };
  const check = checkWording(entry.parameters, wording);
  const number = String(draft.number);

  const finish = async (descriptor: ContentText) => {
    toast.success(descriptor);
    onDone();
    await invalidateContent(queryClient);
  };
  const save = useMutation({
    mutationFn: (next: string) =>
      valueOf(
        client.invoke("system.content.saveEntry", {
          version: draft.id,
          key: entry.key,
          wording: next,
        }),
      ),
    onSuccess: ({ entry: saved }) =>
      finish(
        saved.customized
          ? { key: "system.content.editor.saved", values: { number } }
          : { key: "system.content.editor.removed" },
      ),
    onError: (error, next) =>
      toast.error(errorToastText(failureCode(error)), { onRetry: () => save.mutate(next) }),
  });
  const reset = useMutation({
    mutationFn: () =>
      valueOf(client.invoke("system.content.resetEntry", { version: draft.id, key: entry.key })),
    onSuccess: () => finish({ key: "system.content.editor.removed" }),
    onError: (error) =>
      toast.error(errorToastText(failureCode(error)), { onRetry: () => reset.mutate() }),
  });
  const pending = save.isPending || reset.isPending;
  const problem = problemOf(check);
  const dropped = check.ok && check.dropped.length > 0 ? check.dropped : [];

  return (
    <form
      noValidate
      className="flex flex-col gap-6"
      onSubmit={(event) => {
        event.preventDefault();
        if (check.ok) save.mutate(wording.trim());
      }}
    >
      <div className="flex flex-col gap-1">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <p className="text-text-muted font-mono text-sm break-all">{entry.key}</p>
          <EntryStatusLabel customized={entry.customized} />
        </div>
        <p className="text-text-muted text-sm">
          {say({
            key: "system.content.editor.where",
            values: {
              owner: ownerName,
              group: entry.group,
              presentation: say(PRESENTATION_NAMES[entry.presentation]),
            },
          })}
        </p>
        {entry.runtimeDescription && (
          <p className="text-text-muted text-sm">
            {say({
              key: "system.content.runtime",
              values: { description: entry.runtimeDescription },
            })}
          </p>
        )}
      </div>
      {entry.invalid && (
        <p className="bg-warning-subtle text-text-strong flex items-start gap-2 rounded-lg px-3 py-2">
          <TriangleAlert aria-hidden className="mt-1 size-4 shrink-0" />
          {say({ key: "system.content.editor.invalid" })}
        </p>
      )}
      <div className="flex flex-col gap-1">
        <h3 className="font-semibold">{say({ key: "system.content.editor.defaultWording" })}</h3>
        <p className="border-border bg-bg rounded-lg border px-3 py-2 whitespace-pre-wrap">
          {entry.defaultWording}
        </p>
      </div>
      {liveVersion !== null && (
        <div className="flex flex-col gap-1">
          <h3 className="font-semibold">
            {say({
              key: "system.content.editor.liveWording",
              values: { number: String(liveVersion) },
            })}
          </h3>
          <p className="border-border bg-bg rounded-lg border px-3 py-2 whitespace-pre-wrap">
            {entry.liveWording}
          </p>
        </div>
      )}
      <div className="flex flex-col gap-1">
        <label htmlFor={`${id}-wording`} className="font-semibold">
          {say({ key: "system.content.editor.wording", values: { number } })}
        </label>
        <textarea
          id={`${id}-wording`}
          ref={field}
          value={wording}
          rows={3}
          aria-invalid={problem ? true : undefined}
          aria-describedby={problem || dropped.length > 0 ? `${id}-check` : undefined}
          onChange={(event) => setWording(event.target.value)}
          className={[
            "border-border-strong bg-surface text-text w-full rounded-lg border px-3 py-2",
            problem ? "border-error border-2" : "",
          ].join(" ")}
        />
        {problem && (
          <p id={`${id}-check`} className="text-error flex items-start gap-1 text-sm font-semibold">
            <TriangleAlert aria-hidden className="mt-0.5 size-4 shrink-0" />
            {say(problem)}
          </p>
        )}
        {dropped.length > 0 && (
          <p id={`${id}-check`} className="flex items-start gap-1 text-sm">
            <TriangleAlert aria-hidden className="text-warning mt-0.5 size-4 shrink-0" />
            {say({
              key: "system.content.editor.dropped",
              values: { parameters: braced(dropped) },
            })}
          </p>
        )}
        {entry.customized && (
          <Button
            variant="link"
            className="self-start"
            disabled={pending}
            onClick={() => reset.mutate()}
          >
            <RotateCcw aria-hidden className="size-4" />
            {say({ key: "system.content.editor.reset" })}
          </Button>
        )}
      </div>
      {entry.parameters.length > 0 && (
        <ParameterTokens parameters={entry.parameters} onInsert={insert} />
      )}
      {check.ok && (
        <section
          aria-labelledby={`${id}-preview`}
          className="bg-bg flex flex-col gap-1 rounded-xl px-4 py-3"
        >
          <h3 id={`${id}-preview`} className="text-text-muted text-sm">
            {say({ key: "system.content.editor.preview" })}
          </h3>
          <p className="text-text-strong text-xl font-semibold whitespace-pre-wrap">
            {check.preview}
          </p>
          {entry.parameters.length > 0 && (
            <p className="text-text-muted text-sm">
              {say({ key: "system.content.editor.previewSamples" })}
            </p>
          )}
        </section>
      )}
      <div className="flex flex-wrap justify-end gap-3">
        <Button variant="secondary" onClick={onDone}>
          {text({ key: "core.actions.cancel" })}
        </Button>
        <Button type="submit" disabled={pending}>
          {save.isPending && <LoaderCircle aria-hidden className="size-5 animate-spin" />}
          {text({ key: "core.actions.save" })}
        </Button>
      </div>
    </form>
  );
}

/** Why the wording can't be saved, in words; none when it can. */
function problemOf(check: WordingCheck): ContentText | undefined {
  if (check.ok) return undefined;
  if (check.rule === WordingRule.UnknownParameter) {
    return {
      key: "system.content.editor.unknownParameter",
      values: { parameters: braced(check.parameters) },
    };
  }
  return check.rule === WordingRule.Empty
    ? { key: "system.content.editor.empty" }
    : { key: "system.content.editor.invalidIcu" };
}

/** Parameter names as an administrator writes them in wording: `{count}, {night}`. */
const braced = (names: readonly string[]) => names.map(tokenOf).join(", ");
