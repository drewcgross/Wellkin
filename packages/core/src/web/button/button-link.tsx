import type { VariantProps } from "class-variance-authority";
import { Link, type LinkProps } from "react-router";
import { cn } from "../cn.ts";
import { buttonVariants } from "./button.tsx";

export type ButtonLinkProps = LinkProps & VariantProps<typeof buttonVariants>;

/**
 * Navigation that looks like the shared Button: a link, so it opens in a new tab and reads as a
 * link to assistive technology. Use Button for actions, ButtonLink for going somewhere.
 */
export function ButtonLink({ variant, className, ...props }: ButtonLinkProps) {
  return <Link className={cn(buttonVariants({ variant }), "no-underline", className)} {...props} />;
}
