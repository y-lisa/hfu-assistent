"use client";

import { Toaster as Sonner } from "sonner";

import { useTheme } from "@/components/theme-provider";
import { cn } from "@/lib/utils";

import type { ToasterProps } from "sonner";

/** Matches app body copy (`text-sm` / design system). Icons use semantic success/error tokens. */
const defaultToastClassNames = {
  toast:
    "border border-border bg-background text-foreground shadow-md rounded-lg text-sm leading-relaxed",
  title: "text-sm font-medium leading-relaxed text-foreground",
  description: "text-sm leading-relaxed text-[--color-text-secondary]",
  icon: "!flex !h-8 !w-8 !min-h-8 !min-w-8 !shrink-0 !items-center !justify-center !bg-transparent [&_svg]:!m-0 [&_svg]:h-4 [&_svg]:w-4 [&_svg]:shrink-0",
  success: "border-border bg-background text-foreground",
  error: "border-border bg-background text-foreground",
  warning: "border-border bg-background text-foreground",
  info: "border-border bg-background text-foreground",
  actionButton: "bg-primary text-primary-foreground text-sm",
  cancelButton: "bg-muted text-muted-foreground text-sm",
} as const;

export function Toaster({ className, toastOptions, ...props }: ToasterProps) {
  const { theme } = useTheme();

  return (
    <Sonner
      {...props}
      theme={theme}
      richColors={false}
      className={cn("toaster group font-sans text-sm", className)}
      toastOptions={{
        ...toastOptions,
        classNames: {
          ...defaultToastClassNames,
          ...toastOptions?.classNames,
        },
      }}
    />
  );
}
