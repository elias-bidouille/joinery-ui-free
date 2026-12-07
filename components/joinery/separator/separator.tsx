import type { ComponentProps, ReactNode } from "react";
import { cn } from "@/lib/utils";

export type SeparatorProps = ComponentProps<"div"> & {
  orientation?: "horizontal" | "vertical";
  /** Centered text on a horizontal line, e.g. "or" */
  label?: ReactNode;
  /** Purely visual (default). Set false to expose it to screen readers. */
  decorative?: boolean;
};

export function Separator({ orientation = "horizontal", label, decorative = true, className, ...props }: SeparatorProps) {
  const a11y = decorative ? { role: "none" as const } : { role: "separator" as const, "aria-orientation": orientation };

  if (label && orientation === "horizontal") {
    return (
      <div {...a11y} className={cn("flex w-full items-center gap-3", className)} {...props}>
        <span className="h-px flex-1 bg-border" />
        <span className="text-body text-muted-foreground">{label}</span>
        <span className="h-px flex-1 bg-border" />
      </div>
    );
  }

  return (
    <div
      {...a11y}
      className={cn("shrink-0 bg-border", orientation === "horizontal" ? "h-px w-full" : "w-px self-stretch", className)}
      {...props}
    />
  );
}
