import type { DescriptorOf } from "@wellkin/core";
import type { AccountMessages } from "../../messages.ts";

/** A descriptor of one of the module's UI text keys. */
export type AccountText = DescriptorOf<AccountMessages>;

/** The Personal details tab's heading, which also names its form. */
export const PERSONAL_DETAILS_TITLE = {
  key: "system.account.personalDetails.title",
} as const satisfies AccountText;
