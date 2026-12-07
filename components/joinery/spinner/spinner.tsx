import type { ComponentProps } from "react";
import { cn } from "@/lib/utils";

export type SpinnerSize = "sm" | "md" | "lg";

export type SpinnerProps = Omit<ComponentProps<"svg">, "children"> & {
  /** 14, 16 or 20 px */
  size?: SpinnerSize;
  /** Accessible label read by screen readers */
  label?: string;
};

const sizes: Record<SpinnerSize, string> = {
  sm: "size-3.5",
  md: "size-4",
  lg: "size-5",
};

/** A ring with a turning quarter arc. Takes the current text colour. */
export function Spinner({ size = "md", label = "Loading", className, ...props }: SpinnerProps) {
  return (
    <svg
      viewBox="0 0 16 16"
      fill="none"
      role="status"
      aria-label={label}
      className={cn("shrink-0 animate-spin motion-reduce:animate-none", sizes[size], className)}
      {...props}
    >
      <circle cx="8" cy="8" r="6.25" stroke="currentColor" strokeWidth="1.75" opacity="0.18" />
      <path d="M8 1.75A6.25 6.25 0 0 1 14.25 8" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" />
    </svg>
  );
}
