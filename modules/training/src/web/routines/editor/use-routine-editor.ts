import { newEntityId, type UnitSystem } from "@wellkin/core";
import { useClock } from "@wellkin/core/web";
import { useQueryClient } from "@tanstack/react-query";
import { useClient } from "@wellkin/client";
import { type RefObject, useEffect, useRef, useState } from "react";
import { StepKind } from "../../../routine/routine-document.ts";
import { isReady } from "../../../routine/routine-readiness.ts";
import { seriesShapeOf } from "../../../routine/series-shape.ts";
import type { Available } from "../../equipment-query.ts";
import type { Exercise, ExerciseSummary } from "../../exercises-query.ts";
import { type TrainingText, useTrainingText } from "../../training-text.ts";
import { useRoutineScope } from "../routine-scope.tsx";
import { type Routine, routineQuery } from "../routines-query.ts";
import { useStepView } from "../step-view.ts";
import { useEditorWidth } from "../use-narrow-page.ts";
import type { DraftAny, DraftSupporting } from "./draft-steps.ts";
import { blockedBy, brokenRules } from "./draft-readiness.ts";
import type { Editor } from "./editor-context.ts";
import { ADD_EXERCISE, exerciseField } from "../field-anchor.ts";
import {
  discarded,
  edit,
  type EditorState,
  editUndoably,
  exerciseAt,
  isDirty,
  opened,
  stepToUndo,
  undoLast,
} from "./editor-state.ts";
import { draftOf, EMPTY_DRAFT, exerciseIdsIn, type RoutineDraft } from "./routine-draft.ts";
import { placeTrail } from "./place-trail.ts";
import {
  addExercise,
  addSupporting,
  type Destination,
  duplicateStep,
  END,
  fullAt,
  seriesAt,
} from "./step-operations.ts";
import { hasRoom } from "./routine-room.ts";
import { addSeries } from "./series-operations.ts";
import { everyStep, findStep } from "./step-places.ts";
import {
  areSetsOwn,
  instructionField,
  partsOf,
  recoveryField,
  setsField,
  timeField,
} from "./unusable-text.ts";
import { useFocusNext } from "./use-focus-next.ts";
import { orRetry, useKnownExercises } from "./use-known-exercises.ts";
import { useSaveRoutine } from "./use-save-routine.ts";
import { adoptCurrent, isLeftToReview, takeExercise, valuesAtStake } from "./step-exercise.ts";

const NOT_SAVED = { exercises: [] } as const;

/** Gives `id` first and then `nextId`'s, so a new step's id is known before it is made. */
const startingWith = (id: string, nextId: () => string) => {
  const first = [id];
  return () => first.pop() ?? nextId();
};

/** `place` while `draft` has it: a step gone, or a series with no room, leaves the end. */
function placeIn(draft: RoutineDraft, place: Destination): Destination {
  if (place.kind === "replace") return exerciseAt(draft, place.stepId) ? place : END;
  const series = seriesAt(draft, place);
  if (series !== undefined) return hasRoom(series) ? place : END;
  return place.kind === "after" && findStep(draft, place.stepId) !== undefined ? place : END;
}

/** The steps `open` to edit set by set, but for one whose number of sets has to be put right. */
const openIn = (draft: RoutineDraft, open: ReadonlySet<string>): ReadonlySet<string> =>
  new Set([...open].filter((id) => draft.unusable[setsField({ id })] === undefined));

/** Whether `sent` had the exercise of the step `id` as `draft` has it. */
const sentAs = (draft: RoutineDraft, sent: RoutineDraft, id: string): boolean =>
  draft.versions[id] === sent.versions[id] &&
  exerciseAt(draft, id)?.exerciseId === exerciseAt(sent, id)?.exerciseId;

/** The draft after `sent` was stored as `routine`, with anything changed while it was saving. */
function draftAfterSave(draft: RoutineDraft, sent: RoutineDraft, routine: Routine): RoutineDraft {
  if (draft === sent) return { ...draftOf(routine), aims: draft.aims };
  const saved = new Set(everyStep(routine.steps).map(({ id }) => id));
  const versions = Object.entries(draft.versions).filter(
    ([id]) => !saved.has(id) || !sentAs(draft, sent, id),
  );
  // A step now saved is its own source, for any copy of it made since.
  const copies = Object.entries(draft.copies).filter(([id]) => !saved.has(id));
  return { ...draft, versions: Object.fromEntries(versions), copies: Object.fromEntries(copies) };
}

/** The routine being edited, what can be done to it, and saving it. */
export function useRoutineEditor({
  opened: first,
  unitSystem,
  available,
  form,
  onCreated,
  isLibraryOpen,
  onAddTo,
  onReplacementChosen,
}: {
  /** The routine to edit; null for a new one. */
  opened: Routine | null;
  unitSystem: UnitSystem;
  available: Available | undefined;
  form: RefObject<HTMLFormElement | null>;
  onCreated: (id: string) => void;
  isLibraryOpen: boolean;
  /** Where to add was chosen from a step, so the library is wanted. */
  onAddTo: () => void;
  /** The exercise to replace one with was chosen, so the library is done with. */
  onReplacementChosen: () => void;
}) {
  const say = useTrainingText();
  const clock = useClock();
  const client = useClient();
  const queryClient = useQueryClient();
  const width = useEditorWidth();
  const nextId = () => newEntityId(clock);
  const focusNext = useFocusNext(form);
  const [routine, setRoutine] = useState(first);
  const [state, setState] = useState<EditorState<TrainingText>>(() =>
    opened(first === null ? EMPTY_DRAFT : draftOf(first)),
  );
  const [openSteps, setOpenSteps] = useState<ReadonlySet<string>>(new Set());
  const [openNotes, setOpenNotes] = useState<ReadonlySet<string>>(new Set());
  const [chosen, setDestination] = useState<Destination>(END);
  const [trail] = useState(placeTrail);
  const [reviewing, setReviewing] = useState<string | null>(null);
  const [replacing, setReplacing] = useState<{ stepId: string; exercise: Exercise } | null>(null);
  const { system } = useRoutineScope();
  const [isHiding, setHiding] = useState(false);
  const [isNameAsked, setNameAsked] = useState(false);
  const { exercises, current } = useKnownExercises((routine ?? NOT_SAVED).exercises);
  const view = useStepView({ exercises }, unitSystem, available);
  const { draft } = state;
  const destination = placeIn(draft, chosen);
  /** The draft as it is by the time something asked for arrives. */
  const latestDraft = useRef(draft);
  useEffect(() => {
    latestDraft.current = draft;
  });

  /** Resolves once every exercise added before has landed, so they keep their order. */
  const adding = useRef(Promise.resolve());

  const nameOfExercise = (id: string) =>
    view.exerciseOf(id)?.name ?? say({ key: "modules.training.routines.exercise.removed" });
  const nameOf = (step: DraftAny): string => {
    if (step.kind === StepKind.Exercise) return nameOfExercise(step.exerciseId);
    if (step.kind !== StepKind.Series) {
      return say({ key: `modules.training.routines.step.${step.kind}` });
    }
    const shape = seriesShapeOf(step.steps, (id) => view.exerciseOf(id)?.activityKind ?? null);
    return say({ key: `modules.training.routines.series.${shape}` });
  };

  const setOpen = (stepId: string, isOpen: boolean) =>
    setOpenSteps(
      (was) => new Set([...was].filter((id) => id !== stepId).concat(isOpen ? stepId : [])),
    );

  /** Shows `field`, opening the step it is closed in, and moves focus to it. */
  const reveal = (field: string) => {
    const { id, part } = partsOf(field);
    const holder = draft.steps.find((each) => "sets" in each && each.sets.some((s) => s.id === id));
    const step = exerciseAt(draft, holder?.id ?? id);
    if (field === exerciseField(id)) {
      // Its exercise shows whether its sets are open or not.
      focusNext(field);
      return;
    }
    if (step !== undefined && areSetsOwn(step, draft.unusable)) setOpen(step.id, true);
    const firstSet = step?.sets[0];
    // The recovery all its sets share is the step's own, edited in the field of the first set's.
    const isShared = id === step?.id && part === "recovery" && firstSet !== undefined;
    focusNext(isShared ? recoveryField(firstSet.id) : field);
  };

  const saving = useSaveRoutine({
    routine,
    nextId,
    nameOfExercise,
    onSaved: (saved, sent) => {
      setRoutine(saved);
      setNameAsked(false);
      setState((was) => ({
        ...was,
        saved: draftOf(saved),
        draft: draftAfterSave(was.draft, sent, saved),
        undo: null,
      }));
      if (routine === null) onCreated(saved.id);
    },
    onExerciseChanged: async (id) => {
      let isToReview = false;
      await orRetry(async () => {
        const [exercise] = await current([id]);
        if (exercise === undefined) return;
        isToReview = isLeftToReview(adoptCurrent(latestDraft.current, exercise), exercise);
        setState((was) => edit(was, (now) => adoptCurrent(now, exercise)));
      });
      return { isToReview };
    },
    onReload: (id) => void reload(id),
  });
  const reload = (id: string) =>
    orRetry(async () => {
      const latest = await queryClient.fetchQuery({
        ...routineQuery(client, id),
        staleTime: 0,
      });
      setRoutine(latest);
      setState((was) => ({ ...opened(draftOf(latest)), generation: was.generation + 1 }));
      saving.clearFailure();
      if (routine === null) onCreated(latest.id);
    });

  /** Changes the draft as the user asks: a save that failed is no longer about it. */
  const changeState = (change: (was: typeof state) => typeof state) => {
    saving.clearFailure();
    setState(change);
  };

  const addTo = (place: Destination) => {
    setDestination(place);
    onAddTo();
  };

  /** Puts `exercise` in the step `stepId`, and focus on it. */
  const replaceWith = (stepId: string, exercise: Exercise) => {
    const step = findStep(latestDraft.current, stepId);
    setReplacing(null);
    if (step === undefined) return;
    changeState((was) =>
      editUndoably(was, (before) => takeExercise(before, stepId, exercise), {
        done: {
          key: "modules.training.routines.libraryChange.done.replaced",
          values: { name: nameOf(step), other: exercise.name },
        },
        stepId,
      }),
    );
    focusNext(stepId);
  };

  const editor: Editor = {
    draft,
    broken: brokenRules(draft),
    generation: state.generation,
    marked: state.undo?.stepId ?? null,
    width,
    view,
    nextId,
    change: (change) => changeState((was) => edit(was, change)),
    changeUndoably: (change, done) => changeState((was) => editUndoably(was, change, done)),
    openSteps: openIn(draft, openSteps),
    setOpen,
    openNotes,
    openNote: (field) => setOpenNotes((was) => new Set(was).add(field)),
    nameOf,
    duplicate: (step) => {
      const stepId = nextId();
      changeState((was) =>
        editUndoably(
          was,
          (before) => duplicateStep(before, step.id, startingWith(stepId, nextId))?.draft ?? before,
          {
            done: {
              key: "modules.training.routines.editor.done.duplicated",
              values: { name: nameOf(step) },
            },
            stepId,
          },
        ),
      );
    },
    addAfter: (stepId) => addTo({ kind: "after", stepId }),
    addToSeries: (seriesId) => addTo({ kind: "series", seriesId }),
    replace: (stepId) => addTo({ kind: "replace", stepId }),
    review: setReviewing,
    addingTo: seriesAt(draft, destination)?.id ?? null,
    isLibraryOpen,
    focusNext,
  };

  return {
    editor,
    routine,
    isNew: routine === null,
    isDirty: isDirty(state),
    // A new routine isn't told off for having no name before it is saved.
    isNameAsked: isNameAsked || routine !== null,
    reveal,
    destination,
    used: exerciseIdsIn(draft.steps),
    addToEnd: () => setDestination(END),
    /** Adds the exercise at the destination, or replaces that with it, asking first if values go. */
    add: ({ id, name }: ExerciseSummary) => {
      const addNow = async () => {
        const [exercise] = await current([id]);
        if (exercise === undefined) return;
        if (destination.kind === "replace") {
          if (!trail.claim(destination)) return;
          const { stepId: replaced } = destination;
          setDestination(END);
          onReplacementChosen();
          const { removed } = valuesAtStake(latestDraft.current, replaced, exercise);
          if (removed.length === 0) replaceWith(replaced, exercise);
          else setReplacing({ stepId: replaced, exercise });
          return;
        }
        const stepId = nextId();
        const place = trail.latest(destination);
        changeState((was) =>
          editUndoably(
            was,
            (before) => {
              const to = placeIn(before, place);
              // One added just before may have taken the last of the room.
              if (fullAt(before, to) !== null) return before;
              return addExercise(before, exercise, to, startingWith(stepId, nextId)).draft;
            },
            {
              done: { key: "modules.training.routines.editor.done.added", values: { name } },
              stepId,
            },
          ),
        );
        if (place.kind !== "after") return;
        const next = trail.follow(place, stepId);
        setDestination((was) => (was === place ? next : was));
      };
      adding.current = adding.current.then(() => orRetry(addNow));
      return adding.current;
    },
    addSupporting: (kind: DraftSupporting["kind"]) => {
      const stepId = nextId();
      const name = say({ key: `modules.training.routines.step.${kind}` });
      changeState((was) =>
        editUndoably(was, (before) => addSupporting(before, kind, () => stepId).draft, {
          done: { key: "modules.training.routines.editor.done.added", values: { name } },
          stepId,
        }),
      );
      // What it needs next is typed, so focus goes there.
      focusNext(kind === StepKind.Instruction ? instructionField(stepId) : timeField(stepId));
    },
    /** Adds an empty series, and points the library at it. */
    addSeries: () => {
      const id = nextId();
      const name = say({ key: "modules.training.routines.series.series" });
      changeState((was) =>
        editUndoably(was, (before) => addSeries(before, id), {
          done: { key: "modules.training.routines.editor.done.added", values: { name } },
          stepId: id,
        }),
      );
      addTo({ kind: "series", seriesId: id });
    },
    /** The replacement waiting for a yes, as values typed go with it. */
    replacing: replacing && {
      ...replacing,
      onReplace: () => replaceWith(replacing.stepId, replacing.exercise),
      onCancel: () => {
        setReplacing(null);
        focusNext(exerciseField(replacing.stepId));
      },
    },
    /** The step whose exercise's changes are being reviewed. */
    reviewing:
      reviewing === null
        ? null
        : {
            stepId: reviewing,
            onClose: () => setReviewing(null),
          },
    undo: state.undo && {
      message: state.undo.done,
      onUndo: () => {
        focusNext(stepToUndo(state) ?? ADD_EXERCISE);
        setState(undoLast);
        // An exercise taken back is no longer a place: the one it was added at is again.
        const wasThere =
          chosen.kind === "after" &&
          state.undo !== null &&
          findStep(state.undo.before, chosen.stepId) !== undefined;
        const before = wasThere ? undefined : trail.takeBack(chosen);
        if (before !== undefined) setDestination(before);
      },
    },
    discard: () => {
      setState(discarded);
      setNameAsked(false);
      saving.clearFailure();
    },
    save: () => {
      if (saving.isSaving) return;
      const blocked = blockedBy(draft);
      if (blocked === null) {
        // Users find a system routine only while it is ready and not retired.
        const isFound = system && routine?.ready === true && routine.retiredAt === null;
        if (isFound && !isReady(draft, view.isRemoved)) setHiding(true);
        else saving.save(draft);
        return;
      }
      setNameAsked(true);
      reveal(blocked);
    },
    saving,
    /** Whether a save waits for a yes, as it would hide the routine from users. */
    isHiding,
    setHiding,
  };
}
