import { LOCALE } from "@wellkin/core";
import { type TrainingText, useTrainingText } from "./training-text.ts";

/** An equipment requirement as `requirementText` reads it. */
export type RequirementShape =
  | { kind: "unknown" }
  | { kind: "none" }
  | { kind: "needs"; needs: readonly (readonly { name: string }[])[] };

const or = new Intl.ListFormat(LOCALE, { type: "disjunction" });
const and = new Intl.ListFormat(LOCALE, { type: "conjunction" });

/**
 * An equipment requirement in words: a message when it is unknown or needs none, else the
 * equipment's own names, every need joined by "and" and each need's alternatives by "or".
 */
export function requirementText(requirement: RequirementShape): TrainingText | string {
  if (requirement.kind === "unknown") return { key: "modules.training.equipment.unknown" };
  if (requirement.kind === "none") return { key: "modules.training.equipment.none" };
  return and.format(requirement.needs.map((need) => or.format(need.map(({ name }) => name))));
}

/** Renders an equipment requirement in words. */
export function useRequirementText(): (requirement: RequirementShape) => string {
  const say = useTrainingText();
  return (requirement) => {
    const text = requirementText(requirement);
    return typeof text === "string" ? text : say(text);
  };
}
