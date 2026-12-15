import { queryOptions, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useClient, valueOf, type WellkinClient } from "@wellkin/client";
import type { DescriptorOf } from "@wellkin/core";
import { Button, errorToastText, Sheet, toast, useText } from "@wellkin/core/web";
import { CircleAlert, LoaderCircle, RefreshCw } from "lucide-react";
import type { ContentMessages } from "../../messages.ts";
import { failureCode, invalidateContent, type Version } from "./versions-query.ts";

type ContentText = DescriptorOf<ContentMessages>;

/** What publishing `version` would change: each entry whose wording differs from the live one. */
export const changesQuery = (client: WellkinClient, version: string) =>
  queryOptions({
    queryKey: ["system.content.listChanges", { version }],
    queryFn: ({ signal }) =>
      valueOf(client.invoke("system.content.listChanges", { version }, { signal })),
  });

export interface PublishSheetProps {
  draft: Pick<Version, "id" | "number">;
  /** The draft's owner's display name, already rendered. */
  ownerName: string;
  /** Cancelled or closed: the owner stops rendering the sheet. */
  onClose: () => void;
  /** Published, and the Content Studio has refetched: the draft's row has no menu any more. */
  onPublished: () => void;
}

/**
 * The confirmation before publishing: every content entry whose wording changes, live wording
 * then the draft's, and Publish. Publishing is never implicit.
 */
export function PublishSheet({ draft, ownerName, onClose, onPublished }: PublishSheetProps) {
  return (
    <ChangesSheet
      version={draft}
      onClose={onClose}
      onDone={onPublished}
      capability="system.content.publishDraft"
      text={{
        title: {
          key: "system.content.publish.title",
          values: { number: String(draft.number), owner: ownerName },
        },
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

export interface MakeLiveSheetProps {
  version: Pick<Version, "id" | "number">;
  /** The version's owner's display name, already rendered. */
  ownerName: string;
  /** Cancelled or closed: the owner stops rendering the sheet. */
  onClose: () => void;
  /** Made live, and the Content Studio has refetched: the version's row has no menu any more. */
  onMadeLive: () => void;
}

/**
 * The confirmation before making a past version live again: every content entry whose wording
 * changes, live wording then the version's, and Make live.
 */
export function MakeLiveSheet({ version, ownerName, onClose, onMadeLive }: MakeLiveSheetProps) {
  return (
    <ChangesSheet
      version={version}
      onClose={onClose}
      onDone={onMadeLive}
      capability="system.content.makeLive"
      text={{
        title: {
          key: "system.content.makeLive.title",
          values: { number: String(version.number), owner: ownerName },
        },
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

interface ChangesSheetProps {
  version: Pick<Version, "id" | "number">;
  onClose: () => void;
  onDone: () => void;
  /** What confirming does: both make `version` its owner's live version. */
  capability: "system.content.publishDraft" | "system.content.makeLive";
  text: {
    title: ContentText;
    description: ContentText;
    noChanges: ContentText;
    action: ContentText;
    /** The notification once done. */
    done: ContentText;
  };
}

/** Lists what making `version` live changes, and makes it live once confirmed. */
function ChangesSheet({ version, onClose, onDone, capability, text: keys }: ChangesSheetProps) {
  const text = useText();
  const say = (descriptor: ContentText) => text(descriptor);
  const client = useClient();
  const queryClient = useQueryClient();
  const changes = useQuery(changesQuery(client, version.id));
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
      toast.error(errorToastText(failureCode(error)), { onRetry: () => confirm.mutate() }),
  });

  return (
    <Sheet title={say(keys.title)} description={say(keys.description)} onClose={onClose}>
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
          <Changes number={number} items={changes.data.items} none={say(keys.noChanges)} />
        )}
        <div className="flex flex-wrap justify-end gap-3">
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
    </Sheet>
  );
}

interface ChangesProps {
  /** The version's number, as text. */
  number: string;
  items: readonly { key: string; liveWording: string; wording: string }[];
  /** Said when nothing changes, already rendered. */
  none: string;
}

/** Each changed entry's key, then its live wording and the version's, as plain text. */
function Changes({ number, items, none }: ChangesProps) {
  const text = useText();
  const say = (descriptor: ContentText) => text(descriptor);
  const heading = say({ key: "system.content.publish.changes", values: { count: items.length } });
  const term = "text-text-muted text-sm font-semibold";
  const wording = "border-border bg-bg rounded-lg border px-3 py-2 whitespace-pre-wrap";
  return (
    <div className="flex flex-col gap-3">
      <h3 className="text-xl font-semibold">{heading}</h3>
      {items.length === 0 ? (
        <p className="text-text-muted">{none}</p>
      ) : (
        <ul className="flex flex-col gap-4">
          {items.map((change) => (
            <li key={change.key} className="border-border flex flex-col gap-2 border-b pb-4">
              <p className="text-text-muted font-mono text-sm break-all">{change.key}</p>
              <dl className="grid gap-1">
                <dt className={term}>{say({ key: "system.content.publish.liveWording" })}</dt>
                <dd className={wording}>{change.liveWording}</dd>
                <dt className={term}>
                  {say({ key: "system.content.publish.draftWording", values: { number } })}
                </dt>
                <dd className={`${wording} border-primary`}>{change.wording}</dd>
              </dl>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
