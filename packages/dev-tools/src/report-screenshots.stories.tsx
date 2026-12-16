import { DEV_USER_STORAGE_KEY } from "@wellkin/core";
import { ClockProvider } from "@wellkin/core/web";
import { HttpResponse, http } from "msw";
import { expect, fn, userEvent, waitFor, within } from "storybook/test";
import { storyClock } from "../../../.storybook/story-clock.ts";
import preview from "../../../.storybook/preview.tsx";
import { App, appQueryClient, devUsers, IKE, NOVA } from "./dev-tools.fixtures.tsx";
import { DevTools } from "./dev-tools.tsx";

/** The Finding bodies the stubbed server received, newest last. */
let received: unknown[] = [];

/** Each call to the stubbed `getDisplayMedia`: what it was asked, and what the tab showed. */
let captures: { options: unknown; toolbarShown: boolean; stream: MediaStream }[] = [];

/** A stream of a plain frame, standing in for the shared tab. */
function tabStream(): MediaStream {
  const frame = document.createElement("canvas");
  frame.width = 320;
  frame.height = 200;
  const paint = () => {
    const context = frame.getContext("2d");
    if (!context) throw new Error("no 2d context");
    context.fillStyle = "#2f855a";
    context.fillRect(0, 0, frame.width, frame.height);
  };
  paint();
  const stream = frame.captureStream();
  // A canvas stream sends a frame only when the canvas is painted after it starts.
  requestAnimationFrame(paint);
  return stream;
}

const TOOLBAR_PILL = /^DEV/;

const meta = preview.meta({
  title: "Dev/DevTools/Report/Screenshots",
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
    captures = [];
    msw.use(
      http.get("/api/dev/users", () => HttpResponse.json(devUsers)),
      http.post("/api/dev/findings", async ({ request }) => {
        received.push(await request.json());
        return HttpResponse.json(
          { number: 412, url: "https://github.com/drewcgross/Wellkin/issues/412", warnings: [] },
          { status: 201 },
        );
      }),
    );
    Object.defineProperty(navigator.mediaDevices, "getDisplayMedia", {
      configurable: true,
      value: async (options: unknown) => {
        const toolbarShown =
          within(document.body).queryByRole("button", { name: TOOLBAR_PILL }) !== null;
        const stream = tabStream();
        captures.push({ options, toolbarShown, stream });
        return stream;
      },
    });
    localStorage.setItem(DEV_USER_STORAGE_KEY, IKE);
    return () => {
      localStorage.removeItem(DEV_USER_STORAGE_KEY);
      // Back to the browser's own, on the prototype.
      Reflect.deleteProperty(navigator.mediaDevices, "getDisplayMedia");
    };
  },
});

type Canvas = ReturnType<typeof within>;

async function openReport(canvas: Canvas) {
  await userEvent.click(await canvas.findByRole("button", { name: "DEV · Ike Imperial" }));
  await userEvent.click(canvas.getByRole("tab", { name: "Report" }));
}

async function draft(canvas: Canvas) {
  await userEvent.type(canvas.getByRole("textbox", { name: "Title" }), "Chart overlaps legend");
  await userEvent.type(canvas.getByRole("textbox", { name: "What you saw" }), "The legend.");
}

const ALT = `Screenshot of ${window.location.pathname} as Ike Imperial`;

/** Presses Capture once the last capture has finished, and waits for the thumbnail it adds. */
async function captureScreenshot(canvas: Canvas) {
  const before = canvas.queryAllByRole("img", { name: ALT }).length;
  const capture = canvas.getByRole("button", { name: "Capture screenshot" });
  await waitFor(() => expect(capture).toBeEnabled());
  await userEvent.click(capture);
  await waitFor(() => expect(canvas.getAllByRole("img", { name: ALT })).toHaveLength(before + 1));
}

// Capture offers the current tab, hides the toolbar for the shot, then shows it and a thumbnail.
export const CaptureAddsThumbnail = meta.story({
  play: async ({ canvas }) => {
    await openReport(canvas);
    await userEvent.click(canvas.getByRole("button", { name: "Capture screenshot" }));

    const thumbnail = await canvas.findByRole("img", { name: ALT });
    await expect(thumbnail).toBeVisible();
    await expect(thumbnail.getAttribute("src")).toMatch(/^data:image\/png;base64,iVBORw0KGgo/);
    await expect(captures).toMatchObject([
      { options: { preferCurrentTab: true }, toolbarShown: false },
    ]);
    // The tab is shared for one frame only.
    await expect(
      captures[0]?.stream.getTracks().every((track) => track.readyState === "ended"),
    ).toBe(true);
    await expect(canvas.getByRole("button", { name: TOOLBAR_PILL })).toBeVisible();

    // A second capture adds a second thumbnail.
    await captureScreenshot(canvas);
    await expect(canvas.getAllByRole("img", { name: ALT })).toHaveLength(2);
  },
});

// Each thumbnail can be removed; with none left, the Finding files without screenshots.
export const RemoveThumbnail = meta.story({
  play: async ({ canvas }) => {
    await openReport(canvas);
    await captureScreenshot(canvas);
    await captureScreenshot(canvas);

    await userEvent.click(canvas.getByRole("button", { name: "Remove screenshot 1" }));
    await expect(canvas.getAllByRole("img", { name: ALT })).toHaveLength(1);
    await userEvent.click(canvas.getByRole("button", { name: "Remove screenshot 1" }));
    await expect(canvas.queryByRole("img", { name: ALT })).not.toBeInTheDocument();
    await expect(
      canvas.queryByRole("button", { name: "Remove screenshot 1" }),
    ).not.toBeInTheDocument();

    await draft(canvas);
    await userEvent.click(canvas.getByRole("button", { name: "File issue" }));
    await canvas.findByText("Filed as issue #412.");
    await expect(received).toMatchObject([{ screenshots: [] }]);
  },
});

// The screenshots go with the Finding, each stamped with the route and persona it shows; the
// context stays with the first, even when the persona changes before filing.
export const SubmitIncludesScreenshots = meta.story({
  play: async ({ canvas }) => {
    const capturedUrl = window.location.href;
    await openReport(canvas);
    await captureScreenshot(canvas);

    // Switch to Nova and capture again: each screenshot names who it shows.
    await userEvent.click(canvas.getByRole("tab", { name: "Users" }));
    await userEvent.click(await canvas.findByRole("button", { name: /Nova New/ }));
    await userEvent.click(await canvas.findByRole("button", { name: "DEV · Nova New" }));
    await expect(localStorage.getItem(DEV_USER_STORAGE_KEY)).toBe(NOVA);
    await userEvent.click(canvas.getByRole("tab", { name: "Report" }));
    const novaAlt = `Screenshot of ${window.location.pathname} as Nova New`;
    await userEvent.click(canvas.getByRole("button", { name: "Capture screenshot" }));
    await canvas.findByRole("img", { name: novaAlt });
    await draft(canvas);
    await userEvent.click(canvas.getByRole("button", { name: "File issue" }));

    await canvas.findByText("Filed as issue #412.");
    const png = expect.stringMatching(/^iVBORw0KGgo/);
    await expect(received).toEqual([
      expect.objectContaining({
        screenshots: [
          { png, alt: ALT, url: capturedUrl, persona: { id: IKE, name: "Ike Imperial" } },
          { png, alt: novaAlt, url: capturedUrl, persona: { id: NOVA, name: "Nova New" } },
        ],
        context: expect.objectContaining({
          url: capturedUrl,
          persona: { id: IKE, name: "Ike Imperial" },
        }),
      }),
    ]);
  },
});

// When filing fails, the screenshots stay with the draft for the next try.
export const FailureKeepsScreenshots = meta.story({
  beforeEach: ({ msw }) => {
    msw.use(
      http.post("/api/dev/findings", () =>
        HttpResponse.json(
          { error: { code: "filing_failed", message: "gh issue create failed: HTTP 502" } },
          { status: 502 },
        ),
      ),
    );
  },
  play: async ({ canvas }) => {
    await openReport(canvas);
    await captureScreenshot(canvas);
    await draft(canvas);
    await userEvent.click(canvas.getByRole("button", { name: "File issue" }));

    await expect(await canvas.findByRole("alert")).toHaveTextContent(
      "gh issue create failed: HTTP 502",
    );
    await expect(canvas.getByRole("img", { name: ALT })).toBeVisible();
  },
});

// Cancelling the browser's share prompt adds nothing, says nothing, and brings the toolbar back.
export const CancelledCapture = meta.story({
  beforeEach: () => {
    Object.defineProperty(navigator.mediaDevices, "getDisplayMedia", {
      configurable: true,
      value: async () => {
        throw new DOMException("Permission denied", "NotAllowedError");
      },
    });
  },
  play: async ({ canvas }) => {
    await openReport(canvas);
    const capture = canvas.getByRole("button", { name: "Capture screenshot" });
    await userEvent.click(capture);

    await expect(await canvas.findByRole("button", { name: TOOLBAR_PILL })).toBeVisible();
    await waitFor(() => expect(capture).toBeEnabled());
    await expect(canvas.queryByRole("img")).not.toBeInTheDocument();
    await expect(canvas.queryByRole("alert")).not.toBeInTheDocument();
  },
});
