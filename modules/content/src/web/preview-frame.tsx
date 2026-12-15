import type { WebModuleFrame } from "@wellkin/core/web";
import { lazy, Suspense } from "react";
import { PreviewProvider, usePreview } from "./preview.tsx";

// Loaded with the first preview, so the app's first load doesn't carry the banner's sheet.
const Banner = lazy(async () => ({
  default: (await import("./preview-banner.tsx")).PreviewBanner,
}));

/** The preview banner while a preview runs; nothing otherwise. */
function BannerWhilePreviewing() {
  const { previewing } = usePreview();
  if (!previewing) return null;
  return (
    <Suspense fallback={null}>
      <Banner target={previewing} />
    </Suspense>
  );
}

/** Content preview around every page: its state, and its banner under the app's banner. */
export const previewFrame: WebModuleFrame = {
  Provider: PreviewProvider,
  Banner: BannerWhilePreviewing,
};
