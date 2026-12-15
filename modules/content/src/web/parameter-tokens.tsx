import { Button } from "@wellkin/core/web";
import { ExternalLink, Plus } from "lucide-react";
import { useId } from "react";
import type { EntryParameter } from "../wording.ts";
import { useContentText } from "./content-text.ts";

/** The ICU user guide's page on message syntax, for plurals and selects. */
const ICU_GUIDE = "https://unicode-org.github.io/icu/userguide/format_parse/messages/";

/** A parameter as an administrator writes it in wording: `{count}`. */
export const tokenOf = (name: string) => `{${name}}`;

/**
 * The parameters an entry is given, each by its token, description and sample value, with a
 * control that inserts the token into the wording, and a guide to writing plurals and selects.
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
      <a
        href={ICU_GUIDE}
        target="_blank"
        rel="noreferrer"
        className="text-primary inline-flex min-h-11 items-center gap-1 self-start text-sm font-semibold hover:underline"
      >
        {say({ key: "system.content.editor.icuGuide" })}
        <ExternalLink aria-hidden className="size-4" />
        <span className="sr-only"> {say({ key: "system.content.editor.newTab" })}</span>
      </a>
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
