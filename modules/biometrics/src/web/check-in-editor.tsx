import { newEntityId } from "@wellkin/core";
import {
  type FocusedTaskBack,
  FocusedTask,
  FormField,
  toast,
  useClock,
  useText,
} from "@wellkin/core/web";
import { useState } from "react";
import { MeasurementMembers } from "./measurement-members.tsx";
import { GROUP_DESCRIPTION_MAX_LENGTH } from "../group-description.ts";
import {
  type CheckIn,
  checkInDescription,
  checkInName,
  useCheckInCommand,
} from "./check-ins-query.ts";
import { knownMembers, sameMembers } from "./set-command.ts";
import type { Measurement } from "./display.ts";
import type { BiometricsText } from "./biometrics-text.ts";

type CreateInput = { id: string; name: string; description: string; members: string[] };

export interface CheckInEditorProps {
  /** The check-in to edit; a new one is created without it. */
  checkIn?: CheckIn | undefined;
  /** The measurements the user can make members. */
  measurements: readonly Measurement[];
  /** Where the user started, which Cancel returns to. */
  back: FocusedTaskBack;
  onSaved: (checkIn: CheckIn) => void;
}

/**
 * Creates a check-in or changes one's name, description and members. A provided check-in keeps its
 * translated name and default description unless the user types different ones; clearing the
 * description leaves it with none. A focused task: leaving with changes asks first.
 */
export function CheckInEditor({ checkIn, measurements, back, onSaved }: CheckInEditorProps) {
  const text = useText();
  const clock = useClock();
  const shownName = checkIn ? checkInName(checkIn, text) : "";
  const [name, setName] = useState(shownName);
  const shownDescription = checkIn ? (checkInDescription(checkIn, text) ?? "") : "";
  const [description, setDescription] = useState(shownDescription);
  const [shownMembers] = useState<Measurement["id"][]>(() =>
    checkIn ? knownMembers(checkIn.members, measurements) : [],
  );
  const [members, setMembers] = useState(shownMembers);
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

  const dirty =
    name !== shownName || description !== shownDescription || !sameMembers(members, shownMembers);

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
    const reordered = !sameMembers(members, checkIn.members);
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
    <FocusedTask
      heading={
        {
          key: checkIn
            ? "modules.biometrics.checkIns.editTitle"
            : "modules.biometrics.checkIns.new",
        } satisfies BiometricsText
      }
      back={back}
      dirty={dirty}
      saving={saving}
      submitLabel={{ key: "modules.biometrics.checkIns.save" } satisfies BiometricsText}
      onSubmit={submit}
    >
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
    </FocusedTask>
  );
}
