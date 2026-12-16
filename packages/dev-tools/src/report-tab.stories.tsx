import { DEV_USER_STORAGE_KEY } from "@wellkin/core";
import { findingRequestSchema } from "@wellkin/core/dev";
import { ClockProvider } from "@wellkin/core/web";
import { HttpResponse, http } from "msw";
import { expect, fn, userEvent, waitFor, within } from "storybook/test";
import { storyClock } from "../../../.storybook/story-clock.ts";
import preview from "../../../.storybook/preview.tsx";
import { App, appQueryClient, devUsers, IKE } from "./dev-tools.fixtures.tsx";
import { DevTools } from "./dev-tools.tsx";

const FILED = {
  number: 412,
  url: "https://github.com/drewcgross/Wellkin/issues/412",
  warnings: [],
};

/** The Finding bodies the stubbed server received, newest last. */
let received: unknown[] = [];

/** The page's console.error as the toolbar found it, in stories that watch it. */
let pageConsoleError = fn();

const meta = preview.meta({
  title: "Dev/DevTools/Report",
  component: DevTools,
  args: { queryClient: appQueryClient, navigate: fn(), children: <App /> },
  decorators: [
    (Story) => (
      <ClockProvider clock={storyClock}>
        <Story />
      </ClockProvider>
    ),
  ],
  beforeEach: ({ msw }) => {
    received = [];
    msw.use(
      http.get("/api/dev/users", () => HttpResponse.json(devUsers)),
      http.post("/api/dev/findings", async ({ request }) => {
        received.push(await request.json());
        return HttpResponse.json(FILED, { status: 201 });
      }),
    );
    localStorage.setItem(DEV_USER_STORAGE_KEY, IKE);
    return () => localStorage.removeItem(DEV_USER_STORAGE_KEY);
  },
});

type Canvas = ReturnType<typeof within>;

async function openReport(canvas: Canvas) {
  await userEvent.click(await canvas.findByRole("button", { name: "DEV · Ike Imperial" }));
  await userEvent.click(canvas.getByRole("tab", { name: "Report" }));
}

async function draft(canvas: Canvas, title: string, note: string) {
  await userEvent.type(canvas.getByRole("textbox", { name: "Title" }), title);
  await userEvent.type(canvas.getByRole("textbox", { name: "What you saw" }), note);
}

// A Defect goes to the server as typed, stamped with where and as whom it was seen.
export const FilesDefect = meta.story({
  play: async ({ canvas, args }) => {
    await openReport(canvas);
    await expect(canvas.getByRole("radio", { name: "Defect" })).toBeChecked();
    await draft(canvas, "Weight chart overlaps the legend", "The legend sits on the last point.");
    await userEvent.click(canvas.getByRole("button", { name: "File issue" }));

    await expect(await canvas.findByText("Filed as issue #412.")).toBeVisible();
    await expect(received).toEqual([
      {
        kind: "defect",
        title: "Weight chart overlaps the legend",
        note: "The legend sits on the last point.",
        context: {
          url: window.location.href,
          persona: { id: IKE, name: "Ike Imperial" },
          viewport: { width: window.innerWidth, height: window.innerHeight },
          userAgent: navigator.userAgent,
          capturedAt: storyClock.now().toISOString(),
        },
        evidence: [],
      },
    ]);
    await expect(canvas.getByRole("link", { name: "Open issue" })).toHaveAttribute(
      "href",
      FILED.url,
    );
    // Filing leaves the persona and the route alone.
    await expect(args.navigate).not.toHaveBeenCalled();
    await expect(localStorage.getItem(DEV_USER_STORAGE_KEY)).toBe(IKE);
    await expect(canvas.getByText("The app")).toBeVisible();
  },
});

// Console errors and failed API calls since the toolbar mounted travel with the Finding, while
// the page's own console.error and fetch behave exactly as before.
export const CarriesRuntimeEvidence = meta.story({
  beforeEach: ({ msw }) => {
    msw.use(
      http.get("/api/broken", () => HttpResponse.json({ error: "internal" }, { status: 500 })),
      http.get("/api/fine", () => HttpResponse.json({ ok: true })),
      http.post("/api/offline", () => HttpResponse.error()),
    );
    // Stands in for the page's console, so the story can see the original still runs.
    const original = console.error;
    pageConsoleError = fn();
    console.error = pageConsoleError;
    return () => {
      console.error = original;
    };
  },
  play: async ({ canvas }) => {
    await openReport(canvas);

    console.error("Chart failed to draw:", new Error("no points"));
    await expect(pageConsoleError).toHaveBeenCalledWith("Chart failed to draw:", expect.any(Error));
    const broken = await fetch("/api/broken?measurement=weight");
    await expect(broken.status).toBe(500);
    await expect(await broken.json()).toEqual({ error: "internal" });
    await expect((await fetch("/api/fine")).ok).toBe(true);
    await expect(fetch("/api/offline", { method: "POST" })).rejects.toThrow(TypeError);

    await draft(canvas, "Weight chart is blank", "No line at all.");
    await userEvent.click(canvas.getByRole("button", { name: "File issue" }));

    await expect(await canvas.findByText("Filed as issue #412.")).toBeVisible();
    const at = storyClock.now().toISOString();
    await expect(received).toMatchObject([
      {
        evidence: [
          {
            kind: "console-error",
            at,
            message: expect.stringMatching(/^Chart failed to draw: Error: no points/),
          },
          {
            kind: "failed-request",
            at,
            method: "GET",
            path: "/api/broken?measurement=weight",
            status: 500,
            body: '{"error":"internal"}',
          },
          {
            kind: "failed-request",
            at,
            method: "POST",
            path: "/api/offline",
            status: null,
            body: expect.stringContaining("TypeError"),
          },
        ],
      },
    ]);
  },
});

// Only the most recent entries travel, each cut short, so a noisy page can't overflow the issue.
export const KeepsRecentEvidence = meta.story({
  beforeEach: () => {
    const original = console.error;
    console.error = fn();
    return () => {
      console.error = original;
    };
  },
  play: async ({ canvas }) => {
    await openReport(canvas);
    for (let index = 1; index <= 25; index += 1) console.error(`Error ${index}`);
    console.error("x".repeat(600));

    await draft(canvas, "Noisy console", "Lots of errors.");
    await userEvent.click(canvas.getByRole("button", { name: "File issue" }));

    await expect(await canvas.findByText("Filed as issue #412.")).toBeVisible();
    const [finding] = findingRequestSchema.array().parse(received);
    const messages = (finding?.evidence ?? []).map((entry) =>
      entry.kind === "console-error" ? entry.message : entry.body,
    );
    await expect(messages).toHaveLength(20);
    await expect(messages[0]).toBe("Error 7");
    await expect(messages.at(-1)).toHaveLength(500);
  },
});

// Choosing Enhancement files the Finding as one.
export const FilesEnhancement = meta.story({
  play: async ({ canvas }) => {
    await openReport(canvas);
    await userEvent.click(canvas.getByRole("radio", { name: "Enhancement" }));
    await draft(canvas, "Show the goal line on the chart", "It would help to see the target.");
    await userEvent.click(canvas.getByRole("button", { name: "File issue" }));

    await expect(await canvas.findByText("Filed as issue #412.")).toBeVisible();
    await expect(received).toMatchObject([{ kind: "enhancement" }]);
  },
});

// "Report another" clears the form back to a fresh Defect, ready for the next Finding.
export const ReportAnother = meta.story({
  play: async ({ canvas }) => {
    await openReport(canvas);
    await userEvent.click(canvas.getByRole("radio", { name: "Enhancement" }));
    await draft(canvas, "First", "One.");
    await userEvent.click(canvas.getByRole("button", { name: "File issue" }));
    await userEvent.click(await canvas.findByRole("button", { name: "Report another" }));

    await expect(canvas.queryByText("Filed as issue #412.")).not.toBeInTheDocument();
    await expect(canvas.getByRole("textbox", { name: "Title" })).toHaveValue("");
    // Focus moves on the next frame, once the form has mounted again.
    await waitFor(() => expect(canvas.getByRole("textbox", { name: "Title" })).toHaveFocus());
    await expect(canvas.getByRole("textbox", { name: "What you saw" })).toHaveValue("");
    await expect(canvas.getByRole("radio", { name: "Defect" })).toBeChecked();

    await draft(canvas, "Second", "Two.");
    await userEvent.click(canvas.getByRole("button", { name: "File issue" }));
    await expect(await canvas.findByText("Filed as issue #412.")).toBeVisible();
    await expect(received).toMatchObject([{ title: "First" }, { title: "Second", kind: "defect" }]);
  },
});

// A filed issue with warnings lists them beside the link, so they can be fixed by hand.
export const FiledWithWarnings = meta.story({
  beforeEach: ({ msw }) => {
    msw.use(
      http.post("/api/dev/findings", () =>
        HttpResponse.json(
          { ...FILED, warnings: ["The sub-issue link failed; link it to #120 by hand."] },
          { status: 201 },
        ),
      ),
    );
  },
  play: async ({ canvas }) => {
    await openReport(canvas);
    await draft(canvas, "Weight chart overlaps the legend", "The legend sits on the last point.");
    await userEvent.click(canvas.getByRole("button", { name: "File issue" }));

    await expect(
      await canvas.findByText("The sub-issue link failed; link it to #120 by hand."),
    ).toBeVisible();
    await expect(canvas.getByRole("link", { name: "Open issue" })).toBeVisible();
  },
});

// When gh can't file, the toolbar says why and keeps the draft to try again.
export const FailureKeepsDraft = meta.story({
  beforeEach: ({ msw }) => {
    msw.use(
      http.post("/api/dev/findings", () =>
        HttpResponse.json(
          {
            error: {
              code: "gh_unavailable",
              message: "gh isn't logged in. Run gh auth login, then try again.",
            },
          },
          { status: 503 },
        ),
      ),
    );
  },
  play: async ({ canvas }) => {
    await openReport(canvas);
    await userEvent.click(canvas.getByRole("radio", { name: "Enhancement" }));
    await draft(canvas, "Show the goal line", "It would help.");
    await userEvent.click(canvas.getByRole("button", { name: "File issue" }));

    await expect(await canvas.findByRole("alert")).toHaveTextContent(
      "gh isn't logged in. Run gh auth login, then try again.",
    );
    await expect(canvas.getByRole("textbox", { name: "Title" })).toHaveValue("Show the goal line");
    await expect(canvas.getByRole("textbox", { name: "What you saw" })).toHaveValue(
      "It would help.",
    );
    await expect(canvas.getByRole("radio", { name: "Enhancement" })).toBeChecked();
    await expect(canvas.getByRole("button", { name: "File issue" })).toBeEnabled();
  },
});

// A server with no Finding route still gets a reason, and the draft survives closing the panel.
export const RouteMissingKeepsDraft = meta.story({
  beforeEach: ({ msw }) => {
    msw.use(http.post("/api/dev/findings", () => new HttpResponse(null, { status: 404 })));
  },
  play: async ({ canvas }) => {
    await openReport(canvas);
    await draft(canvas, "Weight chart overlaps the legend", "The legend sits on the last point.");
    await userEvent.click(canvas.getByRole("button", { name: "File issue" }));

    await expect(await canvas.findByRole("alert")).toHaveTextContent(
      "/api/dev/findings answered 404. Is the server running with WELLKIN_AUTH=dev?",
    );
    const pill = canvas.getByRole("button", { name: "DEV · Ike Imperial" });
    await userEvent.click(pill);
    await userEvent.click(pill);
    await waitFor(() =>
      expect(canvas.getByRole("textbox", { name: "Title" })).toHaveValue(
        "Weight chart overlaps the legend",
      ),
    );
  },
});
