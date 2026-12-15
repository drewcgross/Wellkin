import type { WebModuleFrame } from "@wellkin/core/web";
import { lazy, type ReactNode, Suspense } from "react";
import { PageEditorProvider, usePageEditor } from "./page-editor.tsx";
import { PreviewProvider, usePreview } from "./preview.tsx";

// Loaded with the first preview, so the app's first load doesn't carry the banner's sheet.
const Banner = lazy(async () => ({
  default: (await import("./preview-banner.tsx")).PreviewBanner,
}));

// Loaded when the dock first opens, so the app's first load doesn't carry the entry editor.
const Dock = lazy(async () => ({
  default: (await import("./page-editor-dock.tsx")).PageEditorDock,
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

/** The page editor dock while it is open; nothing otherwise. */
function DockWhileOpen() {
  const { session } = usePageEditor();
  if (!session) return null;
  return (
    <Suspense fallback={null}>
      <Dock session={session} />
    </Suspense>
  );
}

/** Preview outside the page editor: a preview hides the dock and its draft wording. */
function ContentProvider({ pageOwner, children }: { pageOwner: string; children: ReactNode }) {
  return (
    <PreviewProvider pageOwner={pageOwner}>
      <PageEditorProvider pageOwner={pageOwner}>{children}</PageEditorProvider>
    </PreviewProvider>
  );
}

/**
 * Content management around every page: content preview, with its banner under the app's
 * banner, and the page editor dock beside the page.
 */
export const contentFrame: WebModuleFrame = {
  Provider: ContentProvider,
  Banner: BannerWhilePreviewing,
  Dock: DockWhileOpen,
};
