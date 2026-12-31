import { toast } from "@wellkin/core/web";
import { expect, screen, userEvent, waitFor, within } from "storybook/test";
import preview from "../../../../../.storybook/preview.tsx";
import {
  type Canvas,
  DESKTOP,
  FRAME,
  opened,
  PHONE,
  routineNamed,
  routinesApi,
} from "../routines/routines-page.fixtures.tsx";
import { button, body, expectFocusOn } from "../routines/routine-actions.fixtures.ts";
import {
  CatalogueAt,
  NOT_READY,
  RETIRED,
  SYSTEM_ROUTINES,
  vocabulariesApi,
} from "./system-routines.fixtures.tsx";

// The Training catalogue's Routines tab: the users' list and page over Wellkin's routines.

const ROUTINES = "/training/administration/routines";
const pageOf = ({ full }: { full: { id: string } }) => `${ROUTINES}/${full.id}`;
const CORE = routineNamed("Core basics");

const meta = preview.meta({
  title: "Training/Administration/Routines",
  component: CatalogueAt,
  parameters: FRAME,
  globals: DESKTOP,
  beforeEach: ({ msw }) => {
    msw.use(vocabulariesApi, ...routinesApi(SYSTEM_ROUTINES, "metric", undefined, administered));
    return () => toast.dismissAll();
  },
});
const administered = { isAdministered: true };

const listIn = async (canvas: Canvas) =>
  within(await canvas.findByRole("region", { name: "Routines" }));

// Every system routine, one that isn't ready too, and nothing of the administrator's own:
// favourites, tags, copies or whether their equipment fits.
export const Routines = meta.story({
  play: async ({ canvas }) => {
    const list = await listIn(canvas);
    await expect(canvas.getByRole("link", { name: "Routines", current: "page" })).toBeVisible();
    await expect(list.getByRole("link", { name: "New routine" })).toHaveAttribute(
      "href",
      `${ROUTINES}/new`,
    );
    await expect(list.getByRole("link", { name: "Core basics" })).toHaveAttribute(
      "href",
      pageOf(CORE),
    );
    const row = list.getByRole("link", { name: "Travel day" }).closest("li");
    await expect(within(row ?? document.body).getByText("Not ready")).toBeVisible();
    await expect(list.queryByRole("link", { name: "Old push day" })).toBeNull();
    await expect(canvas.queryByRole("button", { name: /favourite/i })).toBeNull();
    await expect(canvas.queryByRole("group", { name: "Show" })).toBeNull();
    await expect(canvas.queryByText(/Fits my equipment|List your equipment/)).toBeNull();
  },
});
export const PhoneRoutines = meta.story({ ...Routines.input, globals: PHONE });

// Show retired routines lists a retired one, whose page offers only Restore.
export const ShowRetired = meta.story({
  play: async ({ canvas }) => {
    const list = await listIn(canvas);
    await userEvent.click(canvas.getByRole("checkbox", { name: "Show retired routines" }));
    await userEvent.click(await list.findByRole("link", { name: "Old push day" }));
    await opened(canvas, "Old push day");
    await expect(button(canvas, "Restore")).toBeVisible();
    await expect(canvas.queryByRole("link", { name: "Edit" })).toBeNull();
    await userEvent.click(button(canvas, "Restore"));
    await expect(await canvas.findByRole("link", { name: "Edit" })).toBeVisible();
  },
});

export const Page = meta.story({
  args: { at: pageOf(CORE) },
  play: async ({ canvas }) => {
    await opened(canvas, "Core basics");
    await expect(canvas.getByRole("link", { name: "Edit" })).toHaveAttribute(
      "href",
      `${pageOf(CORE)}/edit`,
    );
    const [exercise] = CORE.full.exercises;
    if (!exercise?.name) throw new Error("Core basics has exercises");
    await expect(canvas.getAllByRole("link", { name: exercise.name })[0]).toHaveAttribute(
      "href",
      `/training/administration/exercises/${exercise.id}`,
    );
    await expect(canvas.queryByRole("button", { name: "Make a copy" })).toBeNull();
    await expect(canvas.queryByRole("button", { name: /favourite/i })).toBeNull();
    await expect(canvas.queryByText("Your tags")).toBeNull();
    await expect(canvas.queryByRole("link", { name: "List your equipment" })).toBeNull();
    await userEvent.click(canvas.getByRole("link", { name: "Find routines by muscle" }));
    await expect(await listIn(canvas)).toBeTruthy();
    await expect(canvas.getByRole("link", { name: "Routines", current: "page" })).toBeVisible();
  },
});
export const PhonePage = meta.story({
  args: { at: pageOf(CORE) },
  globals: PHONE,
  play: async ({ canvas }) => {
    await opened(canvas, "Core basics");
  },
});

export const NotReadyPage = meta.story({
  args: { at: pageOf(NOT_READY) },
  play: async ({ canvas }) => {
    await opened(canvas, "Travel day");
    await expect(canvas.getByText("Not ready")).toBeVisible();
    await expect(canvas.getByText(/Add an exercise/)).toBeVisible();
  },
});

// Retire asks first; keeping it changes nothing. Restore acts at once.
export const RetireAsksFirst = meta.story({
  args: { at: pageOf(CORE) },
  play: async ({ canvas }) => {
    await opened(canvas, "Core basics");
    const ask = async () => {
      await userEvent.click(button(canvas, "More actions"));
      await userEvent.click(await screen.findByRole("menuitem", { name: "Retire" }));
      return within(await screen.findByRole("alertdialog", { name: "Retire Core basics?" }));
    };
    const first = await ask();
    await expect(
      first.getByText("Users can't find it any more. Anyone already using it can keep using it."),
    ).toBeVisible();
    await userEvent.click(first.getByRole("button", { name: "Cancel" }));
    await waitFor(() => expect(screen.queryByRole("alertdialog")).toBeNull());
    await expect(canvas.getByRole("link", { name: "Edit" })).toBeVisible();

    const second = await ask();
    await userEvent.click(second.getByRole("button", { name: "Retire" }));
    await userEvent.click(await canvas.findByRole("button", { name: "Restore" }));
    await expect(await body().findByText("Routine restored")).toBeVisible();
    await expect(await canvas.findByRole("link", { name: "Edit" })).toBeVisible();
    await expectFocusOn(canvas, "Core basics");
  },
});
export const RetireDialog = meta.story({
  args: { at: pageOf(CORE) },
  play: async ({ canvas }) => {
    await opened(canvas, "Core basics");
    await userEvent.click(button(canvas, "More actions"));
    await userEvent.click(await screen.findByRole("menuitem", { name: "Retire" }));
    await expect(
      await screen.findByRole("alertdialog", { name: "Retire Core basics?" }),
    ).toBeVisible();
  },
});
export const PhoneRetireDialog = meta.story({ ...RetireDialog.input, globals: PHONE });

export const RetiredPage = meta.story({
  args: { at: pageOf(RETIRED) },
  play: async ({ canvas }) => {
    await opened(canvas, "Old push day");
    await expect(
      canvas.getByText("Retired: users can't find it. Restore it to list it again."),
    ).toBeVisible();
  },
});
