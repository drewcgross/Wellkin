import { queryOptions, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useClient, valueOf, type WellkinClient } from "@wellkin/client";
import { Button, Dialog, errorToastText, toast, useText } from "@wellkin/core/web";
import { CircleAlert, LoaderCircle, RefreshCw } from "lucide-react";
import { failureCode, invalidateContent, type Version } from "./versions-query.ts";
import { type ContentText, useContentText } from "./content-text.ts";

/** What publishing `version` would change: the live version it replaces, and how many entries. */
export const changeSummaryQuery = (client: WellkinClient, version: string) =>
  queryOptions({
    queryKey: ["system.content.changeSummary", { version }],
    queryFn: ({ signal }) =>
      valueOf(client.invoke("system.content.changeSummary", { version }, { signal })),
  });

export interface PublishDialogProps {
  draft: Pick<Version, "id" | "number">;
  /** The draft's owner's display name, already rendered. */
  ownerName: string;
  /** Cancelled or closed: the owner stops rendering the dialog. */
  onClose: () => void;
  /** Published, and the Content Studio has refetched: the draft's row has no menu any more. */
  onPublished: () => void;
}

/**
 * The confirmation before publishing: the draft, the live version it replaces and how many content
 * entries change, a reminder to check the wording first, and Publish. Publishing is never implicit.
 */
export function PublishDialog({ draft, ownerName, onClose, onPublished }: PublishDialogProps) {
  return (
    <ChangesDialog
      version={draft}
      onClose={onClose}
      onDone={onPublished}
      capability="system.content.publishDraft"
      text={{
        title: {
          key: "system.content.publish.title",
          values: { number: String(draft.number), owner: ownerName },
        },
        check: { key: "system.content.publish.check", values: { owner: ownerName } },
        description: { key: "system.content.publish.description" },
        noChanges: { key: "system.content.publish.noChanges" },
        action: { key: "system.content.publish.action" },
        done: {
          key: "system.content.publish.published",
          values: { number: String(draft.number), owner: ownerName },
        },
      }}
    />
  );
}

export interface MakeLiveDialogProps {
  version: Pick<Version, "id" | "number">;
  /** The version's owner's display name, already rendered. */
  ownerName: string;
  /** Cancelled or closed: the owner stops rendering the dialog. */
  onClose: () => void;
  /** Made live, and the Content Studio has refetched: the version's row has no menu any more. */
  onMadeLive: () => void;
}

/**
 * The confirmation before making a past version live again: the version, the live version it
 * replaces and how many content entries change, a reminder to check the wording, and Make live.
 */
export function MakeLiveDialog({ version, ownerName, onClose, onMadeLive }: MakeLiveDialogProps) {
  return (
    <ChangesDialog
      version={version}
      onClose={onClose}
      onDone={onMadeLive}
      capability="system.content.makeLive"
      text={{
        title: {
          key: "system.content.makeLive.title",
          values: { number: String(version.number), owner: ownerName },
        },
        check: { key: "system.content.makeLive.check", values: { owner: ownerName } },
        description: { key: "system.content.makeLive.description" },
        noChanges: { key: "system.content.makeLive.noChanges" },
        action: { key: "system.content.makeLive.action" },
        done: {
          key: "system.content.makeLive.done",
          values: { number: String(version.number), owner: ownerName },
        },
      }}
    />
  );
}

interface ChangesDialogProps {
  version: Pick<Version, "id" | "number">;
  onClose: () => void;
  onDone: () => void;
  /** What confirming does: both make `version` its owner's live version. */
  capability: "system.content.publishDraft" | "system.content.makeLive";
  text: {
    title: ContentText;
    /** Asks the administrator to check the wording where it shows before confirming. */
    check: ContentText;
    /** What confirming does, and what can't be undone. */
    description: ContentText;
    /** Said in place of `check` when no wording changes. */
    noChanges: ContentText;
    action: ContentText;
    /** The notification once done. */
    done: ContentText;
  };
}

/**
 * Sums up what making `version` live changes, and makes it live once confirmed. It counts the
 * changed entries rather than listing them: a key alone doesn't say where its wording shows, so the
 * wording is checked on its pages (preview, or the page editor) before confirming.
 */
function ChangesDialog({ version, onClose, onDone, capability, text: keys }: ChangesDialogProps) {
  const text = useText();
  const say = useContentText();
  const client = useClient();
  const queryClient = useQueryClient();
  const changes = useQuery(changeSummaryQuery(client, version.id));
  const number = String(version.number);
  const confirm = useMutation({
    mutationFn: () => valueOf(client.invoke(capability, { id: version.id })),
    onSuccess: async () => {
      toast.success(keys.done);
      onClose();
      await invalidateContent(queryClient);
      onDone();
    },
    onError: (error) =>
      toast.error(errorToastText(failureCode(error)), {
        action: { kind: "retry", run: () => confirm.mutate() },
      }),
  });

  return (
    <Dialog title={say(keys.title)} onClose={onClose}>
      <div className="flex flex-col gap-6">
        {changes.isPending && (
          <div role="status" aria-label={say({ key: "system.content.publish.loading" })}>
            <LoaderCircle aria-hidden className="text-primary size-8 animate-spin" />
          </div>
        )}
        {changes.isError && (
          <div role="alert" className="flex flex-wrap items-center gap-3">
            <CircleAlert aria-hidden className="text-error size-5" />
            <span>{say({ key: "system.content.publish.loadFailed" })}</span>
            <Button variant="secondary" onClick={() => void changes.refetch()}>
              <RefreshCw aria-hidden className="size-5" />
              {text({ key: "core.actions.tryAgain" })}
            </Button>
          </div>
        )}
        {changes.isSuccess && (
          <>
            <Summary
              number={number}
              description={changes.data.version.description}
              liveVersion={changes.data.liveVersion}
              changed={changes.data.changed}
            />
            <p>{say(changes.data.changed === 0 ? keys.noChanges : keys.check)}</p>
          </>
        )}
        <p className="text-text-muted text-sm">{say(keys.description)}</p>
        <div className="border-border flex flex-wrap justify-end gap-3 border-t pt-6">
          <Button variant="secondary" onClick={onClose}>
            {text({ key: "core.actions.cancel" })}
          </Button>
          <Button
            disabled={!changes.isSuccess || confirm.isPending}
            onClick={() => confirm.mutate()}
          >
            {confirm.isPending && <LoaderCircle aria-hidden className="size-5 animate-spin" />}
            {say(keys.action)}
          </Button>
        </div>
      </div>
    </Dialog>
  );
}

interface SummaryProps {
  /** The version's number, as text. */
  number: string;
  description: string | null;
  /** The live version's number; null while the defaults are live. */
  liveVersion: number | null;
  /** How many content entries change. */
  changed: number;
}

/** The version, then the live version it replaces and how many content entries change. */
function Summary({ number, description, liveVersion, changed }: SummaryProps) {
  const say = useContentText();
  const fact = "flex flex-wrap justify-between gap-x-4";
  return (
    <div className="border-border bg-bg flex flex-col gap-3 rounded-lg border px-4 py-3">
      <div className="flex flex-col gap-1">
        <p className="text-text-muted text-sm">
          {say({ key: "system.content.publish.version", values: { number } })}
        </p>
        {description && <p className="font-semibold">{description}</p>}
      </div>
      <dl className="border-border flex flex-col gap-2 border-t pt-3">
        <div className={fact}>
          <dt className="text-text-muted">{say({ key: "system.content.publish.live" })}</dt>
          <dd className="font-semibold">
            {say(
              liveVersion === null
                ? { key: "system.content.publish.liveDefault" }
                : {
                    key: "system.content.publish.liveVersion",
                    values: { number: String(liveVersion) },
                  },
            )}
          </dd>
        </div>
        <div className={fact}>
          <dt className="text-text-muted">{say({ key: "system.content.publish.changed" })}</dt>
          <dd className="font-semibold">{changed}</dd>
        </div>
      </dl>
    </div>
  );
}
