import { newEntityId } from "@wellkin/core";
import { Button, FormField, toast, useClock, useText } from "@wellkin/core/web";
import { LoaderCircle } from "lucide-react";
import { useId, useState } from "react";
import { GROUP_DESCRIPTION_MAX_LENGTH } from "../group-description.ts";
import type { Measurement } from "./display.ts";
import { MeasurementMembers } from "./measurement-members.tsx";
import { knownMembers } from "./set-command.ts";
import { type TrackingGroup, useTrackingGroupCommand } from "./tracking-groups-query.ts";
import { type BiometricsText, useBiometricsText } from "./biometrics-text.ts";

type CreateInput = { id: string; name: string; description: string; members: string[] };

export interface TrackingGroupEditorProps {
  /** The tracking group to edit; a new one is created without it. */
  group?: TrackingGroup | undefined;
  /** The measurements the user can make members: every measurement they can see. */
  measurements: readonly Measurement[];
  onSaved: (group: TrackingGroup) => void;
}

/** Creates a tracking group or changes one's name, description and members. */
export function TrackingGroupEditor({ group, measurements, onSaved }: TrackingGroupEditorProps) {
  const text = useText();
  const say = useBiometricsText();
  const clock = useClock();
  const id = useId();
  const [name, setName] = useState(group?.name ?? "");
  const [description, setDescription] = useState(group?.description ?? "");
  // Members the user can no longer see are left out: saving keeps only those listed.
  const [members, setMembers] = useState<Measurement["id"][]>(() =>
    group ? knownMembers(group.members, measurements) : [],
  );
  const [nameError, setNameError] = useState<BiometricsText | undefined>();
  // The create sent without a confirmed outcome: sending again resends it, id included, until
  // the draft changes, so the server stores it at most once.
  const [pending, setPending] = useState<CreateInput | null>(null);

  const saved = (stored: TrackingGroup) => {
    toast.success({ key: "modules.biometrics.trackingGroups.saved" } satisfies BiometricsText);
    onSaved(stored);
  };
  const create = useTrackingGroupCommand("modules.biometrics.createTrackingGroup", saved);
  const edit = useTrackingGroupCommand("modules.biometrics.editTrackingGroup", saved);
  const saving = create.isPending || edit.isPending;

  const change = (apply: () => void) => {
    apply();
    setPending(null);
  };

  const submit = () => {
    if (name.trim() === "") {
      setNameError({ key: "modules.biometrics.trackingGroups.enterName" });
      return;
    }
    setNameError(undefined);
    if (!group) {
      const input = pending ?? { id: newEntityId(clock), name, description, members };
      setPending(input);
      create.mutate(input);
      return;
    }
    const renamed = name.trim() !== group.name;
    const described = description.trim() !== (group.description ?? "");
    const reordered =
      members.length !== group.members.length ||
      members.some((member, index) => member !== group.members[index]);
    if (!renamed && !described && !reordered) {
      onSaved(group);
      return;
    }
    edit.mutate({
      id: group.id,
      expectedVersion: group.version,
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
          key: group
            ? "modules.biometrics.trackingGroups.editTitle"
            : "modules.biometrics.trackingGroups.new",
        })}
      </h2>
      <fieldset disabled={saving} className="flex flex-col gap-6">
        <FormField
          className="w-full max-w-72"
          label={{ key: "modules.biometrics.trackingGroups.name" } satisfies BiometricsText}
          maxLength={100}
          autoComplete="off"
          value={name}
          error={nameError}
          onChange={(event) => change(() => setName(event.target.value))}
        />
        <FormField
          label={{ key: "modules.biometrics.trackingGroups.description" } satisfies BiometricsText}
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
          of="group"
          measurements={measurements}
          members={members}
          onChange={(next) => change(() => setMembers(next))}
        />
        <div>
          <Button type="submit" disabled={saving}>
            {saving && <LoaderCircle aria-hidden className="size-5 animate-spin" />}
            {saving
              ? text({ key: "core.actions.saving" })
              : say({ key: "modules.biometrics.trackingGroups.save" })}
          </Button>
        </div>
      </fieldset>
    </form>
  );
}
