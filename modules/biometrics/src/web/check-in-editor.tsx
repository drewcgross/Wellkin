import { newEntityId } from "@wellkin/core";
import { Button, FormField, toast, useClock, useText } from "@wellkin/core/web";
import { LoaderCircle } from "lucide-react";
import { useId, useState } from "react";
import { MeasurementMembers } from "./measurement-members.tsx";
import { GROUP_DESCRIPTION_MAX_LENGTH } from "../group-description.ts";
import {
  type CheckIn,
  checkInDescription,
  checkInName,
  useCheckInCommand,
} from "./check-ins-query.ts";
import { knownMembers } from "./set-command.ts";
import type { Measurement } from "./display.ts";
import { type BiometricsText, useBiometricsText } from "./biometrics-text.ts";

type CreateInput = { id: string; name: string; description: string; members: string[] };

export interface CheckInEditorProps {
  /** The check-in to edit; a new one is created without it. */
  checkIn?: CheckIn | undefined;
  /** The measurements the user can make members. */
  measurements: readonly Measurement[];
  onSaved: (checkIn: CheckIn) => void;
}

/**
 * Creates a check-in or changes one's name, description and members. A provided check-in keeps its
 * translated name and default description unless the user types different ones; clearing the
 * description leaves it with none.
 */
export function CheckInEditor({ checkIn, measurements, onSaved }: CheckInEditorProps) {
  const text = useText();
  const say = useBiometricsText();
  const clock = useClock();
  const id = useId();
  const shownName = checkIn ? checkInName(checkIn, text) : "";
  const [name, setName] = useState(shownName);
  const shownDescription = checkIn ? (checkInDescription(checkIn, text) ?? "") : "";
  const [description, setDescription] = useState(shownDescription);
  const [members, setMembers] = useState<Measurement["id"][]>(() =>
    checkIn ? knownMembers(checkIn.members, measurements) : [],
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
      const input = pending ?? { id: newEntityId(clock), name, description, members };
      setPending(input);
      create.mutate(input);
      return;
    }
    const renamed = name.trim() !== shownName.trim();
    const described = description.trim() !== shownDescription.trim();
    const reordered =
      members.length !== checkIn.members.length ||
      members.some((member, index) => member !== checkIn.members[index]);
    if (!renamed && !described && !reordered) {
      onSaved(checkIn);
      return;
    }
    edit.mutate({
      id: checkIn.id,
      expectedVersion: checkIn.version,
      ...(renamed ? { name } : {}),
      ...(described ? { description } : {}),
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
      <h2 id={`${id}-title`} className="text-2xl">
        {say({
          key: checkIn
            ? "modules.biometrics.checkIns.editTitle"
            : "modules.biometrics.checkIns.new",
        })}
      </h2>
      <fieldset disabled={saving} className="flex flex-col gap-6">
        <FormField
          className="w-full max-w-72"
          label={{ key: "modules.biometrics.checkIns.name" } satisfies BiometricsText}
          maxLength={100}
          autoComplete="off"
          value={name}
          error={nameError}
          onChange={(event) => change(() => setName(event.target.value))}
        />
        <FormField
          label={{ key: "modules.biometrics.checkIns.description" } satisfies BiometricsText}
          maxLength={GROUP_DESCRIPTION_MAX_LENGTH}
          autoComplete="off"
          value={description}
          hint={
            {
              key: "modules.biometrics.groups.descriptionHint",
              values: { limit: String(GROUP_DESCRIPTION_MAX_LENGTH) },
            } satisfies BiometricsText
          }
          onChange={(event) => change(() => setDescription(event.target.value))}
        />
        <MeasurementMembers
          of="checkIn"
          measurements={measurements}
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
