import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { FailedResult, useClient } from "@wellkin/client";
import { ErrorCode } from "@wellkin/core";
import {
  ActionMenu,
  Button,
  ConfirmDialog,
  errorToastText,
  toast,
  useText,
} from "@wellkin/core/web";
import { CircleAlert, ExternalLink, Play, Plus, X } from "lucide-react";
import { type ReactNode, useId, useRef, useState } from "react";
import { REFERENCE_LINKS_MAX, type Reference, referenceOf } from "../reference-links.ts";
import { useExerciseScope } from "./exercise-scope.tsx";
import type { Exercise } from "./exercises-query.ts";
import { ReferenceLinkDialog } from "./reference-link-dialog.tsx";
import {
  invalidateReferenceLinks,
  linkName,
  type ReferenceLink,
  referenceLinksQuery,
} from "./reference-links-query.ts";
import { type TrainingText, useTrainingText } from "./training-text.ts";

/** Which link the dialog is open for: a new one, or one by id. */
type Editing = { kind: "new" } | { kind: "edit"; id: string } | null;

/**
 * References: the exercise's links to videos and pages elsewhere, after its variations. Each
 * opens in a new tab; a video can also play here, loaded only once the user asks. Left out of a
 * system exercise without links or images. On the user's own exercise, or a system one in the
 * Training catalogue, links are added, edited and removed here. `children`, the exercise's reference images, follow the links.
 */
export function ReferenceLinks({
  exercise,
  children,
}: {
  exercise: Exercise;
  children?: ReactNode;
}) {
  const say = useTrainingText();
  const text = useText();
  const id = useId();
  const query = useQuery(referenceLinksQuery(useClient(), exercise.id));
  const [editing, setEditing] = useState<Editing>(null);
  const addButton = useRef<HTMLButtonElement>(null);
  const own = useExerciseScope().changes(exercise);
  if (query.isError) {
    return (
      <>
        <div role="alert" className="flex flex-wrap items-center gap-3">
          <CircleAlert aria-hidden className="text-error size-5" />
          <span>{say({ key: "modules.training.references.loadFailed" })}</span>
          <Button variant="secondary" onClick={() => void query.refetch()}>
            {text({ key: "core.actions.tryAgain" })}
          </Button>
        </div>
        {children}
      </>
    );
  }
  if (!query.isSuccess) return null;
  const links = query.data.items;
  if (links.length === 0 && !own && exercise.images.length === 0) return null;
  const full = links.length >= REFERENCE_LINKS_MAX;
  const edited = editing?.kind === "edit" ? links.find((link) => link.id === editing.id) : null;

  return (
    <section aria-labelledby={`${id}-references`} className="flex max-w-prose flex-col gap-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h3 id={`${id}-references`} className="text-xl">
          {say({ key: "modules.training.references.title" })}
        </h3>
        {own && !full && (
          <Button ref={addButton} variant="secondary" onClick={() => setEditing({ kind: "new" })}>
            <Plus aria-hidden className="size-5" />
            {say({ key: "modules.training.references.add" })}
          </Button>
        )}
      </div>
      {links.length === 0 ? (
        own && (
          <p className="text-text-muted">{say({ key: "modules.training.references.empty" })}</p>
        )
      ) : (
        <ul className="divide-border flex flex-col divide-y">
          {links.map((link) => (
            <ReferenceRow
              key={link.id}
              link={link}
              own={own}
              onEdit={() => setEditing({ kind: "edit", id: link.id })}
              onRemoved={() => addButton.current?.focus()}
            />
          ))}
        </ul>
      )}
      {own && full && (
        <p className="text-text-muted text-sm">
          {say({ key: "modules.training.references.full" })}
        </p>
      )}
      {children}
      {editing?.kind === "new" && (
        <ReferenceLinkDialog exercise={exercise.id} onClose={() => setEditing(null)} />
      )}
      {edited && (
        <ReferenceLinkDialog
          exercise={exercise.id}
          link={edited}
          onClose={() => setEditing(null)}
        />
      )}
    </section>
  );
}

interface ReferenceRowProps {
  link: ReferenceLink;
  own: boolean;
  onEdit: () => void;
  onRemoved: () => void;
}

/**
 * One link: its label or address, opening in a new tab, with its site's name. A link to one
 * video offers Play here, which loads the site's player under it; the link stays, so the video
 * is still reachable when the player fails. A link whose site is no longer allowed is plain text
 * with a note.
 */
function ReferenceRow({ link, own, onEdit, onRemoved }: ReferenceRowProps) {
  const say = useTrainingText();
  const menuButton = useRef<HTMLButtonElement>(null);
  const [playing, setPlaying] = useState(false);
  const [confirming, setConfirming] = useState(false);
  const remove = useRemoveLink(onRemoved);
  const reference = referenceOf(link.url);
  const name = linkName(link);
  return (
    <li className="flex flex-col gap-3 py-3">
      <div className="flex items-center justify-between gap-2">
        <LinkText link={link} reference={reference} />
        <div className="flex shrink-0 items-center gap-1">
          {reference?.embed && (
            <Button variant="secondary" onClick={() => setPlaying(!playing)}>
              {playing ? (
                <X aria-hidden className="size-5" />
              ) : (
                <Play aria-hidden className="size-5" />
              )}
              {say({
                key: playing
                  ? "modules.training.references.close"
                  : "modules.training.references.play",
              })}
            </Button>
          )}
          {own && (
            <ActionMenu
              ref={menuButton}
              label={
                {
                  key: "modules.training.references.actions",
                  values: { name },
                } satisfies TrainingText
              }
              items={[
                {
                  label: { key: "modules.training.references.edit" } satisfies TrainingText,
                  onSelect: onEdit,
                },
                {
                  label: { key: "modules.training.references.remove" } satisfies TrainingText,
                  onSelect: () => setConfirming(true),
                  destructive: true,
                },
              ]}
            />
          )}
        </div>
      </div>
      {playing && reference?.embed && (
        <iframe
          src={reference.embed}
          title={say({ key: "modules.training.references.player", values: { name } })}
          className="aspect-video w-full rounded-xl"
          allow="autoplay; encrypted-media; fullscreen; picture-in-picture"
          allowFullScreen
          referrerPolicy="strict-origin-when-cross-origin"
          // oxlint-disable-next-line react/iframe-missing-sandbox -- the players need both, and allow-same-origin only gives the player its own (other) origin: the escape the rule guards against needs a same-origin frame, which an allowlisted embed never is
          sandbox="allow-scripts allow-same-origin allow-presentation allow-popups"
        />
      )}
      {own && (
        <ConfirmDialog
          open={confirming}
          onOpenChange={setConfirming}
          returnFocusTo={menuButton}
          title={{ key: "modules.training.references.removeTitle" } satisfies TrainingText}
          description={
            {
              key: "modules.training.references.removeDescription",
              values: { name },
            } satisfies TrainingText
          }
          confirmLabel={{ key: "modules.training.references.removeConfirm" } satisfies TrainingText}
          onConfirm={() => remove.mutate(link.id)}
        />
      )}
    </li>
  );
}

/** The link itself, or, for a site no longer allowed, its text and why it doesn't open. */
function LinkText({ link, reference }: { link: ReferenceLink; reference: Reference | null }) {
  const say = useTrainingText();
  const name = linkName(link);
  if (reference === null) {
    return (
      <span className="flex min-w-0 flex-col">
        <span className="break-all">{name}</span>
        {link.label !== null && (
          <span className="text-text-muted text-sm break-all">{link.url}</span>
        )}
        <span className="text-text-muted text-sm">
          {say({ key: "modules.training.references.notAllowed" })}
        </span>
      </span>
    );
  }
  return (
    <span className="flex min-w-0 flex-col">
      <a
        href={link.url}
        target="_blank"
        rel="noopener noreferrer"
        className="text-primary inline-flex items-start gap-1 font-semibold break-all no-underline hover:underline"
      >
        {name}
        <ExternalLink aria-hidden className="mt-1 size-4 shrink-0" />
        <span className="sr-only">{say({ key: "modules.training.references.newTab" })}</span>
      </a>
      <span className="text-text-muted text-sm">{reference.site}</span>
    </span>
  );
}

/** Removes a link, then refetches; a failure offers Retry. */
function useRemoveLink(onRemoved: () => void) {
  const client = useClient();
  const queryClient = useQueryClient();
  const scope = useExerciseScope();
  const remove = useMutation({
    mutationFn: (id: string) => scope.removeLink(client, { id }),
    onSuccess: async () => {
      toast.success({ key: "modules.training.references.removed" } satisfies TrainingText);
      await invalidateReferenceLinks(queryClient);
      onRemoved();
    },
    onError: (error, id) => {
      const code = error instanceof FailedResult ? error.failure.code : ErrorCode.Internal;
      toast.error(errorToastText(code), { onRetry: () => remove.mutate(id) });
    },
  });
  return remove;
}
