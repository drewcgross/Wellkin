import { Fragment } from "react";
import { cn } from "../cn.ts";

export interface IdentifierProps {
  /** A key or id, such as `modules.biometrics.title`. */
  children: string;
  className?: string | undefined;
}

/**
 * An identifier set as secondary text after the readable wording it stands for, as administration
 * screens show keys and owner ids: muted and monospaced. A long one wraps after a dot, so each
 * part stays whole; a part too long for the line still breaks rather than overflow.
 */
export function Identifier({ children, className }: IdentifierProps) {
  const parts = children.split(/(?<=\.)/);
  return (
    <span className={cn("text-text-muted font-mono text-sm wrap-break-word", className)}>
      {parts.map((part, index) => (
        <Fragment key={index}>
          {index > 0 && <wbr />}
          {part}
        </Fragment>
      ))}
    </span>
  );
}
