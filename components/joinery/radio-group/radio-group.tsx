"use client";

import { useId, type ComponentProps, type ReactNode } from "react";
import { RadioGroup as RadioGroupPrimitive } from "radix-ui";
import { MotionConfig, motion, type HTMLMotionProps, type Transition } from "motion/react";
import { cn } from "@/lib/utils";

const EASE = "ease-[cubic-bezier(0.22,1,0.36,1)]";

// Motion: pressing squashes the circle to 85 % and it springs back on release. The dot pops out
// of the centre on a bouncy spring (a touch past full size, then settles), and the dot you leave
// shrinks away quicker. The fill crossfades in CSS. Reduced motion keeps fades only.
const PRESS: Transition = { type: "spring", stiffness: 600, damping: 22, mass: 0.5 };
const DOT: Transition = { type: "spring", stiffness: 620, damping: 22, mass: 0.6 };
const OUT: Transition = { duration: 0.12, ease: "easeOut" };

/** Radix hands the indicator its data-state through asChild, so the dot knows when to pop. */
function Dot({ "data-state": state, ...props }: HTMLMotionProps<"span"> & { "data-state"?: string }) {
  const on = state === "checked";
  return (
    <motion.span
      data-state={state}
      initial={false}
      animate={{ scale: on ? 1 : 0, opacity: on ? 1 : 0 }}
      transition={on ? { ...DOT, opacity: { duration: 0.08 } } : OUT}
      {...props}
    />
  );
}

export type RadioGroupProps = ComponentProps<typeof RadioGroupPrimitive.Root>;

/** A vertical list of RadioItem. Controlled with value / onValueChange, or uncontrolled with defaultValue. */
export function RadioGroup({ className, ...props }: RadioGroupProps) {
  return <RadioGroupPrimitive.Root data-slot="radio-group" className={cn("flex flex-col gap-4", className)} {...props} />;
}

export type RadioItemProps = Omit<ComponentProps<typeof RadioGroupPrimitive.Item>, "children"> & {
  /** Label on the right. Without it, pass aria-label. */
  label?: ReactNode;
  /** Muted line under the label */
  description?: ReactNode;
};

export function RadioItem({ label, description, id, className, disabled, ...props }: RadioItemProps) {
  const autoId = useId();
  const itemId = id ?? `radio-${autoId}`;
  const descId = description ? `${itemId}-description` : undefined;
  const circle = (
    <RadioGroupPrimitive.Item id={itemId} disabled={disabled} aria-describedby={descId} data-slot="radio-item" asChild {...props}>
      <motion.button
        type="button"
        whileTap={{ scale: 0.85 }}
        transition={PRESS}
        className={cn(
          "grid size-4 shrink-0 place-items-center rounded-full border border-border-strong bg-surface shadow-xs outline-none",
          "transition-[background-color,border-color,box-shadow] duration-150 motion-reduce:transition-none",
          EASE,
          "focus-visible:ring-2 focus-visible:ring-focus data-[state=checked]:border-primary data-[state=checked]:bg-primary",
          "disabled:cursor-not-allowed",
          label ? "mt-0.5" : cn("disabled:opacity-50", className),
        )}
      >
        <RadioGroupPrimitive.Indicator forceMount asChild>
          <Dot className="size-1.5 rounded-full bg-on-primary" />
        </RadioGroupPrimitive.Indicator>
      </motion.button>
    </RadioGroupPrimitive.Item>
  );
  if (!label) return <MotionConfig reducedMotion="user">{circle}</MotionConfig>;
  return (
    <MotionConfig reducedMotion="user">
      <div className={cn("flex items-start gap-3 has-disabled:opacity-50 has-disabled:[&_label]:cursor-not-allowed", className)}>
        {circle}
        <div className="flex flex-col">
          <label htmlFor={itemId} className="cursor-pointer text-body font-medium text-ink">
            {label}
          </label>
          {description ? (
            <p id={descId} className="text-body text-muted-foreground">
              {description}
            </p>
          ) : null}
        </div>
      </div>
    </MotionConfig>
  );
}
