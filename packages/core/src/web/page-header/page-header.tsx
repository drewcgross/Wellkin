import type { ReactNode } from "react";

export interface PageHeaderProps {
  /**
   * The page's or section's heading element, an h1 or h2 with its id, styled for its level; a
   * label that rides on the heading's line, such as a state, goes in with it.
   */
  heading: ReactNode;
  /** What the page or collection is, muted under the heading. */
  description?: ReactNode;
  /** The primary action, or the item's few actions, at the top right. */
  action?: ReactNode;
}

/**
 * The top of a page or collection: the heading and its description on the left, the action at
 * the top right at its own width. The description wraps beside the action, so its length never
 * moves it: the left region's width for wrapping is fixed, not its text's. Where the two no
 * longer fit side by side comfortably, the action goes under the description. What follows the
 * header sits at the page's section spacing, set by the page.
 */
export function PageHeader({ heading, description, action }: PageHeaderProps) {
  return (
    <div className="flex flex-wrap items-start justify-between gap-x-6 gap-y-3">
      <div className="flex min-w-0 flex-[1_1_20rem] flex-col gap-1 break-words">
        {heading}
        {description !== undefined && <p className="text-text-muted">{description}</p>}
      </div>
      {action !== undefined && (
        <div className="flex max-w-full shrink-0 flex-wrap items-center gap-2">{action}</div>
      )}
    </div>
  );
}
