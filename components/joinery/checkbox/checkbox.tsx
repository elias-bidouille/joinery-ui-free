"use client";

import { useId, type ComponentProps, type ReactNode } from "react";
import { Checkbox as CheckboxPrimitive } from "radix-ui";
import { MotionConfig, motion, type HTMLMotionProps, type Transition } from "motion/react";
import { cn } from "@/lib/utils";

const EASE = "ease-[cubic-bezier(0.22,1,0.36,1)]";

// Motion: pressing squashes the box to 85 % on a spring and it springs back with a hint of
// overshoot on release. The tick draws itself from its short leg (the dash from the left), and
// unticking rubs it out quicker. The fill crossfades in CSS. Reduced motion keeps the draw and
// fades only.
const PRESS: Transition = { type: "spring", stiffness: 600, damping: 22, mass: 0.5 };
const DRAW: Transition = { type: "spring", stiffness: 420, damping: 30, mass: 0.6 };
const ERASE: Transition = { duration: 0.1, ease: "easeOut" };

/** Radix hands the indicator its data-state through asChild: checked, indeterminate or unchecked. */
function Mark({ "data-state": state, ...props }: HTMLMotionProps<"span"> & { "data-state"?: string }) {
  const tick = state === "checked";
  const dash = state === "indeterminate";
  return (
    <motion.span data-state={state} {...props}>
      <svg viewBox="0 0 12 12" fill="none" aria-hidden className="size-3" stroke="currentColor" strokeWidth={1.5} strokeLinecap="round" strokeLinejoin="round">
        <motion.path
          d="M2 6.2l2.6 2.6L10 3.2"
          initial={false}
          animate={{ pathLength: tick ? 1 : 0, opacity: tick ? 1 : 0 }}
          transition={tick ? { ...DRAW, opacity: { duration: 0.05 } } : ERASE}
        />
        <motion.path
          d="M2.75 6h6.5"
          initial={false}
          animate={{ pathLength: dash ? 1 : 0, opacity: dash ? 1 : 0 }}
          transition={dash ? { ...DRAW, opacity: { duration: 0.05 } } : ERASE}
        />
      </svg>
    </motion.span>
  );
}

export type CheckboxProps = ComponentProps<typeof CheckboxPrimitive.Root> & {
  /** Label on the right. Without it, pass aria-label. */
  label?: ReactNode;
  /** Muted line under the label */
  description?: ReactNode;
};

/** The 16 px box alone, used by Checkbox and by table rows. */
function Box({ className, ...props }: ComponentProps<typeof CheckboxPrimitive.Root>) {
  return (
    <MotionConfig reducedMotion="user">
      <CheckboxPrimitive.Root data-slot="checkbox" asChild {...props}>
        <motion.button
          type="button"
          whileTap={{ scale: 0.85 }}
          transition={PRESS}
          className={cn(
            "peer grid size-4 shrink-0 place-items-center rounded-sm border border-border-strong bg-surface text-on-primary shadow-xs outline-none",
            "transition-[background-color,border-color,box-shadow] duration-150 motion-reduce:transition-none",
            EASE,
            "focus-visible:ring-2 focus-visible:ring-focus",
            "data-[state=checked]:border-primary data-[state=checked]:bg-primary data-[state=indeterminate]:border-primary data-[state=indeterminate]:bg-primary",
            "disabled:cursor-not-allowed disabled:opacity-50",
            className,
          )}
        >
          <CheckboxPrimitive.Indicator forceMount asChild>
            <Mark className="grid place-items-center" />
          </CheckboxPrimitive.Indicator>
        </motion.button>
      </CheckboxPrimitive.Root>
    </MotionConfig>
  );
}

export function Checkbox({ label, description, id, className, disabled, ...props }: CheckboxProps) {
  const autoId = useId();
  if (!label) return <Box id={id} disabled={disabled} className={className} {...props} />;
  const boxId = id ?? `checkbox-${autoId}`;
  const descId = description ? `${boxId}-description` : undefined;
  return (
    <div className={cn("flex items-start gap-3", disabled && "opacity-50", className)}>
      <Box id={boxId} disabled={disabled} aria-describedby={descId} className="mt-0.5 disabled:opacity-100" {...props} />
      <div className="flex flex-col">
        <label htmlFor={boxId} className={"text-body font-medium text-ink " + (disabled ? "cursor-not-allowed" : "cursor-pointer")}>
          {label}
        </label>
        {description ? (
          <p id={descId} className="text-body text-muted-foreground">
            {description}
          </p>
        ) : null}
      </div>
    </div>
  );
}
