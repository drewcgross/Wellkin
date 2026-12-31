import { Button, Dialog } from "@wellkin/core/web";
import { Plus } from "lucide-react";
import { useTrainingText } from "../../training-text.ts";
import { useRoutineFacts } from "./group-routines.tsx";
import type { GroupRoutine } from "./groups-query.ts";

/** The system routines that can still go in the group, by name: all but the retired. */
export function AddRoutinesDialog({
  routines,
  onAdd,
  onClose,
}: {
  routines: readonly GroupRoutine[];
  onAdd: (routine: GroupRoutine) => void;
  onClose: () => void;
}) {
  const say = useTrainingText();
  const factsOf = useRoutineFacts();
  return (
    <Dialog title={say({ key: "modules.training.administration.groups.add" })} onClose={onClose}>
      {routines.length === 0 ? (
        <p className="text-text-muted">
          {say({ key: "modules.training.administration.groups.add.none" })}
        </p>
      ) : (
        <ul className="flex flex-col">
          {routines.map((routine) => (
            <li
              key={routine.id}
              className="border-border flex items-center gap-3 py-2 not-first:border-t"
            >
              <div className="flex min-w-0 flex-1 flex-col gap-0.5 break-words">
                <p className="text-text-strong font-semibold">{routine.name}</p>
                <p className="text-text-muted text-sm">{factsOf(routine, true)}</p>
                {!routine.ready && (
                  <p className="text-sm font-semibold">
                    {say({ key: "modules.training.administration.routines.notReady" })}
                  </p>
                )}
              </div>
              <Button
                variant="link"
                className="shrink-0"
                aria-label={say({
                  key: "modules.training.administration.groups.add.one",
                  values: { name: routine.name },
                })}
                onClick={() => onAdd(routine)}
              >
                <Plus aria-hidden className="size-5" />
              </Button>
            </li>
          ))}
        </ul>
      )}
    </Dialog>
  );
}
