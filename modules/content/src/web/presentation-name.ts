import { type DescriptorOf, Presentation, type PresentationType } from "@wellkin/core";
import type { ContentMessages } from "../../messages.ts";

type ContentText = DescriptorOf<ContentMessages>;

/** Each presentation type's name on screen. */
export const PRESENTATION_NAMES: Readonly<Record<PresentationType, ContentText>> = {
  [Presentation.PageText]: { key: "system.content.presentation.pageText" },
  [Presentation.Notification]: { key: "system.content.presentation.notification" },
  [Presentation.Dialog]: { key: "system.content.presentation.dialog" },
  [Presentation.ValidationMessage]: { key: "system.content.presentation.validationMessage" },
  [Presentation.ScreenReaderText]: { key: "system.content.presentation.screenReaderText" },
};
