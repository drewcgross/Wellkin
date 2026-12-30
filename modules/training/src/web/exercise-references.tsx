import { queryOptions, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  type Capabilities,
  FailedResult,
  useClient,
  valueOf,
  type WellkinClient,
} from "@wellkin/client";
import { ErrorCode, newEntityId, type TextDescriptor } from "@wellkin/core";
import {
  AddAction,
  Button,
  ConfirmDialog,
  DelayedSpinner,
  Dialog,
  errorToastText,
  type FieldErrorMessages,
  fieldErrorsFromFailure,
  toast,
  useClock,
  useText,
} from "@wellkin/core/web";
import { ImagePlus, LoaderCircle, X } from "lucide-react";
import { useRef, useState } from "react";
import {
  MAX_REFERENCE_IMAGES,
  ReferenceImageRule,
  SOURCE_IMAGE_MAX_BYTES,
} from "../reference-images.ts";
import { useExerciseScope } from "./exercise-scope.tsx";
import type { Exercise } from "./exercises-query.ts";
import {
  ACCEPTED_TYPES,
  prepareReferenceImage,
  SourceProblem,
  SourceRefused,
} from "./prepare-reference-image.ts";
import { type TrainingText, useTrainingText } from "./training-text.ts";

type Thumbnail = Exercise["images"][number];
type AddImageInput = Capabilities["modules.training.addExerciseImage"]["input"];

const SIZE_MB = String(SOURCE_IMAGE_MAX_BYTES / (1024 * 1024));

const PROBLEM_TEXT: Record<SourceProblem, TrainingText> = {
  [SourceProblem.WrongType]: { key: "modules.training.images.error.wrongType" },
  [SourceProblem.TooBig]: {
    key: "modules.training.images.error.tooBig",
    values: { size: SIZE_MB },
  },
  [SourceProblem.Unreadable]: { key: "modules.training.images.error.unreadable" },
};

/** What the server's refusal of an upload tells the user, by its rule. */
const serverMessages: FieldErrorMessages = {
  image: {
    [ReferenceImageRule.NotImage]: {
      key: "modules.training.images.error.unreadable",
    } satisfies TrainingText,
    [ReferenceImageRule.TooLarge]: {
      key: "modules.training.images.error.tooLarge",
    } satisfies TrainingText,
    [ReferenceImageRule.TooMany]: {
      key: "modules.training.images.full",
      values: { max: String(MAX_REFERENCE_IMAGES) },
    } satisfies TrainingText,
  },
};

const exerciseImageQuery = (client: WellkinClient, id: string) =>
  queryOptions({
    queryKey: ["modules.training.getExerciseImage", id],
    queryFn: ({ signal }) =>
      valueOf(client.invoke("modules.training.getExerciseImage", { id }, { signal })),
  });

/** Refetches the exercise, whose page lists its images' thumbnails. */
const refetchExercise = (queryClient: ReturnType<typeof useQueryClient>, id: string) =>
  queryClient.invalidateQueries({ queryKey: ["modules.training.getExercise", id] });

/**
 * An exercise's reference images, in its References after the links: thumbnails, each opening
 * the image in full, and on the user's own exercise, or a system one in the Training catalogue, a
 * way to remove each. Adding one is `AddImage`, with References' other add action. Left out when
 * there are none.
 */
export function ReferenceImages({ exercise }: { exercise: Exercise }) {
  const say = useTrainingText();
  const own = useExerciseScope().changes(exercise);
  const [open, setOpen] = useState<number | null>(null);
  if (exercise.images.length === 0) return null;
  const count = String(exercise.images.length);
  const opened = open === null ? undefined : exercise.images[open];
  return (
    <>
      <ul className="flex flex-wrap gap-3">
        {exercise.images.map((image, index) => (
          <li key={image.id} className="relative">
            <button
              type="button"
              onClick={() => setOpen(index)}
              className="border-border hover:border-primary block size-28 overflow-hidden rounded-lg border"
            >
              <img
                src={image.thumbnail}
                alt={say({
                  key: "modules.training.images.open",
                  values: { number: String(index + 1), count },
                })}
                className="size-full object-cover"
              />
            </button>
            {own && <RemoveImage exercise={exercise.id} image={image} number={index + 1} />}
          </li>
        ))}
      </ul>
      {opened && open !== null && (
        <Dialog
          title={say({
            key: "modules.training.images.viewTitle",
            values: { name: exercise.name, number: String(open + 1), count },
          })}
          onClose={() => setOpen(null)}
        >
          <FullImage image={opened} number={open + 1} count={count} />
        </Dialog>
      )}
    </>
  );
}

/** The image in full, loaded when it opens: a spinner meanwhile, and Try again if it fails. */
function FullImage({ image, number, count }: { image: Thumbnail; number: number; count: string }) {
  const say = useTrainingText();
  const text = useText();
  const query = useQuery(exerciseImageQuery(useClient(), image.id));
  const alt = say({
    key: "modules.training.images.open",
    values: { number: String(number), count },
  });
  if (query.isSuccess) {
    return (
      <img
        src={query.data.image}
        alt={alt}
        width={query.data.width}
        height={query.data.height}
        className="h-auto max-h-[70dvh] w-full rounded-lg object-contain"
      />
    );
  }
  if (query.isError) {
    return (
      <div role="alert" className="flex flex-wrap items-center gap-3">
        <span>{say({ key: "modules.training.images.loadFailed" })}</span>
        <Button variant="secondary" onClick={() => void query.refetch()}>
          {text({ key: "core.actions.tryAgain" })}
        </Button>
      </div>
    );
  }
  return <DelayedSpinner className="min-h-40" />;
}

/**
 * Add an image on an exercise changed here: a dialog that gives the limits, and on a system
 * exercise the licensing duty, before the file is chosen. The file is checked and shrunk in the
 * browser, then uploaded, and shows once kept, closing the dialog. A refused file says why in the
 * dialog; a failed upload offers Retry, which sends the same image under the same id, so it is
 * added once. Left out once the exercise holds as many images as it can.
 */
export function AddImage({ exercise }: { exercise: Exercise }) {
  const say = useTrainingText();
  const text = useText();
  const client = useClient();
  const clock = useClock();
  const queryClient = useQueryClient();
  const scope = useExerciseScope();
  const input = useRef<HTMLInputElement>(null);
  const [adding, setAdding] = useState(false);
  const [problem, setProblem] = useState<TextDescriptor | null>(null);
  const [preparing, setPreparing] = useState(false);
  const close = () => {
    setAdding(false);
    setProblem(null);
  };
  const add = useMutation({
    mutationFn: (sent: AddImageInput) => scope.addImage(client, sent),
    onSuccess: async () => {
      toast.success({ key: "modules.training.images.added" } satisfies TrainingText);
      close();
      await refetchExercise(queryClient, exercise.id);
    },
    onError: (error, sent) => {
      const refused =
        error instanceof FailedResult
          ? fieldErrorsFromFailure(error.failure, serverMessages).image
          : undefined;
      if (refused) {
        setProblem(refused);
        return;
      }
      const code = error instanceof FailedResult ? error.failure.code : ErrorCode.Internal;
      toast.error(errorToastText(code), { action: { kind: "retry", run: () => add.mutate(sent) } });
    },
  });
  const busy = preparing || add.isPending;

  async function upload(file: File | undefined) {
    if (!file) return;
    setProblem(null);
    setPreparing(true);
    try {
      const image = await prepareReferenceImage(file);
      add.mutate({ id: newEntityId(clock), exercise: exercise.id, image });
    } catch (failure) {
      if (!(failure instanceof SourceRefused)) throw failure;
      setProblem(PROBLEM_TEXT[failure.problem]);
    } finally {
      setPreparing(false);
    }
  }

  if (exercise.images.length >= MAX_REFERENCE_IMAGES) return null;
  return (
    <>
      <AddAction
        label={{ key: "modules.training.images.add" } satisfies TrainingText}
        onClick={() => setAdding(true)}
      />
      {adding && (
        <Dialog title={say({ key: "modules.training.images.addTitle" })} onClose={close}>
          <div className="flex flex-col gap-3">
            <p>
              {say({
                key: "modules.training.images.limits",
                values: { max: String(MAX_REFERENCE_IMAGES), size: SIZE_MB },
              })}
            </p>
            {scope.system && (
              <p className="text-text-muted">
                {say({ key: "modules.training.administration.images.licence" })}
              </p>
            )}
            <p role="alert" className="text-error empty:hidden">
              {problem && text(problem)}
            </p>
          </div>
          <input
            ref={input}
            type="file"
            accept={ACCEPTED_TYPES}
            hidden
            onChange={(event) => {
              void upload(event.target.files?.[0]);
              // Cleared, so choosing the same file again still counts.
              event.target.value = "";
            }}
          />
          <div className="border-border flex flex-wrap justify-end gap-3 border-t pt-6">
            <Button variant="secondary" onClick={close}>
              {text({ key: "core.actions.cancel" })}
            </Button>
            <Button
              aria-disabled={busy}
              onClick={() => {
                if (!busy) input.current?.click();
              }}
            >
              {busy ? (
                <LoaderCircle aria-hidden className="size-5 animate-spin" />
              ) : (
                <ImagePlus aria-hidden className="size-5" />
              )}
              {say({ key: "modules.training.images.choose" })}
            </Button>
          </div>
        </Dialog>
      )}
    </>
  );
}

/** Remove one image, after a confirm that says it is deleted for good. */
function RemoveImage({
  exercise,
  image,
  number,
}: {
  exercise: string;
  image: Thumbnail;
  number: number;
}) {
  const say = useTrainingText();
  const client = useClient();
  const queryClient = useQueryClient();
  const scope = useExerciseScope();
  const remove = useMutation({
    mutationFn: () => scope.removeImage(client, { id: image.id }),
    onSuccess: async () => {
      toast.success({ key: "modules.training.images.removed" } satisfies TrainingText);
      await refetchExercise(queryClient, exercise);
    },
    onError: (error) => {
      const code = error instanceof FailedResult ? error.failure.code : ErrorCode.Internal;
      toast.error(errorToastText(code), { action: { kind: "retry", run: () => remove.mutate() } });
    },
  });
  const values = { number: String(number) };
  return (
    <ConfirmDialog
      trigger={
        <button
          type="button"
          aria-label={say({ key: "modules.training.images.remove", values })}
          aria-disabled={remove.isPending}
          className="bg-surface text-text-muted hover:text-text border-border absolute -top-3 -right-3 inline-flex size-11 items-center justify-center rounded-full border shadow-sm"
        >
          <X aria-hidden className="size-4" />
        </button>
      }
      title={{ key: "modules.training.images.removeTitle", values } satisfies TrainingText}
      description={{ key: "modules.training.images.removeDescription" } satisfies TrainingText}
      confirmLabel={{ key: "modules.training.images.removeAction" } satisfies TrainingText}
      onConfirm={() => {
        if (!remove.isPending) remove.mutate();
      }}
    />
  );
}
