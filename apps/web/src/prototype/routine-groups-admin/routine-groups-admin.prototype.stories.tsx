/* oxlint-disable -- PROTOTYPE (#331): throwaway, never merged. */
// PROTOTYPE (#331 Routine groups administration). Throwaway: never merged. The approved boards
// built as drawn inside the real app frame, one story per board in
// docs/reference/routine-groups-admin/approved/. Each starts the page in its board's state, or
// gets there as an administrator would, and ends by asserting it. Run `pnpm storybook` and open
// Prototype/Routine Groups Admin. Everything is in memory and lasts until the story reloads.
import { expect, screen, userEvent, waitFor } from "storybook/test";
import preview from "../../../../../.storybook/preview.tsx";
import { PrototypeApp } from "./app.tsx";
import {
  all,
  board,
  button,
  choose,
  click,
  dialog,
  handlers,
  heading,
  list,
  nameField,
  nameOf,
  order,
  parameters,
  type Play,
  says,
  status,
  WAIT,
} from "./stories-kit.tsx";

const meta = preview.meta({
  title: "Prototype/Routine Groups Admin",
  component: PrototypeApp,
  parameters,
  args: { path: list, init: {} },
  beforeEach: ({ msw }) => {
    msw.use(...handlers());
  },
});

// ---------- what the plays assert

const TWELVE = ["d", "s1", "er", "s2", "bk", "cc", "lp", "ts", "ls", "m", "ri", "a"];
const LIFTED = ["d", "a", ...TWELVE.slice(1, -1)];

const listed: Play = async () => {
  await expect(await button("Three-day full body")).toBeVisible();
  await expect(document.querySelectorAll(".nmb")).toHaveLength(11);
};
const explained: Play = async () => {
  await click("Muscle information for Running routines");
  await expect(await screen.findByRole("tooltip", {}, WAIT)).toHaveTextContent(
    "Muscles not specified: First runs, Easy run and Run and walk intervals. Unshaded muscles may still be worked.",
  );
};
const loading: Play = async () => {
  await waitFor(() => expect(screen.getByRole("status", { name: "Loading" })).toBeVisible(), WAIT);
};
const failed: Play = async () => {
  await expect(await screen.findByRole("alert", {}, WAIT)).toBeVisible();
};
const editing =
  (name: string, ...ids: string[]): Play =>
  async () => {
    await expect(await nameField()).toHaveValue(name);
    await order(...ids)();
  };
const FULL = "Three-day full body";
const full = editing(FULL, "f1", "f2", "f3");
const unsaved = says("Unsaved changes");
const count = (text: string) => says(text);
const sheet = (name: string) => dialog(name);
const beside =
  (label: string, name: string): Play =>
  async () => {
    await expect(await screen.findByRole("complementary", { name: label }, WAIT)).toBeVisible();
    await heading(name)();
  };
const highlighted =
  (id: string): Play =>
  async () => {
    await expect(
      await screen.findByRole("button", { name: nameOf(id), current: true }, WAIT),
    ).toBeVisible();
  };
const lifted: Play = async () => {
  await order(...LIFTED)();
  await expect(await button("Reorder Arms and shoulders")).toHaveAttribute("aria-pressed", "true");
};
const put = all(order(...LIFTED), says(/^Arms and shoulders moved to position 2/));
const refused: Play = async () => {
  const level = await screen.findByLabelText("Level", {}, WAIT);
  await userEvent.selectOptions(level, "Beginner");
  await click("Save");
  await says("Name the group to save it.", "Add at least one routine to save this group.")();
  await expect(await nameField()).toHaveFocus();
};
const LONG = /^Full strength, conditioning and mobility rotation/;
const long: Play = async () => {
  const field = await nameField();
  await expect(field.value).toMatch(LONG);
  await expect(field.scrollHeight).toBeLessThanOrEqual(field.clientHeight + 1);
};
const notReady = status("Hidden from users", "Lower body two is not ready to use.");
const review = says("Not ready to use yet");
const one = all(
  status("Hidden from users", "Requires at least 2 routines."),
  says(/^A group keeps at least one routine\./),
);
const retiredGroup = all(
  status("Hidden from users", "This group is retired. Restore it to list it again."),
  async () => {
    await expect(await button("Restore")).toBeVisible();
  },
);
const retire: Play = async () => {
  await choose("Actions for this group", "Retire");
  await dialog("Retire Three-day full body?", "alertdialog")();
};
const discard: Play = async () => {
  await click("Discard");
  await dialog("Discard unsaved changes?", "alertdialog")();
};
const leave: Play = async () => {
  (await screen.findByRole("link", { name: "Routine groups" }, WAIT)).click();
  await dialog("Discard unsaved changes?", "alertdialog")();
};
const conflict: Play = async () => {
  await expect(await button("Discard and reload")).toBeVisible();
};
const gone = heading("This group isn’t available");
const opened: Play = async () => {
  const summary = await screen.findByText("Primary muscle coverage", {}, WAIT);
  await expect(summary.closest("details")).not.toHaveAttribute("open");
};

// ---------- the list

export const List = meta.story(board({ board: "01-main" }, list, {}, 1440, listed));
export const PhoneList = meta.story(board({ board: "02-phone" }, list, {}, 486, listed));
export const Explained = meta.story(board({ board: "03-tip" }, list, {}, 1440, explained));
export const PhoneExplained = meta.story(
  board({ board: "04-phone-tip" }, list, {}, 486, explained),
);
export const None = meta.story(
  board({ board: "05-none" }, list, { empty: true }, 1440, says("No groups yet")),
);
export const PhoneNone = meta.story(
  board({ board: "06-phone-none" }, list, { empty: true }, 486, says("No groups yet")),
);
export const Loading = meta.story(
  board({ board: "07-loading" }, list, { load: "pending" }, 1440, loading),
);
export const PhoneLoading = meta.story(
  board({ board: "08-phone-loading" }, list, { load: "pending" }, 486, loading),
);
export const Failed = meta.story(
  board({ board: "09-failed" }, list, { load: "error" }, 1440, failed),
);
export const PhoneFailed = meta.story(
  board({ board: "10-phone-failed" }, list, { load: "error" }, 486, failed),
);

// ---------- editing a group

export const Edit = meta.story(board({ board: "11-edit" }, "f", {}, 1440, full));
export const PhoneEdit = meta.story(
  board({ board: "12-phone-edit" }, "f", {}, 486, all(full, opened)),
);
export const Library = meta.story(
  board(
    { board: "13-library" },
    "f",
    { side: "lib", add: ["cc"] },
    1440,
    all(beside("Routine library", "Routine library"), count("22 routines"), unsaved),
  ),
);
export const PhoneLibrary = meta.story(
  board(
    { board: "14-phone-library" },
    "f",
    { side: "lib", add: ["cc"] },
    390,
    all(sheet("Routine library"), count("22 routines")),
  ),
);
export const NoMatch = meta.story(
  board(
    { board: "15-no-match" },
    "f",
    { side: "lib", q: "swim" },
    1440,
    says("No routines match “swim”.", "0 routines"),
  ),
);
export const PhoneNoMatch = meta.story(
  board(
    { board: "16-phone-no-match" },
    "f",
    { side: "lib", q: "swim" },
    390,
    says("No routines match “swim”.", "0 routines"),
  ),
);
const fromLibrary = { side: "prev", pid: "ls", from: "lib", q: "c" } as const;
export const LibraryPreview = meta.story(
  board(
    { board: "17-lib-preview" },
    "f",
    fromLibrary,
    1440,
    all(beside("Routine preview", nameOf("ls")), says("Add to group")),
  ),
);
export const PhoneLibraryPreview = meta.story(
  board(
    { board: "18-phone-lib-preview" },
    "f",
    fromLibrary,
    390,
    all(sheet(nameOf("ls")), says("Add to group")),
  ),
);
export const Preview = meta.story(
  board(
    { board: "19-preview" },
    "f",
    { side: "prev", pid: "f2" },
    1440,
    all(beside("Routine preview", nameOf("f2")), highlighted("f2"), says("In this group")),
  ),
);
export const PhonePreview = meta.story(
  board(
    { board: "20-phone-preview" },
    "f",
    { side: "prev", pid: "f2" },
    390,
    all(sheet(nameOf("f2")), says("In this group")),
  ),
);
export const Twelve = meta.story(board({ board: "21-twelve" }, "fw", {}, 1440, order(...TWELVE)));
export const PhoneTwelve = meta.story(
  board({ board: "22-phone-twelve" }, "fw", {}, 486, order(...TWELVE)),
);
export const Dragging = meta.story(
  board({ board: "23-drag" }, "fw", { lift: ["a", 2] }, 1440, lifted),
);
export const PhoneDragging = meta.story(
  board({ board: "24-phone-drag" }, "fw", { lift: ["a", 2] }, 486, lifted),
);
export const Moved = meta.story(
  board({ board: "25-moved" }, "fw", { lift: ["a", 2], dropped: true }, 1440, put),
);
export const PhoneMoved = meta.story(
  board({ board: "26-phone-moved" }, "fw", { lift: ["a", 2], dropped: true }, 486, put),
);

// ---------- new groups and long text

const hiddenNew = status("Hidden after saving", "Requires at least 2 routines.");
export const New = meta.story(
  board(
    { board: "27-new" },
    "new",
    {},
    1440,
    all(hiddenNew, beside("Routine library", "Routine library")),
  ),
);
export const PhoneNew = meta.story(
  board({ board: "28-phone-new" }, "new", { side: "lib" }, 390, sheet("Routine library")),
);
export const NewErrors = meta.story(
  board({ board: "29-new-errors" }, "new", { side: null }, 1440, refused),
);
export const PhoneNewErrors = meta.story(
  board({ board: "30-phone-new-errors" }, "new", { side: null }, 486, refused),
);
export const Long = meta.story(board({ board: "31-long" }, "fw", { long: true }, 1440, long));
export const PhoneLong = meta.story(
  board({ board: "32-phone-long" }, "fw", { long: true }, 486, long),
);

// ---------- what users can see, now and after saving

export const NotReady = meta.story(board({ board: "33-not-ready" }, "ur", {}, 1440, notReady));
export const PhoneNotReady = meta.story(
  board({ board: "34-phone-not-ready" }, "ur", {}, 486, notReady),
);
export const Review = meta.story(
  board(
    { board: "35-review" },
    "ur",
    { side: "prev", pid: "l2" },
    1440,
    all(review, highlighted("l2")),
  ),
);
export const PhoneReview = meta.story(
  board({ board: "36-phone-review" }, "ur", { side: "prev", pid: "l2" }, 390, review),
);
const stillVisible = status(
  "Visible to users",
  "Users see Full body one and Upper body strength. Upper body two is retired.",
);
export const RetiredInside = meta.story(
  board({ board: "37-retired-in" }, "sb", {}, 1440, stillVisible),
);
export const PhoneRetiredInside = meta.story(
  board({ board: "38-phone-retired-in" }, "sb", {}, 486, stillVisible),
);
export const One = meta.story(board({ board: "39-one" }, "mb", {}, 1440, one));
export const PhoneOne = meta.story(board({ board: "40-phone-one" }, "mb", {}, 486, one));
const allRetired = status("Hidden from users", "All routines are retired.");
export const AllRetired = meta.story(
  board(
    { board: "41-all-retired" },
    "bb",
    {},
    1440,
    all(allRetired, says("No ready routines to count.")),
  ),
);
export const PhoneAllRetired = meta.story(
  board({ board: "42-phone-all-retired" }, "bb", {}, 486, allRetired),
);
export const RetiredGroup = meta.story(
  board({ board: "43-retired-group" }, "sh", {}, 1440, retiredGroup),
);
export const PhoneRetiredGroup = meta.story(
  board({ board: "44-phone-retired-group" }, "sh", {}, 486, retiredGroup),
);
const stays = all(status("Visible to users", "All 3 routines are ready to use."), unsaved);
export const Added = meta.story(board({ board: "45-added" }, "ar", { add: ["ri"] }, 1440, stays));
export const PhoneAdded = meta.story(
  board({ board: "46-phone-added" }, "ar", { add: ["ri"] }, 486, stays),
);
const willHide = status("Visible now, hidden after saving", "Lower body two is not ready to use.");
export const WillHide = meta.story(
  board({ board: "47-will-hide" }, "f", { add: ["l2"] }, 1440, willHide),
);
export const PhoneWillHide = meta.story(
  board({ board: "48-phone-will-hide" }, "f", { add: ["l2"] }, 486, willHide),
);
const willShow = status("Hidden now, visible after saving", "Both routines are ready to use.");
export const WillShow = meta.story(
  board({ board: "49-will-show" }, "mb", { add: ["bk"] }, 1440, willShow),
);
export const PhoneWillShow = meta.story(
  board({ board: "50-phone-will-show" }, "mb", { add: ["bk"] }, 486, willShow),
);

// ---------- muscle coverage

const mixed = editing("Mixed conditioning", "mx", "x", "cc");
export const Mixed = meta.story(
  board(
    { board: "51-mixed" },
    "mc",
    {},
    1440,
    all(
      mixed,
      says("Activities without working sets: Indoor rowing, running and shadowboxing."),
      says("Muscle information is incomplete"),
    ),
  ),
);
export const PhoneMixed = meta.story(
  board({ board: "52-phone-mixed" }, "mc", {}, 486, all(mixed, opened)),
);
export const MixedPreview = meta.story(
  board(
    { board: "53-mixed-preview" },
    "mc",
    { side: "prev", pid: "mx" },
    1440,
    all(beside("Routine preview", nameOf("mx")), highlighted("mx")),
  ),
);
export const PhoneMixedPreview = meta.story(
  board(
    { board: "54-phone-mixed-preview" },
    "mc",
    { side: "prev", pid: "mx" },
    390,
    sheet(nameOf("mx")),
  ),
);
export const Runs = meta.story(
  board({ board: "55-runs" }, "rn", {}, 1440, says("No working sets to count.")),
);
export const PhoneRuns = meta.story(
  board({ board: "56-phone-runs" }, "rn", {}, 486, all(order("ri", "er", "rw"), opened)),
);

// ---------- retiring, discarding, leaving and conflicts

export const Retire = meta.story(board({ board: "57-retire" }, "f", {}, 1440, retire));
export const PhoneRetire = meta.story(board({ board: "58-phone-retire" }, "f", {}, 390, retire));
export const Discard = meta.story(
  board({ board: "59-discard" }, "f", { add: ["cc"] }, 1440, discard),
);
export const PhoneDiscard = meta.story(
  board({ board: "60-phone-discard" }, "f", { add: ["cc"] }, 390, discard),
);
export const Leave = meta.story(board({ board: "61-leave" }, "f", { add: ["cc"] }, 1440, leave));
export const PhoneLeave = meta.story(
  board({ board: "62-phone-leave" }, "f", { add: ["cc"] }, 390, leave),
);
export const Conflict = meta.story(
  board({ board: "63-conflict" }, "f", { add: ["cc"], fail: "conflict" }, 1440, conflict),
);
export const PhoneConflict = meta.story(
  board({ board: "64-phone-conflict" }, "f", { add: ["cc"], fail: "conflict" }, 486, conflict),
);
export const Gone = meta.story(board({ board: "65-gone" }, "nothing", {}, 1440, gone));
export const PhoneGone = meta.story(board({ board: "66-phone-gone" }, "nothing", {}, 486, gone));

// ---------- other widths

export const At820 = meta.story(board({ board: "67-820" }, list, {}, 820, listed));
export const EditAt820 = meta.story(board({ board: "68-820-edit" }, "f", {}, 820, full));
export const PreviewAt720 = meta.story(
  board(
    { board: "69-720-preview" },
    "f",
    { side: "prev", pid: "f1", from: "lib" },
    720,
    sheet(nameOf("f1")),
  ),
);
export const At320 = meta.story(board({ board: "70-320" }, list, {}, 416, listed));
export const EditAt320 = meta.story(board({ board: "71-320-edit" }, "mc", {}, 416, mixed));
export const At1920 = meta.story(
  board(
    { board: "72-wide" },
    "f",
    { side: "lib" },
    1920,
    beside("Routine library", "Routine library"),
  ),
);
