"use client";

import { Children, cloneElement, isValidElement, useId, type ReactElement, type ReactNode } from "react";
import { AnimatePresence, MotionConfig, motion, type Transition } from "motion/react";
import { cn } from "@/lib/utils";

// Motion: when the message under the control changes (hint to error, one error to another, or
// back), the old line lifts away blurred while the new one drops in and sharpens. The control
// itself shakes once on the way to invalid (Input and Textarea do it). Reduced motion keeps fades.
const SETTLE: Transition = { type: "spring", stiffness: 520, damping: 38 };

export type FieldProps = {
  /** Label above the control */
  label: ReactNode;
  /** Helper text under the control */
  hint?: ReactNode;
  /** Error message. Replaces the hint, turns red and marks the control invalid. */
  error?: ReactNode;
  /** Shows "Optional" on the right of the label */
  optional?: boolean;
  /** Dims the label and disables the control */
  disabled?: boolean;
  /** Id of the control. Generated when the control has none. */
  id?: string;
  /** One control: Input, Textarea, Select... It receives id, aria-describedby and aria-invalid. */
  children: ReactNode;
  className?: string;
};

type ControlProps = {
  id?: string;
  disabled?: boolean;
  "aria-invalid"?: boolean;
  "aria-describedby"?: string;
};

export function Field({ label, hint, error, optional, disabled, id, children, className }: FieldProps) {
  const autoId = useId();
  const only = Children.count(children) === 1 && isValidElement(children) ? (children as ReactElement<ControlProps>) : null;
  const controlId = id ?? only?.props.id ?? `field-${autoId}`;
  const message = error ?? hint;
  const messageId = message ? `${controlId}-message` : undefined;

  const control = only
    ? cloneElement(only, {
        id: controlId,
        disabled: disabled || only.props.disabled,
        "aria-invalid": error ? true : only.props["aria-invalid"],
        "aria-describedby": [only.props["aria-describedby"], messageId].filter(Boolean).join(" ") || undefined,
      })
    : children;

  return (
    <MotionConfig reducedMotion="user">
      <div data-slot="field" data-disabled={!!disabled} className={cn("flex w-full flex-col gap-1.5", className)}>
        <div className="flex items-start justify-between gap-2">
          <label htmlFor={controlId} className={"text-body font-medium " + (disabled ? "text-muted-foreground" : "text-ink")}>
            {label}
          </label>
          {optional ? <span className="text-small text-muted-foreground">Optional</span> : null}
        </div>
        {control}
        <div id={messageId} className="relative empty:hidden">
          <AnimatePresence initial={false} mode="popLayout">
            {message ? (
              <motion.p
                key={error ? `error:${typeof error === "string" ? error : ""}` : "hint"}
                initial={{ opacity: 0, y: -4, filter: "blur(2px)" }}
                animate={{ opacity: 1, y: 0, filter: "blur(0px)" }}
                exit={{ opacity: 0, y: 4, filter: "blur(2px)", transition: { duration: 0.12, ease: "easeOut" } }}
                transition={SETTLE}
                className={"text-small " + (error ? "text-danger" : "text-muted-foreground")}
              >
                {message}
              </motion.p>
            ) : null}
          </AnimatePresence>
        </div>
      </div>
    </MotionConfig>
  );
}
