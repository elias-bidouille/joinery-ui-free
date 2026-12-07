"use client";

import type { ComponentProps } from "react";
import { cn } from "@/lib/utils";
import { controlClassName, useInvalidShake } from "@/components/joinery/input/input";

// Motion: the focus outline lands from 3 px outside the box (shared with Input), and the box
// shakes once when it turns invalid. Reduced motion skips the shake.

export type TextareaProps = ComponentProps<"textarea"> & {
  /** Error look: red edge. Also set by aria-invalid (Field does it). */
  invalid?: boolean;
};

export function Textarea({ invalid, className, disabled, rows = 4, "aria-invalid": ariaInvalid, ...props }: TextareaProps) {
  const isInvalid = invalid ?? (ariaInvalid === true || ariaInvalid === "true");
  const scope = useInvalidShake<HTMLTextAreaElement>(isInvalid);
  return (
    <textarea
      ref={scope}
      data-slot="textarea"
      data-invalid={isInvalid}
      data-disabled={!!disabled}
      disabled={disabled}
      rows={rows}
      aria-invalid={isInvalid || undefined}
      className={
        "text-body " +
        cn(
          controlClassName,
          "block min-h-24 w-full resize-none px-2.5 py-2 placeholder:text-placeholder focus:outline-2 focus:outline-offset-0 focus:outline-focus",
          className,
        )
      }
      {...props}
    />
  );
}
