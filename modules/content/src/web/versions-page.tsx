import { useInfiniteQuery, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useClient, valueOf } from "@wellkin/client";
import type { DescriptorOf } from "@wellkin/core";
import {
  ActionMenu,
  Button,
  ConfirmDialog,
  errorToastText,
  PageLoad,
  type PageQuery,
  toast,
  useText,
} from "@wellkin/core/web";
import { CircleAlert, LoaderCircle, Plus } from "lucide-react";
import { type RefObject, useRef, useState } from "react";
import { Link, useParams } from "react-router";
import type { ContentMessages } from "../../messages.ts";
import { DescribeDraftSheet, NewDraftSheet } from "./draft-sheets.tsx";
import { ownersQuery } from "./owners-query.ts";
import { usePreview } from "./preview.tsx";
import { MakeLiveSheet, PublishSheet } from "./publish-sheet.tsx";
import { VersionStateLabel } from "./version-state-label.tsx";
import { failureCode, invalidateContent, type Version, versionsQuery } from "./versions-query.ts";

type ContentText = DescriptorOf<ContentMessages>;

/**
 * An owner's content versions at `/system/content/<owner>`: its live version, then every draft
 * and past version newest first, with its number, description and state. Drafts are created only
 * from New draft. Every version can be previewed from its ⋯ menu; each draft can also be
 * described, published or discarded there, and a past version made live.
 */
export function VersionsPage() {
  const owner = useParams().owner ?? "";
  const client = useClient();
  const owners = useQuery(ownersQuery(client));
  const versions = useInfiniteQuery(versionsQuery(client, owner));
  const listed = owners.data?.items.find((item) => item.owner === owner);
  const page: PageQuery<{ name: string }> =
    owners.status === "success" && versions.status === "success" && listed
      ? { status: "success", data: { name: listed.name }, refetch: () => versions.refetch() }
      : {
          status: owners.isError || versions.isError || owners.isSuccess ? "error" : "pending",
          refetch: () => Promise.all([owners.refetch(), versions.refetch()]),
        };
  return (
    <PageLoad query={page}>
      {({ name }) => (
        <Versions
          owner={owner}
          ownerNameKey={name}
          items={versions.data?.pages.flatMap((item) => item.items) ?? []}
          more={versions}
        />
      )}
    </PageLoad>
  );
}

interface VersionsProps {
  owner: string;
  ownerNameKey: string;
  items: readonly Version[];
  more: Pick<
    ReturnType<typeof useInfiniteQuery>,
    | "hasNextPage"
    | "isFetchingNextPage"
    | "isFetchNextPageError"
    | "fetchNextPage"
    | "isError"
    | "isFetching"
  >;
}

function Versions({ owner, ownerNameKey, items, more }: VersionsProps) {
  const text = useText();
  const say = (descriptor: ContentText) => text(descriptor);
  const ownerName = text({ key: ownerNameKey });
  const [creating, setCreating] = useState(false);
  const [describing, setDescribing] = useState<Version | null>(null);
  const [publishing, setPublishing] = useState<Version | null>(null);
  const [makingLive, setMakingLive] = useState<Version | null>(null);
  const headingRef = useRef<HTMLHeadingElement>(null);
  const live = items.find((item) => item.state === "live");
  const failed = more.isError && !more.isFetching;

  return (
    <div className="flex max-w-4xl flex-col gap-6">
      <nav aria-label={say({ key: "system.content.breadcrumb" })}>
        <ol className="text-primary flex gap-2 font-semibold">
          <li>
            <Link
              to="/system/content"
              className="inline-flex min-h-11 items-center hover:underline"
            >
              {say({ key: "system.content.studio" })}
            </Link>
          </li>
          <li aria-current="page" className="text-text-muted flex min-h-11 items-center gap-2">
            <span aria-hidden>/</span>
            {ownerName}
          </li>
        </ol>
      </nav>
      <div className="flex flex-wrap items-center justify-between gap-4">
        <h1 ref={headingRef} tabIndex={-1} className="text-3xl">
          {say({ key: "system.content.versions.title", values: { owner: ownerName } })}
        </h1>
        <Button onClick={() => setCreating(true)}>
          <Plus aria-hidden className="size-5" />
          {say({ key: "system.content.newDraft.action" })}
        </Button>
      </div>
      <section className="bg-selected/50 flex flex-col gap-1 rounded-xl px-6 py-4">
        <h2 className="text-base font-semibold">
          {say({ key: "system.content.versions.liveHeading" })}
        </h2>
        {live ? (
          <>
            <p className="flex items-center gap-3 text-2xl font-bold">
              {say({
                key: "system.content.versions.versionNumber",
                values: { number: String(live.number) },
              })}
              <VersionStateLabel state="live" />
            </p>
            {live.description && <p>{live.description}</p>}
          </>
        ) : (
          <p>{say({ key: "system.content.versions.noLive" })}</p>
        )}
      </section>
      {items.length === 0 ? (
        <p className="text-text-muted">{say({ key: "system.content.versions.empty" })}</p>
      ) : (
        <VersionsTable
          items={items}
          onDescribe={setDescribing}
          onPublish={setPublishing}
          onMakeLive={setMakingLive}
          headingRef={headingRef}
        />
      )}
      {failed && (
        <div role="alert" className="flex flex-wrap items-center gap-3">
          <CircleAlert aria-hidden className="text-error size-5" />
          <span>{say({ key: "system.content.versions.loadFailed" })}</span>
          <Button variant="secondary" onClick={() => void more.fetchNextPage()}>
            {text({ key: "core.actions.tryAgain" })}
          </Button>
        </div>
      )}
      {more.hasNextPage && !failed && (
        <Button
          variant="secondary"
          className="self-start"
          disabled={more.isFetchingNextPage}
          onClick={() => void more.fetchNextPage()}
        >
          {more.isFetchingNextPage && <LoaderCircle aria-hidden className="size-5 animate-spin" />}
          {say({ key: "system.content.versions.showEarlier" })}
        </Button>
      )}
      {creating && (
        <NewDraftSheet owner={owner} ownerName={ownerName} onClose={() => setCreating(false)} />
      )}
      {describing && <DescribeDraftSheet draft={describing} onClose={() => setDescribing(null)} />}
      {publishing && (
        <PublishSheet
          draft={publishing}
          ownerName={ownerName}
          onClose={() => setPublishing(null)}
          onPublished={() => headingRef.current?.focus()}
        />
      )}
      {makingLive && (
        <MakeLiveSheet
          version={makingLive}
          ownerName={ownerName}
          onClose={() => setMakingLive(null)}
          onMadeLive={() => headingRef.current?.focus()}
        />
      )}
    </div>
  );
}

interface VersionsTableProps {
  items: readonly Version[];
  onDescribe: (draft: Version) => void;
  onPublish: (draft: Version) => void;
  onMakeLive: (past: Version) => void;
  /** Takes focus once a draft is discarded, as its row and ⋯ button are gone. */
  headingRef: RefObject<HTMLHeadingElement | null>;
}

function VersionsTable({
  items,
  onDescribe,
  onPublish,
  onMakeLive,
  headingRef,
}: VersionsTableProps) {
  const text = useText();
  const say = (descriptor: ContentText) => text(descriptor);
  const client = useClient();
  const queryClient = useQueryClient();
  const [discarding, setDiscarding] = useState<Version | null>(null);
  const preview = usePreview();
  const menus = useRef(new Map<string, HTMLButtonElement>());
  const returnFocusTo = useRef<HTMLElement | null>(null);
  const discard = useMutation({
    mutationFn: (draft: Version) =>
      valueOf(client.invoke("system.content.discardDraft", { id: draft.id })),
    onSuccess: async (_, draft) => {
      toast.success({
        key: "system.content.discard.discarded",
        values: { number: String(draft.number) },
      } satisfies ContentText);
      await invalidateContent(queryClient);
    },
    onError: (error, draft) =>
      toast.error(errorToastText(failureCode(error)), { onRetry: () => discard.mutate(draft) }),
  });
  const th = "text-text-muted px-3 py-3 text-start font-semibold";

  return (
    <div className="border-border bg-surface rounded-xl border px-3">
      <table className="w-full border-collapse">
        <caption className="sr-only">{say({ key: "system.content.versions.list" })}</caption>
        <thead>
          <tr className="border-border border-b">
            <th scope="col" className={th}>
              {say({ key: "system.content.versions.number" })}
            </th>
            <th scope="col" className={th}>
              {say({ key: "system.content.versions.description" })}
            </th>
            <th scope="col" className={th}>
              {say({ key: "system.content.versions.state" })}
            </th>
            <td />
          </tr>
        </thead>
        <tbody>
          {items.map((version) => {
            const number = String(version.number);
            return (
              <tr key={version.id} className="border-border border-b last:border-b-0">
                <th scope="row" className="px-3 py-3 text-start font-bold">
                  <Link
                    to={`/system/content/${version.owner}/${version.id}`}
                    className="text-primary inline-flex min-h-11 items-center hover:underline"
                  >
                    {say({ key: "system.content.versions.versionNumber", values: { number } })}
                  </Link>
                </th>
                <td className="px-3 py-3">
                  {version.description ?? (
                    <span className="text-text-muted">
                      {say({ key: "system.content.versions.noDescription" })}
                    </span>
                  )}
                </td>
                <td className="px-3 py-3">
                  <VersionStateLabel state={version.state} />
                </td>
                <td className="w-11 py-1 text-end">
                  <ActionMenu
                    ref={(button) => {
                      if (button) menus.current.set(version.id, button);
                      else menus.current.delete(version.id);
                    }}
                    label={
                      {
                        key: "system.content.versions.actions",
                        values: { number },
                      } satisfies ContentText
                    }
                    items={[
                      {
                        label: { key: "system.content.preview.action" } satisfies ContentText,
                        onSelect: () =>
                          preview.start({ owner: version.owner, version: version.id }),
                      },
                      ...(version.state === "draft"
                        ? [
                            {
                              label: {
                                key: "system.content.describe.action",
                              } satisfies ContentText,
                              onSelect: () => onDescribe(version),
                            },
                            {
                              label: {
                                key: "system.content.publish.action",
                              } satisfies ContentText,
                              onSelect: () => onPublish(version),
                            },
                            {
                              label: {
                                key: "system.content.discard.action",
                              } satisfies ContentText,
                              onSelect: () => {
                                returnFocusTo.current = menus.current.get(version.id) ?? null;
                                setDiscarding(version);
                              },
                            },
                          ]
                        : version.state === "past"
                          ? [
                              {
                                label: {
                                  key: "system.content.makeLive.action",
                                } satisfies ContentText,
                                onSelect: () => onMakeLive(version),
                              },
                            ]
                          : []),
                    ]}
                  />
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
      <ConfirmDialog
        open={discarding !== null}
        onOpenChange={(open) => {
          if (!open) setDiscarding(null);
        }}
        returnFocusTo={returnFocusTo}
        title={
          {
            key: "system.content.discard.title",
            values: { number: String(discarding?.number ?? "") },
          } satisfies ContentText
        }
        description={{ key: "system.content.discard.description" } satisfies ContentText}
        confirmLabel={{ key: "system.content.discard.action" } satisfies ContentText}
        onConfirm={() => {
          if (!discarding) return;
          returnFocusTo.current = headingRef.current;
          discard.mutate(discarding);
        }}
      />
    </div>
  );
}
