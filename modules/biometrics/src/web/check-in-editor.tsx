import { type DescriptorOf, newEntityId } from "@wellkin/core";
import { Button, FormField, toast, useClock, useText } from "@wellkin/core/web";
import { LoaderCircle } from "lucide-react";
import { useId, useState } from "react";
import type { BiometricsMessages } from "../../messages.ts";
import { MeasureMembers } from "./measure-members.tsx";
import { type CheckIn, checkInName, useCheckInCommand } from "./check-ins-query.ts";
import { knownMembers } from "./set-command.ts";
import type { Measure } from "./display.ts";

type BiometricsText = DescriptorOf<BiometricsMessages>;
type CreateInput = { id: string; name: string; members: string[] };

export interface CheckInEditorProps {
  /** The check-in to edit; a new one is created without it. */
  checkIn?: CheckIn | undefined;
  /** The measures the user can make members. */
  measures: readonly Measure[];
  onSaved: (checkIn: CheckIn) => void;
}

/**
 * Creates a check-in or changes one's name and members (spec #51 "Check-ins"). A provided
 * check-in keeps its translated name unless the user types a different one.
 */
export function CheckInEditor({ checkIn, measures, onSaved }: CheckInEditorProps) {
  const text = useText();
  const say = (descriptor: BiometricsText) => text(descriptor);
  const clock = useClock();
  const id = useId();
  const shownName = checkIn ? checkInName(checkIn, text) : "";
  const [name, setName] = useState(shownName);
  const [members, setMembers] = useState<Measure["id"][]>(() =>
    checkIn ? knownMembers(checkIn.members, measures) : [],
  );
  const [nameError, setNameError] = useState<BiometricsText | undefined>();
  // The create sent without a confirmed outcome: sending again resends it, id included, until
  // the draft changes, so the server stores it at most once.
  const [pending, setPending] = useState<CreateInput | null>(null);

  const saved = (stored: CheckIn) => {
    toast.success({ key: "modules.biometrics.checkIns.saved" } satisfies BiometricsText);
    onSaved(stored);
  };
  const create = useCheckInCommand("modules.biometrics.createCheckIn", saved);
  const edit = useCheckInCommand("modules.biometrics.editCheckIn", saved);
  const saving = create.isPending || edit.isPending;

  const change = (apply: () => void) => {
    apply();
    setPending(null);
  };

  const submit = () => {
    if (name.trim() === "") {
      setNameError({ key: "modules.biometrics.checkIns.enterName" });
      return;
    }
    setNameError(undefined);
    if (!checkIn) {
      const input = pending ?? { id: newEntityId(clock), name, members };
      setPending(input);
      create.mutate(input);
      return;
    }
    const renamed = name.trim() !== shownName.trim();
    const reordered =
      members.length !== checkIn.members.length ||
      members.some((member, index) => member !== checkIn.members[index]);
    if (!renamed && !reordered) {
      onSaved(checkIn);
      return;
    }
    edit.mutate({
      id: checkIn.id,
      expectedVersion: checkIn.version,
      ...(renamed ? { name } : {}),
      ...(reordered ? { members } : {}),
    });
  };

  return (
    <form
      noValidate
      aria-labelledby={`${id}-title`}
      className="flex max-w-xl flex-col gap-6"
      onSubmit={(event) => {
        event.preventDefault();
        submit();
      }}
    >
      <h1 id={`${id}-title`} className="text-3xl">
        {say({
          key: checkIn
            ? "modules.biometrics.checkIns.editTitle"
            : "modules.biometrics.checkIns.new",
        })}
      </h1>
      <fieldset disabled={saving} className="flex flex-col gap-6">
        <FormField
          className="w-72"
          label={{ key: "modules.biometrics.checkIns.name" } satisfies BiometricsText}
          maxLength={100}
          autoComplete="off"
          value={name}
          error={nameError}
          onChange={(event) => change(() => setName(event.target.value))}
        />
        <MeasureMembers
          of="checkIn"
          measures={measures}
          members={members}
          onChange={(next) => change(() => setMembers(next))}
        />
        <div>
          <Button type="submit" disabled={saving}>
            {saving && <LoaderCircle aria-hidden className="size-5 animate-spin" />}
            {saving
              ? text({ key: "core.actions.saving" })
              : say({ key: "modules.biometrics.checkIns.save" })}
          </Button>
        </div>
      </fieldset>
    </form>
  );
}
