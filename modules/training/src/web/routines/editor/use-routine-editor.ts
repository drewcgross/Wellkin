import { newEntityId, type UnitSystem } from "@wellkin/core";
import { useClock } from "@wellkin/core/web";
import { useQueryClient } from "@tanstack/react-query";
import { useClient } from "@wellkin/client";
import { type RefObject, useRef, useState } from "react";
import { StepKind } from "../../../routine/routine-document.ts";
import { seriesShapeOf } from "../../../routine/series-shape.ts";
import type { Available } from "../../equipment-query.ts";
import type { ExerciseSummary } from "../../exercises-query.ts";
import { type TrainingText, useTrainingText } from "../../training-text.ts";
import { type Routine, routineQuery } from "../routines-query.ts";
import { useStepView } from "../step-view.ts";
import { useEditorWidth } from "../use-narrow-page.ts";
import type { DraftAny, DraftSupporting } from "./draft-steps.ts";
import { blockedBy, brokenRules } from "./draft-readiness.ts";
import type { Editor } from "./editor-context.ts";
import { ADD_EXERCISE } from "./field-anchor.ts";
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
import {
  addExercise,
  addSupporting,
  adoptCurrent,
  type Destination,
  duplicateStep,
  END,
  exercisesOfStep,
  seriesAt,
} from "./step-operations.ts";
import { addSeries, hasRoom } from "./series-operations.ts";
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

const NOT_SAVED = { exercises: [] } as const;

/** Gives `id` first and then `nextId`'s, so a new step's id is known before it is made. */
const startingWith = (id: string, nextId: () => string) => {
  const first = [id];
  return () => first.pop() ?? nextId();
};

/** Where to add after an exercise was added at a place: the next one follows it. */
const NEXT_PLACE = new WeakMap<Destination, Destination>();

/** The place each of those followed, for Undo to go back to. */
const PLACE_BEFORE = new WeakMap<Destination, Destination>();

/** `place`, or after the last exercise added there since. */
function latestPlace(place: Destination): Destination {
  const next = NEXT_PLACE.get(place);
  return next === undefined ? place : latestPlace(next);
}

/** `place` while `draft` has it: a step gone, or a series with no room, leaves the end. */
function placeIn(draft: RoutineDraft, place: Destination): Destination {
  const series = seriesAt(draft, place);
  if (series !== undefined) return hasRoom(series) ? place : END;
  return place.kind === "after" && findStep(draft, place.stepId) !== undefined ? place : END;
}

/** The steps `open` to edit set by set, but for one whose number of sets has to be put right. */
const openIn = (draft: RoutineDraft, open: ReadonlySet<string>): ReadonlySet<string> =>
  new Set([...open].filter((id) => draft.unusable[setsField({ id })] === undefined));

/** The draft after `sent` was stored as `routine`, with anything changed while it was saving. */
function draftAfterSave(draft: RoutineDraft, sent: RoutineDraft, routine: Routine): RoutineDraft {
  if (draft === sent) return { ...draftOf(routine), aims: draft.aims };
  const saved = new Set(everyStep(routine.steps).map(({ id }) => id));
  const versions = Object.entries(draft.versions).filter(([id]) => !saved.has(id));
  return { ...draft, versions: Object.fromEntries(versions) };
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
  const [chosen, setDestination] = useState<Destination>(END);
  const [isNameAsked, setNameAsked] = useState(false);
  const { exercises, current } = useKnownExercises((routine ?? NOT_SAVED).exercises);
  const view = useStepView({ exercises }, unitSystem, available);
  const { draft } = state;
  const destination = placeIn(draft, chosen);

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
    onExerciseChanged: (id) =>
      orRetry(async () => {
        const [exercise] = await current([id]);
        if (exercise) setState((was) => edit(was, (now) => adoptCurrent(now, exercise)));
      }),
    onReload: () => void reload(),
  });
  const reload = () =>
    orRetry(async () => {
      if (routine === null) return;
      const latest = await queryClient.fetchQuery({
        ...routineQuery(client, routine.id),
        staleTime: 0,
      });
      setRoutine(latest);
      setState((was) => ({ ...opened(draftOf(latest)), generation: was.generation + 1 }));
      saving.clearFailure();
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
    nameOf,
    duplicate: (step) =>
      void orRetry(async () => {
        const now = await current(exercisesOfStep(draft, step.id));
        const byId = new Map(now.map((exercise) => [exercise.id, exercise]));
        const stepId = nextId();
        changeState((was) =>
          editUndoably(
            was,
            (before) =>
              duplicateStep(before, step.id, byId, startingWith(stepId, nextId))?.draft ?? before,
            {
              done: {
                key: "modules.training.routines.editor.done.duplicated",
                values: { name: nameOf(step) },
              },
              stepId,
            },
          ),
        );
      }),
    addAfter: (stepId) => addTo({ kind: "after", stepId }),
    addToSeries: (seriesId) => addTo({ kind: "series", seriesId }),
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
    add: ({ id, name }: ExerciseSummary) => {
      const addNow = async () => {
        const [exercise] = await current([id]);
        if (exercise === undefined) return;
        const stepId = nextId();
        const place = latestPlace(destination);
        changeState((was) =>
          editUndoably(
            was,
            (before) => addExercise(before, exercise, place, startingWith(stepId, nextId)).draft,
            {
              done: { key: "modules.training.routines.editor.done.added", values: { name } },
              stepId,
            },
          ),
        );
        if (place.kind !== "after") return;
        const next: Destination = { kind: "after", stepId };
        NEXT_PLACE.set(place, next);
        PLACE_BEFORE.set(next, place);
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
        const before = PLACE_BEFORE.get(chosen);
        if (wasThere || before === undefined) return;
        NEXT_PLACE.delete(before);
        setDestination(before);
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
        saving.save(draft);
        return;
      }
      setNameAsked(true);
      reveal(blocked);
    },
    saving,
  };
}
