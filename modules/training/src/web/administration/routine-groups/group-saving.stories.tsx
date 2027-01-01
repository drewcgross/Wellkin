import { delay, http } from "msw";
import { expect, userEvent, waitFor } from "storybook/test";
import preview from "../../../../../../.storybook/preview.tsx";
import { failure } from "../../exercises-page.fixtures.tsx";
import { losingReplies } from "../../routines/routine-actions.fixtures.ts";
import {
  type Canvas,
  DESKTOP,
  FRAME,
  PHONE,
  type StoryRouter,
} from "../../routines/routines-page.fixtures.tsx";
import { CatalogueAt } from "../system-routines.fixtures.tsx";
import {
  addRoutine,
  CREATE_GROUP,
  EDIT_GROUP,
  editorOf,
  GET_GROUP,
  groupsApi,
  menuOf,
  nameField,
  NEW_GROUP,
  routinesShown,
  type SentGroup,
  violating,
} from "./routine-groups.fixtures.tsx";
import { GROUP, ROUTINE } from "./story-groups.fixtures.ts";

// Saving a group whole, and every way that can fail.

const sent: SentGroup[] = [];
let router: StoryRouter | undefined;
const { threeDayFullBody: FULL_BODY } = GROUP;

const meta = preview.meta({
  title: "Training/Administration/Routine group editor/Saving",
  component: CatalogueAt,
  parameters: FRAME,
  globals: DESKTOP,
  args: {
    at: editorOf(FULL_BODY),
    isUnderHeader: true,
    onRouter: (created) => {
      router = created;
    },
  },
  beforeEach: ({ msw }) => {
    sent.length = 0;
    msw.use(...groupsApi({ sent }));
  },
});

const press = async (canvas: Canvas, name: string) =>
  userEvent.click(await canvas.findByRole("button", { name }));
const isSaved = (canvas: Canvas) => canvas.findByText("Group saved");

export const Saved = meta.story({
  parameters: { board: "73-states" },
  play: async ({ canvas }) => {
    await addRoutine(canvas, "Bodyweight circuit");
    await press(canvas, "Save");
    await expect(await isSaved(canvas)).toBeVisible();
    await expect(canvas.getByRole("button", { name: "Save" })).toBeDisabled();
    await expect(sent).toEqual([
      {
        id: FULL_BODY.id,
        expectedVersion: 1,
        name: "Three-day full body",
        level: "beginner",
        description: FULL_BODY.description,
        routines: [...FULL_BODY.routines, ROUTINE.bodyweightCircuit].map(({ id }) => id),
      },
    ]);
  },
});
// Saved, the status is about now again; the next save goes over the version just made.
export const SavedTwice = meta.story({
  args: { at: editorOf(GROUP.mobility) },
  play: async ({ canvas }) => {
    await addRoutine(canvas, "Back and core");
    await press(canvas, "Save");
    await isSaved(canvas);
    await expect(canvas.getByText("Visible to users")).toBeVisible();
    await userEvent.type(await nameField(canvas), " days");
    await press(canvas, "Save");
    await waitFor(() => expect(sent).toHaveLength(2));
    await expect(sent[1]).toMatchObject({ name: "Mobility days", expectedVersion: 2 });
  },
});

// A new group stays open where it was made, at its own address.
export const Created = meta.story({
  args: { at: NEW_GROUP },
  play: async ({ canvas }) => {
    await userEvent.type(await nameField(canvas), "Hotel gym");
    await press(canvas, "Add a description");
    const description = await canvas.findByRole("textbox", { name: "Description" });
    await waitFor(() => expect(description).toHaveFocus());
    await userEvent.type(description, "No barbell needed.");
    await addRoutine(canvas, "Core basics");
    await addRoutine(canvas, "Bodyweight circuit");
    await expect(canvas.getByText("Visible after saving")).toBeVisible();
    await press(canvas, "Save");
    await isSaved(canvas);
    await expect(sent).toHaveLength(1);
    await expect(sent[0]).toMatchObject({
      name: "Hotel gym",
      level: null,
      description: "No barbell needed.",
      routines: [ROUTINE.coreBasics.id, ROUTINE.bodyweightCircuit.id],
    });
    await expect(sent[0]).not.toHaveProperty("expectedVersion");
    await waitFor(() =>
      expect(router?.state.location.pathname).toBe(editorOf({ id: sent[0]?.id ?? "" })),
    );
    await expect(canvas.getByText("Visible to users")).toBeVisible();
    await expect(canvas.getByRole("button", { name: "Actions for this group" })).toBeVisible();
  },
});

export const Saving = meta.story({
  parameters: { board: "73-states" },
  beforeEach: ({ msw }) =>
    msw.use(
      http.post(EDIT_GROUP, async () => {
        await delay("infinite");
      }),
    ),
  play: async ({ canvas }) => {
    await addRoutine(canvas, "Bodyweight circuit");
    await press(canvas, "Save");
    await expect(await canvas.findByRole("button", { name: "Saving…" })).toBeDisabled();
  },
});

export const SaveFailed = meta.story({
  parameters: { board: "73-states" },
  beforeEach: ({ msw }) => msw.use(http.post(EDIT_GROUP, () => failure("unavailable", 503))),
  play: async ({ canvas }) => {
    await addRoutine(canvas, "Bodyweight circuit");
    await press(canvas, "Save");
    await expect(
      await canvas.findByText("The group wasn't saved. Check your connection and try again."),
    ).toBeVisible();
    await expect(canvas.getByRole("button", { name: "Try again" })).toBeEnabled();
  },
});

// The name is only known to be taken once the server says so, ignoring case, the retired too.
export const NameTaken = meta.story({
  args: { at: editorOf(GROUP.upperAndLowerSplit) },
  parameters: { board: "73-states" },
  play: async ({ canvas }) => {
    const field = await nameField(canvas);
    await userEvent.clear(field);
    await userEvent.type(field, "three-day full body");
    await press(canvas, "Save");
    await expect(await canvas.findByText("Another group has this name.")).toBeVisible();
    await waitFor(() => expect(field).toHaveFocus());
    await expect(canvas.getByText("Unsaved changes")).toBeVisible();
  },
});
export const NameTakenThenChanged = meta.story({
  ...NameTaken.input,
  parameters: {},
  play: async (context) => {
    const { canvas } = context;
    await NameTaken.input.play?.(context);
    await userEvent.type(await nameField(canvas), " again");
    await expect(canvas.queryByText("Another group has this name.")).toBeNull();
    await press(canvas, "Save");
    await isSaved(canvas);
  },
});

// The other group may have been renamed since, so the same name can be sent again.
export const NameTakenThenFree = meta.story({
  ...NameTaken.input,
  parameters: {},
  play: async (context) => {
    const { canvas, msw } = context;
    await NameTaken.input.play?.(context);
    msw.use(...groupsApi({ groups: [GROUP.upperAndLowerSplit] }));
    await press(canvas, "Save");
    await isSaved(canvas);
    await expect(canvas.queryByText("Another group has this name.")).toBeNull();
  },
});

const changedElsewhere = groupsApi({
  groups: [{ ...FULL_BODY, name: "Full body, three days", version: 2 }],
});
export const Conflict = meta.story({
  parameters: { board: "63-conflict" },
  beforeEach: ({ msw }) => msw.use(http.post(EDIT_GROUP, () => failure("conflict", 409))),
  play: async ({ canvas, msw }) => {
    await addRoutine(canvas, "Bodyweight circuit");
    msw.use(...changedElsewhere);
    await press(canvas, "Save");
    await expect(await canvas.findByRole("button", { name: "Discard and reload" })).toBeVisible();
  },
});
export const PhoneConflict = meta.story({
  ...Conflict.input,
  parameters: { board: "64-phone-conflict" },
  globals: PHONE,
});
export const ConflictReloaded = meta.story({
  ...Conflict.input,
  parameters: {},
  play: async (context) => {
    const { canvas } = context;
    await Conflict.input.play?.(context);
    await press(canvas, "Discard and reload");
    await waitFor(async () => expect(await nameField(canvas)).toHaveValue("Full body, three days"));
    await expect(routinesShown(canvas)).toHaveLength(3);
  },
});

// Its routines are read again with it, as what it says comes from them.
export const ConflictReloadsRoutines = meta.story({
  ...Conflict.input,
  parameters: {},
  play: async (context) => {
    const { canvas, msw } = context;
    await Conflict.input.play?.(context);
    msw.use(
      ...groupsApi({
        groups: [{ ...FULL_BODY, version: 2 }],
        routines: Object.values(ROUTINE).map((routine) =>
          routine.id === ROUTINE.fullBodyOne.id ? { ...routine, name: "Full body A" } : routine,
        ),
      }),
    );
    await press(canvas, "Discard and reload");
    await waitFor(() =>
      expect(routinesShown(canvas)).toEqual(["Full body A", "Full body two", "Full body three"]),
    );
  },
});

// A routine retired while the group was being edited can't be added: it says which, and that
// nothing was saved, until the draft changes.
export const RoutineGone = meta.story({
  beforeEach: ({ msw }) =>
    msw.use(
      http.post(EDIT_GROUP, () => violating(`routines.${ROUTINE.bodyweightCircuit.id}`, "retired")),
    ),
  play: async ({ canvas }) => {
    await addRoutine(canvas, "Bodyweight circuit");
    await press(canvas, "Save");
    await expect(
      await canvas.findByText(/^Bodyweight circuit is no longer in the catalogue/),
    ).toBeVisible();
    await expect(canvas.queryByRole("button", { name: "Try again" })).toBeNull();
    // Its row is marked, until it is taken out.
    const marked = () => canvas.queryByText("No longer in the catalogue. Remove it to save.");
    await expect(marked()?.closest("li")).toHaveTextContent(/Bodyweight circuit/);
  },
});
export const PhoneRoutineGone = meta.story({ ...RoutineGone.input, globals: PHONE });
export const RoutineGoneThenRemoved = meta.story({
  ...RoutineGone.input,
  play: async (context) => {
    const { canvas } = context;
    await RoutineGone.input.play?.(context);
    const menu = await menuOf(canvas, "Bodyweight circuit");
    await userEvent.click(menu.getByRole("menuitem", { name: "Remove from group" }));
    await expect(canvas.queryByText(/o longer in the catalogue/)).toBeNull();
  },
});
export const TooMany = meta.story({
  args: { at: NEW_GROUP },
  beforeEach: ({ msw }) => msw.use(http.post(CREATE_GROUP, () => violating("id", "too_many"))),
  play: async ({ canvas }) => {
    await userEvent.type(await nameField(canvas), "Hotel gym");
    await addRoutine(canvas, "Core basics");
    await press(canvas, "Save");
    await expect(await canvas.findByText(/as many routine groups as Wellkin/)).toBeVisible();
  },
});

// Stored though its reply was lost, a group sent again is one group, with what changed since.
export const LostReply = meta.story({
  args: { at: NEW_GROUP },
  play: async ({ canvas, msw }) => {
    const { handler } = losingReplies(CREATE_GROUP, groupsApi({ sent }));
    msw.use(handler);
    await userEvent.type(await nameField(canvas), "Hotel gym");
    await addRoutine(canvas, "Core basics");
    await press(canvas, "Save");
    await press(canvas, "Try again");
    await isSaved(canvas);
  },
});

// Two groups given one name at the same moment: asked again, the server says it is taken.
export const NameTakenAtOnce = meta.story({
  args: { at: NEW_GROUP },
  play: async ({ canvas, msw }) => {
    let tries = 0;
    msw.use(
      http.post(GET_GROUP, () => failure("not_found", 404)),
      http.post(CREATE_GROUP, () => {
        tries += 1;
        return tries === 1 ? failure("conflict", 409) : violating("name", "name_taken");
      }),
    );
    await userEvent.type(await nameField(canvas), "Hotel gym");
    await addRoutine(canvas, "Core basics");
    await press(canvas, "Save");
    await expect(await canvas.findByText("Another group has this name.")).toBeVisible();
  },
});
