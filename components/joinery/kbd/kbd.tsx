import type { ComponentProps } from "react";
import { cn } from "@/lib/utils";

export type KbdProps = ComponentProps<"kbd"> & {
  /** 16 or 20 px high */
  size?: "sm" | "md";
};

/** A keyboard key or shortcut, e.g. ⌘K. Inter, never a mono font. */
export function Kbd({ size = "sm", className, ...props }: KbdProps) {
  return (
    <kbd
      className={"text-small " + cn(
        "inline-flex w-fit shrink-0 items-center justify-center rounded-sm border border-border bg-subtle font-sans font-medium whitespace-nowrap text-muted-foreground",
        size === "sm" ? "h-4 min-w-4 px-1" : "h-5 min-w-5 px-1.5",
        className,
      )}
      {...props}
    />
  );
}
