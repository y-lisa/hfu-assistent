import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

/** Teal outline pill — sidebar expand, welcome chips, knowledge rows, etc. */
export const tealOutlinePillClass = cn(
  "border-1 border-[var(--color-border-brand)] bg-[var(--color-bg-surface)] text-[var(--color-interactive-default)] shadow-sm",
  "transition-[background-color,color,box-shadow,border-color] duration-200 ease-linear",
  "hover:bg-[var(--color-interactive-subtle)] hover:text-[var(--color-interactive-hover)] hover:border-[var(--color-interactive-hover)]",
  "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-border-focus)] focus-visible:ring-offset-2 focus-visible:ring-offset-[var(--color-bg-page)]",
  "dark:bg-[var(--color-bg-surface)] dark:text-[var(--color-interactive-default)] dark:border-[var(--color-border-brand)]",
  "dark:hover:bg-[var(--color-interactive-muted)] dark:hover:text-[var(--color-interactive-hover)] dark:hover:border-[var(--color-interactive-hover)]"
);
