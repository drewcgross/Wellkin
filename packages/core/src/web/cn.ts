import { type ClassValue, clsx } from "clsx";
import { twMerge } from "tailwind-merge";

/** Joins class names, letting a later Tailwind utility override a conflicting earlier one. */
export function cn(...classes: ClassValue[]): string {
  return twMerge(clsx(classes));
}
