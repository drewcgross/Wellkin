import { Button } from "@wellkin/core/web";
import { Plus } from "lucide-react";
import { useId } from "react";
import type { EntryParameter } from "../wording.ts";
import { useContentText } from "./content-text.ts";

/** A parameter as an administrator writes it in wording: `{count}`. */
export const tokenOf = (name: string) => `{${name}}`;

/**
 * The parameters an entry is given, each by its token, description and sample value, with a
 * control that inserts the token into the wording.
 */
export function ParameterTokens({
  parameters,
  onInsert,
}: {
  parameters: readonly EntryParameter[];
  onInsert: (token: string) => void;
}) {
  const say = useContentText();
  const id = useId();
  return (
    <section aria-labelledby={id} className="flex flex-col gap-2">
      <h3 id={id} className="font-semibold">
        {say({ key: "system.content.editor.parameters" })}
      </h3>
      <p className="text-text-muted text-sm">
        {say({ key: "system.content.editor.parametersHint" })}
      </p>
      <ul aria-labelledby={id} className="flex flex-col gap-2">
        {parameters.map((parameter) => (
          <ParameterToken key={parameter.name} parameter={parameter} onInsert={onInsert} />
        ))}
      </ul>
    </section>
  );
}

/**
 * One parameter: its token, description and sample, and an Insert button the token describes,
 * so the button's label stays fixed.
 */
function ParameterToken({
  parameter: { name, description, sample },
  onInsert,
}: {
  parameter: EntryParameter;
  onInsert: (token: string) => void;
}) {
  const say = useContentText();
  const tokenId = useId();
  return (
    <li className="flex items-start gap-3">
      <Button
        variant="secondary"
        className="shrink-0"
        aria-describedby={tokenId}
        onClick={() => onInsert(tokenOf(name))}
      >
        <Plus aria-hidden className="size-4" />
        {say({ key: "system.content.editor.insertParameter" })}
      </Button>
      <div className="flex flex-col text-sm">
        <code id={tokenId} className="font-mono font-semibold">
          {tokenOf(name)}
        </code>
        {description && <span>{description}</span>}
        {sample !== null && (
          <span className="text-text-muted">
            {say({ key: "system.content.editor.sample", values: { sample: String(sample) } })}
          </span>
        )}
      </div>
    </li>
  );
}
