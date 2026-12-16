// Chrome reads `preferCurrentTab` to offer this tab first; TypeScript's DOM types don't know it yet.
type CaptureOptions = DisplayMediaStreamOptions & { preferCurrentTab: boolean };

/**
 * One frame of the current tab, as a base64 PNG with no `data:` prefix. The browser asks which
 * surface to share, offering this tab first; the stream stops as soon as the frame is grabbed.
 * Rejects with a `NotAllowedError` DOMException when the developer cancels the prompt.
 */
export async function captureTab(): Promise<string> {
  const options: CaptureOptions = { video: true, audio: false, preferCurrentTab: true };
  const stream = await navigator.mediaDevices.getDisplayMedia(options);
  try {
    const video = document.createElement("video");
    video.muted = true;
    video.srcObject = stream;
    await video.play();
    const frame = document.createElement("canvas");
    frame.width = video.videoWidth;
    frame.height = video.videoHeight;
    const context = frame.getContext("2d");
    if (!context) throw new Error("This browser can't draw the captured frame.");
    context.drawImage(video, 0, 0);
    video.srcObject = null;
    return frame.toDataURL("image/png").slice("data:image/png;base64,".length);
  } finally {
    for (const track of stream.getTracks()) track.stop();
  }
}

/** True when the developer dismissed the browser's share prompt: nothing to report. */
export function isCaptureCancelled(error: unknown): boolean {
  return error instanceof DOMException && error.name === "NotAllowedError";
}
