import type { ComponentProps, ReactNode } from "react";
import { cn } from "@/lib/utils";

export type BadgeTone = "neutral" | "info" | "success" | "warning" | "danger" | "purple";

export type BadgeProps = ComponentProps<"span"> & {
  /** Status colour. Status colour lives only inside pills. */
  tone?: BadgeTone;
  /** A small status dot before the label */
  dot?: boolean;
  /** A leading icon (12 px) instead of the dot */
  icon?: ReactNode;
};

const tones: Record<BadgeTone, string> = {
  neutral: "bg-subtle text-muted-foreground",
  info: "bg-info-soft text-info",
  success: "bg-success-soft text-success",
  warning: "bg-warning-soft text-warning",
  danger: "bg-danger-soft text-danger",
  purple: "bg-purple/12 text-purple",
};

export function Badge({ tone = "neutral", dot = false, icon, className, children, ...props }: BadgeProps) {
  return (
    <span
      data-tone={tone}
      className={"text-small " + cn(
        "inline-flex h-5 w-fit shrink-0 items-center gap-[5px] rounded-sm px-[7px] font-medium whitespace-nowrap transition-colors duration-200 ease-out [&_svg]:size-3 [&_svg]:shrink-0",
        tones[tone],
        className,
      )}
      {...props}
    >
      {icon ?? (dot && <span aria-hidden className="size-1.5 shrink-0 rounded-full bg-current" />)}
      {children}
    </span>
  );
}
