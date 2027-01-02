import { z } from "zod";
import { groupFields } from "../../../routine/group-input.ts";
import type { RoutineLevel } from "../../../routine/routine-document.ts";
import type { AdministeredGroup } from "./groups-query.ts";

/** A group as its editor holds it: what is typed, and its routines' ids in order. */
export interface GroupDraft {
  name: string;
  level: RoutineLevel | null;
  description: string;
  routines: readonly string[];
}

export const EMPTY_GROUP: GroupDraft = { name: "", level: null, description: "", routines: [] };

export const draftOfGroup = ({
  name,
  level,
  description,
  routines,
}: AdministeredGroup): GroupDraft => ({
  name,
  level,
  description: description ?? "",
  routines: routines.map(({ id }) => id),
});

const sameRoutines = (a: readonly string[], b: readonly string[]) => a.join() === b.join();

export const isSameDraft = (a: GroupDraft, b: GroupDraft): boolean =>
  a.name === b.name &&
  a.level === b.level &&
  a.description === b.description &&
  sameRoutines(a.routines, b.routines);

/** The draft once `sent` was stored as `saved`: what was changed while it was on its way stays. */
export function draftAfterSaving(now: GroupDraft, sent: GroupDraft, saved: GroupDraft): GroupDraft {
  return {
    name: now.name === sent.name ? saved.name : now.name,
    level: now.level === sent.level ? saved.level : now.level,
    description: now.description === sent.description ? saved.description : now.description,
    routines: sameRoutines(now.routines, sent.routines) ? saved.routines : now.routines,
  };
}

export const groupInputOf = ({ name, level, description, routines }: GroupDraft) => ({
  name,
  level,
  description: description.trim() === "" ? null : description,
  routines: [...routines],
});

const stored = z.object(groupFields).transform((group) => JSON.stringify(group));

/** Whether `group` holds what `sent` asks for, so a save sent again can tell it was stored. */
export function holdsGroup(
  group: AdministeredGroup,
  sent: ReturnType<typeof groupInputOf>,
): boolean {
  const asked = stored.safeParse(sent);
  return asked.success && asked.data === stored.parse(groupInputOf(draftOfGroup(group)));
}

/** `routines` with the one at `from` at `to` instead. */
export const movedTo = (routines: readonly string[], from: number, to: number): string[] => {
  const moved = routines[from];
  return moved === undefined ? [...routines] : routines.toSpliced(from, 1).toSpliced(to, 0, moved);
};
