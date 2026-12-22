import { toast } from "@wellkin/core/web";
import { http } from "msw";
import { expect, userEvent, waitFor, within } from "storybook/test";
import { z } from "zod";
import preview from "../../../../.storybook/preview.tsx";
import { exerciseOf, STORY_LIBRARY } from "../../seed.ts";
import { REFERENCE_LINKS_MAX } from "../reference-links.ts";
import { api, failure, GET, ok, REFERENCE_LINKS, RoutedPage } from "./exercises-page.fixtures.tsx";
import type { ReferenceLink } from "./reference-links-query.ts";

const API = "/api/capabilities";
const ADD = `${API}/modules/training/addReferenceLink`;
const EDIT = `${API}/modules/training/editReferenceLink`;
const REMOVE = `${API}/modules/training/removeReferenceLink`;
// The story library's own exercise.
const OWN_ID = "01963d40-0000-7000-8000-000000000207";
const pushUp = STORY_LIBRARY.find(({ name }) => name === "Push-up");
const own = exerciseOf({ id: OWN_ID, name: "Deficit push-up", origin: "private" });

const linkId = (n: number) => `01963d40-0000-7000-8000-0000000005${String(n).padStart(2, "0")}`;
const linkOf = (n: number, url: string, label: string | null = null): ReferenceLink => ({
  id: linkId(n),
  url,
  label,
  version: 1,
});
// One of each kind a link can be: a video that plays here, with a label and without; a page of
// an allowed site that isn't one video, added before a new link had to be one; and a site
// Wellkin no longer allows.
const PUSH_UP_LINKS = [
  linkOf(1, "https://www.youtube.com/watch?v=IODxDxX7oi4", "Form check"),
  linkOf(2, "https://vimeo.com/76979871"),
  linkOf(3, "https://www.youtube.com/@wellkin", "More from our coaches"),
  linkOf(4, "https://example.com/push-up-guide", "Push-up guide"),
];

const addBody = z.object({ id: z.string(), url: z.string(), label: z.string() });
const editBody = z.object({ id: z.string(), url: z.string(), label: z.string() });
const removeBody = z.object({ id: z.string() });

const labelOf = (typed: string) => (typed.trim() === "" ? null : typed.trim());

/**
 * Reference links, faked: each exercise's start as `links`; adding, editing and removing keep.
 * The fake trusts what the dialog sends: the dialog's checks are the story's subject.
 */
function linksApi(links: Record<string, readonly ReferenceLink[]>) {
  const kept = new Map(Object.entries(links).map(([id, items]) => [id, [...items]]));
  const exerciseOfLink = (id: string) =>
    [...kept.entries()].find(([, items]) => items.some((link) => link.id === id));
  return [
    http.post(REFERENCE_LINKS, async ({ request }) => {
      const { exercise } = z.object({ exercise: z.string() }).parse(await request.json());
      return ok({ items: kept.get(exercise) ?? [] });
    }),
    http.post(ADD, async ({ request }) => {
      const body = addBody.extend({ exercise: z.string() }).parse(await request.json());
      const link = { id: body.id, url: body.url, label: labelOf(body.label), version: 1 };
      kept.set(body.exercise, [...(kept.get(body.exercise) ?? []), link]);
      return ok(link);
    }),
    http.post(EDIT, async ({ request }) => {
      const body = editBody.parse(await request.json());
      const [exercise, items] = exerciseOfLink(body.id) ?? [];
      if (!exercise || !items) return failure("not_found", 404);
      const edited = items.map((link) =>
        link.id === body.id
          ? { ...link, url: body.url, label: labelOf(body.label), version: link.version + 1 }
          : link,
      );
      kept.set(exercise, edited);
      return ok(edited.find((link) => link.id === body.id));
    }),
    http.post(REMOVE, async ({ request }) => {
      const { id } = removeBody.parse(await request.json());
      const [exercise, items] = exerciseOfLink(id) ?? [];
      if (exercise && items)
        kept.set(
          exercise,
          items.filter((link) => link.id !== id),
        );
      return ok({ id });
    }),
  ];
}

/** The Training API, faked with the user's own exercise in the library. */
const ownExerciseApi = () => [
  http.post(GET, async ({ request }) => {
    const { id } = z.object({ id: z.string() }).parse(await request.clone().json());
    return id === OWN_ID ? ok(own) : undefined;
  }),
  ...api(),
];

const meta = preview.meta({
  title: "Training/References",
  component: RoutedPage,
  beforeEach: () => () => toast.dismissAll(),
});

const body = () => within(document.body);
const references = async (canvas: ReturnType<typeof within>) =>
  within(await canvas.findByRole("region", { name: "References" }));

// A Wellkin exercise's references, after its variations. Each link opens in a new tab; a video
// also plays here, and nothing loads from its site until Play here is pressed. A page that isn't
// one video is only a link, and a site Wellkin no longer allows is text with a note.
export const WellkinExerciseReferences = meta.story({
  args: { path: `/training/exercises/${pushUp?.id}` },
  beforeEach: ({ msw }) => {
    msw.use(...linksApi({ [pushUp?.id ?? ""]: PUSH_UP_LINKS }), ...api());
  },
  play: async ({ canvas }) => {
    const section = await references(canvas);
    await expect(canvas.queryByTitle(/video/)).toBeNull();
    const formCheck = section.getByRole("link", { name: "Form check (opens in a new tab)" });
    await expect(formCheck).toHaveAttribute("href", "https://www.youtube.com/watch?v=IODxDxX7oi4");
    await expect(formCheck).toHaveAttribute("target", "_blank");
    await expect(formCheck).toHaveAttribute("rel", "noopener noreferrer");
    await expect(
      section.getByRole("link", { name: "https://vimeo.com/76979871 (opens in a new tab)" }),
    ).toBeVisible();
    await expect(section.getAllByRole("button", { name: "Play here" })).toHaveLength(2);
    await expect(section.queryByRole("link", { name: /Push-up guide/ })).toBeNull();
    await expect(section.getByText("Wellkin no longer opens links to this site.")).toBeVisible();
    await expect(section.queryByRole("button", { name: "Add a video link" })).toBeNull();

    const [play] = section.getAllByRole("button", { name: "Play here" });
    if (!play) throw new Error("No Play here");
    await userEvent.click(play);
    const player = section.getByTitle("Form check video");
    await expect(player).toHaveAttribute(
      "src",
      "https://www.youtube-nocookie.com/embed/IODxDxX7oi4",
    );
    // The link stays beside the player, for when it fails to load.
    await expect(formCheck).toBeVisible();
    await userEvent.click(section.getByRole("button", { name: "Close video" }));
    await expect(section.queryByTitle("Form check video")).toBeNull();
    await expect(section.getAllByRole("button", { name: "Play here" })).toHaveLength(2);
  },
});

// A Wellkin exercise without references leaves the section out.
export const NoReferences = meta.story({
  args: { path: `/training/exercises/${pushUp?.id}` },
  beforeEach: ({ msw }) => {
    msw.use(...api());
  },
  play: async ({ canvas }) => {
    await canvas.findByRole("region", { name: "Push-up" });
    await waitFor(() => expect(canvas.queryByRole("heading", { name: "References" })).toBeNull());
  },
});

// The user's own exercise starts with none: References holds only its two add actions, together,
// and says nothing more. The user adds a video link: the dialog says it takes one YouTube or
// Vimeo video, and checks the address is a whole https address of one before it sends it.
export const AddALink = meta.story({
  args: { path: `/training/exercises/${OWN_ID}` },
  beforeEach: ({ msw }) => {
    msw.use(...linksApi({}), ...ownExerciseApi());
  },
  play: async ({ canvas }) => {
    const section = await references(canvas);
    const actions = within(section.getByRole("group", { name: "Add to references" }));
    await expect(actions.getByRole("button", { name: "Add an image" })).toBeVisible();
    await expect(section.queryByRole("paragraph")).toBeNull();
    await userEvent.click(actions.getByRole("button", { name: "Add a video link" }));
    const dialog = within(await body().findByRole("dialog", { name: "Add a video link" }));
    const address = dialog.getByRole("textbox", { name: "Address" });
    const add = dialog.getByRole("button", { name: "Add link" });

    await expect(address).toHaveAccessibleDescription(
      "The address of one YouTube or Vimeo video, starting with https://, not a channel or playlist.",
    );
    await userEvent.click(add);
    await expect(address).toHaveAccessibleDescription(/Enter the link's address\./);
    for (const [typed, error] of [
      ["youtube.com/watch?v=IODxDxX7oi4", "Enter the whole address, starting with https://"],
      ["http://vimeo.com/76979871", "Use an address starting with https://"],
      ["https://youtube.com.example.com/watch", "Wellkin opens links to YouTube and Vimeo only."],
      [
        "https://www.youtube.com/playlist?list=PL123",
        "Link to one video, not a channel, playlist or other page.",
      ],
    ] as const) {
      await userEvent.clear(address);
      await userEvent.type(address, typed);
      await userEvent.click(add);
      await expect(address).toHaveAccessibleDescription(expect.stringContaining(error));
    }

    await userEvent.clear(address);
    await userEvent.type(address, "https://youtu.be/IODxDxX7oi4");
    await userEvent.type(dialog.getByRole("textbox", { name: "Label (optional)" }), "Tempo");
    await userEvent.click(add);
    await expect(await body().findByText("Link added")).toBeVisible();
    await expect(body().queryByRole("dialog")).toBeNull();
    await expect(
      await section.findByRole("link", { name: "Tempo (opens in a new tab)" }),
    ).toHaveAttribute("href", "https://youtu.be/IODxDxX7oi4");
  },
});

// A channel or playlist is refused before sending: the field says a link takes one video, and the
// dialog stays open with what was typed.
export const RefuseAChannel = meta.story({
  args: { path: `/training/exercises/${OWN_ID}` },
  beforeEach: ({ msw }) => {
    msw.use(...linksApi({}), ...ownExerciseApi());
  },
  play: async ({ canvas }) => {
    const section = await references(canvas);
    await userEvent.click(section.getByRole("button", { name: "Add a video link" }));
    const dialog = within(await body().findByRole("dialog", { name: "Add a video link" }));
    const address = dialog.getByRole("textbox", { name: "Address" });
    await userEvent.type(address, "https://www.youtube.com/@wellkin");
    await userEvent.click(dialog.getByRole("button", { name: "Add link" }));
    await expect(address).toHaveAccessibleDescription(
      expect.stringContaining("Link to one video, not a channel, playlist or other page."),
    );
    await expect(address).toHaveValue("https://www.youtube.com/@wellkin");
  },
});

// Editing a link changes its label in place; removing one asks first, then takes it off.
export const EditAndRemoveALink = meta.story({
  args: { path: `/training/exercises/${OWN_ID}` },
  beforeEach: ({ msw }) => {
    msw.use(...linksApi({ [OWN_ID]: PUSH_UP_LINKS.slice(0, 2) }), ...ownExerciseApi());
  },
  play: async ({ canvas }) => {
    const section = await references(canvas);
    await userEvent.click(section.getByRole("button", { name: "Actions for Form check" }));
    await userEvent.click(await body().findByRole("menuitem", { name: "Edit" }));
    const dialog = within(await body().findByRole("dialog", { name: "Edit link" }));
    const label = dialog.getByRole("textbox", { name: "Label (optional)" });
    await expect(label).toHaveValue("Form check");
    await userEvent.clear(label);
    await userEvent.type(label, "Slow tempo");
    await userEvent.click(dialog.getByRole("button", { name: "Save" }));
    await expect(await body().findByText("Link saved")).toBeVisible();
    await expect(
      await section.findByRole("link", { name: "Slow tempo (opens in a new tab)" }),
    ).toBeVisible();

    await userEvent.click(section.getByRole("button", { name: "Actions for Slow tempo" }));
    await userEvent.click(await body().findByRole("menuitem", { name: "Remove" }));
    const confirm = within(await body().findByRole("alertdialog", { name: "Remove this link?" }));
    await userEvent.click(confirm.getByRole("button", { name: "Remove link" }));
    await expect(await body().findByText("Link removed")).toBeVisible();
    await waitFor(() => expect(section.queryByRole("link", { name: /Slow tempo/ })).toBeNull());
    await expect(section.getAllByRole("listitem")).toHaveLength(1);
  },
});

// A channel link added before a new link had to be one video stays: its label changes and its
// address is kept, though a new link couldn't have it.
export const EditAChannelLinkAddedBefore = meta.story({
  args: { path: `/training/exercises/${OWN_ID}` },
  beforeEach: ({ msw }) => {
    msw.use(...linksApi({ [OWN_ID]: PUSH_UP_LINKS.slice(2, 3) }), ...ownExerciseApi());
  },
  play: async ({ canvas }) => {
    const section = await references(canvas);
    await userEvent.click(
      section.getByRole("button", { name: "Actions for More from our coaches" }),
    );
    await userEvent.click(await body().findByRole("menuitem", { name: "Edit" }));
    const dialog = within(await body().findByRole("dialog", { name: "Edit link" }));
    const label = dialog.getByRole("textbox", { name: "Label (optional)" });
    await userEvent.clear(label);
    await userEvent.type(label, "Our coaches");
    await userEvent.click(dialog.getByRole("button", { name: "Save" }));
    await expect(await body().findByText("Link saved")).toBeVisible();
    await expect(
      await section.findByRole("link", { name: "Our coaches (opens in a new tab)" }),
    ).toHaveAttribute("href", "https://www.youtube.com/@wellkin");
  },
});

// With as many links as an exercise can have, Add a video link gives way to a note saying so.
export const AsManyAsItCanHave = meta.story({
  args: { path: `/training/exercises/${OWN_ID}` },
  beforeEach: ({ msw }) => {
    const links = Array.from({ length: REFERENCE_LINKS_MAX }, (_, n) =>
      linkOf(n + 10, `https://vimeo.com/7697987${n}`),
    );
    msw.use(...linksApi({ [OWN_ID]: links }), ...ownExerciseApi());
  },
  play: async ({ canvas }) => {
    const section = await references(canvas);
    await expect(section.getAllByRole("listitem")).toHaveLength(REFERENCE_LINKS_MAX);
    await expect(section.getByText("An exercise can have up to 10 links.")).toBeVisible();
    await expect(section.queryByRole("button", { name: "Add a video link" })).toBeNull();
  },
});

// References fail to load: the rest of the page stays, with Try again.
export const ReferencesFailToLoad = meta.story({
  args: { path: `/training/exercises/${pushUp?.id}` },
  beforeEach: ({ msw }) => {
    let calls = 0;
    msw.use(
      http.post(REFERENCE_LINKS, () =>
        ++calls === 1 ? failure("internal", 500) : ok({ items: PUSH_UP_LINKS }),
      ),
      ...api(),
    );
  },
  play: async ({ canvas }) => {
    await expect(await canvas.findByText("References couldn't be loaded.")).toBeVisible();
    await expect(canvas.getByRole("region", { name: "Push-up" })).toBeVisible();
    await userEvent.click(canvas.getByRole("button", { name: "Try again" }));
    await expect(await references(canvas)).toBeTruthy();
  },
});
