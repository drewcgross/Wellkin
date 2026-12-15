import type { DescriptorOf } from "@wellkin/core";
import { Button, useText } from "@wellkin/core/web";
import { Plus } from "lucide-react";
import { useId } from "react";
import type { ContentMessages } from "../../messages.ts";
import type { EntryParameter } from "../wording.ts";

type ContentText = DescriptorOf<ContentMessages>;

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
  const text = useText();
  const say = (descriptor: ContentText) => text(descriptor);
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
        {parameters.map(({ name, description, sample }) => (
          <li key={name} className="flex items-start gap-3">
            <Button
              variant="secondary"
              className="shrink-0 font-mono"
              onClick={() => onInsert(tokenOf(name))}
            >
              <Plus aria-hidden className="size-4" />
              <span aria-hidden>{tokenOf(name)}</span>
              <span className="sr-only">
                {say({
                  key: "system.content.editor.insertParameter",
                  values: { parameter: tokenOf(name) },
                })}
              </span>
            </Button>
            <div className="flex flex-col text-sm">
              {description && <span>{description}</span>}
              {sample !== null && (
                <span className="text-text-muted">
                  {say({ key: "system.content.editor.sample", values: { sample: String(sample) } })}
                </span>
              )}
            </div>
          </li>
        ))}
      </ul>
    </section>
  );
}
