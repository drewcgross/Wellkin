import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { ClientProvider, createClient } from "@wellkin/client";
import { coreCatalogue, createTextRenderer } from "@wellkin/core";
import { TextProvider, UserMenu } from "@wellkin/core/web";
import { HttpResponse, http } from "msw";
import { expect, screen, userEvent, waitFor, within } from "storybook/test";
import preview from "../../../../.storybook/preview.tsx";
import { accountMessages } from "../../messages.ts";
import { Avatar } from "./avatar.tsx";

const API = "/api/capabilities/system/account";

const renderText = createTextRenderer({ bundled: { ...coreCatalogue, ...accountMessages } });

const ok = (value: unknown) => HttpResponse.json({ ok: true, value });
const failure = (code: string, status: number) =>
  HttpResponse.json({ ok: false, error: { code, message: "Failed" } }, { status });

interface Names {
  firstName: string | null;
  lastName: string | null;
  preferredName: string | null;
  fullName: string | null;
  initials: string | null;
}

/** The account module answering with `names`: what getPersonalDetails and getAvatar return. */
function answering({ initials, ...names }: Names) {
  return [
    http.post(`${API}/getPersonalDetails`, () =>
      ok({ ...names, shortName: names.preferredName ?? names.firstName, version: 1 }),
    ),
    http.post(`${API}/getAvatar`, () => ok({ choice: "initials", initials })),
  ];
}

/** The avatar where the frame puts it: in the banner's user menu button and the menu's header. */
function InTheUserMenu() {
  return (
    <QueryClientProvider
      client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}
    >
      <ClientProvider client={createClient()}>
        <TextProvider render={renderText}>
          <div className="flex justify-end">
            <UserMenu
              avatar={<Avatar placement="banner" />}
              header={<Avatar placement="menu" />}
              items={[{ label: { key: "core.preferences.title" }, onSelect: () => {} }]}
            />
          </div>
        </TextProvider>
      </ClientProvider>
    </QueryClientProvider>
  );
}

const meta = preview.meta({
  title: "Account/Avatar",
  component: InTheUserMenu,
  parameters: { layout: "padded" },
});

/** The initials `avatar` draws: part of the image, so not text in the page. */
function initialsOf(avatar: Element): string {
  return getComputedStyle(avatar, "::before").content.replace(/^"|"$/g, "");
}

/**
 * Waits for the avatar `find` finds to show the neutral figure, no initials. Found afresh each
 * time: the neutral avatar replaces the loading one.
 */
async function expectNeutral(find: () => Element) {
  await waitFor(() => expect(find().querySelector("svg")).not.toBeNull());
  await expect(initialsOf(find())).toBe("");
}

/** The avatar in the banner's user menu button, named for assistive technology. */
function bannerAvatar(canvas: { getByRole: typeof screen.getByRole }) {
  const button = canvas.getByRole("button", { name: "My account" });
  return within(button).getByRole("img", { name: "Your avatar" });
}

/**
 * Opens the user menu and returns its header: the avatar, hidden from assistive technology, then
 * the full name that speaks for it.
 */
async function openMenuHeader(canvas: { getByRole: typeof screen.getByRole }) {
  await userEvent.click(canvas.getByRole("button", { name: "My account" }));
  const menu = await screen.findByRole("menu", { name: "My account" });
  const header = menu.firstElementChild;
  if (!(header instanceof HTMLElement)) throw new Error("The menu has no header");
  const avatar = () => {
    const found = header.querySelector("[aria-hidden=true]");
    if (!found) throw new Error("The menu header has no avatar");
    return found;
  };
  return { header, avatar };
}

// Initials from the first and last name, never the preferred name; the menu header names the user
// by their full name.
export const Initials = meta.story({
  beforeEach: ({ msw }) => {
    msw.use(
      ...answering({
        firstName: "Margaret",
        lastName: "Hamilton",
        preferredName: "Peggy",
        fullName: "Margaret Hamilton",
        initials: "MH",
      }),
    );
  },
  play: async ({ canvas }) => {
    await waitFor(() => expect(initialsOf(bannerAvatar(canvas))).toBe("MH"));

    const { header, avatar } = await openMenuHeader(canvas);
    await waitFor(() => expect(initialsOf(avatar())).toBe("MH"));
    await waitFor(() => expect(header).toHaveTextContent("Margaret Hamilton"));
  },
});

// With only a first name, one letter; the full name is that name.
export const OneName = meta.story({
  beforeEach: ({ msw }) => {
    msw.use(
      ...answering({
        firstName: "Ada",
        lastName: null,
        preferredName: null,
        fullName: "Ada",
        initials: "A",
      }),
    );
  },
  play: async ({ canvas }) => {
    await waitFor(() => expect(initialsOf(bannerAvatar(canvas))).toBe("A"));
    const { header, avatar } = await openMenuHeader(canvas);
    await waitFor(() => expect(initialsOf(avatar())).toBe("A"));
    await waitFor(() => expect(header).toHaveTextContent("Ada"));
  },
});

// With only a preferred name there are no initials, so the avatar is neutral; the menu still names
// the user by their preferred name.
export const NoInitials = meta.story({
  beforeEach: ({ msw }) => {
    msw.use(
      ...answering({
        firstName: null,
        lastName: null,
        preferredName: "Peggy",
        fullName: "Peggy",
        initials: null,
      }),
    );
  },
  play: async ({ canvas }) => {
    await expectNeutral(() => bannerAvatar(canvas));
    const { header, avatar } = await openMenuHeader(canvas);
    await expectNeutral(avatar);
    await waitFor(() => expect(header).toHaveTextContent("Peggy"));
  },
});

// The account module is dark: the avatar is neutral, the menu names no one, and it still opens.
export const ModuleDark = meta.story({
  beforeEach: ({ msw }) => {
    msw.use(
      http.post(`${API}/getPersonalDetails`, () => failure("unavailable", 503)),
      http.post(`${API}/getAvatar`, () => failure("unavailable", 503)),
    );
  },
  play: async ({ canvas }) => {
    await expectNeutral(() => bannerAvatar(canvas));
    const { header, avatar } = await openMenuHeader(canvas);
    await expectNeutral(avatar);
    await expect(header).not.toHaveTextContent(/\S/);
  },
});
