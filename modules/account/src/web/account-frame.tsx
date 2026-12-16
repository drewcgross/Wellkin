import type { WebModuleFrame } from "@wellkin/core/web";
import type { ReactNode } from "react";
import { Avatar } from "./avatar.tsx";

/** The account module keeps no state around the page; it adds only the avatar. */
function PassThrough({ children }: { children: ReactNode }) {
  return children;
}

/** The user's avatar in the banner and the user menu. */
export const accountFrame: WebModuleFrame = { Provider: PassThrough, Avatar };
