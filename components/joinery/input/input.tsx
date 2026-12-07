"use client";

import { useEffect, useRef, type ComponentProps, type ReactNode } from "react";
import { AnimatePresence, MotionConfig, motion, useAnimate, useReducedMotion, type Transition } from "motion/react";
import { CircleAlert } from "lucide-react";
import { cn } from "@/lib/utils";

// Motion: focus draws the outline in from 3 px outside the box (it thickens as it lands), in CSS
// so every control that shares this look gets it. When the value turns invalid the box shakes
// once and the alert icon pops in; it shrinks away when the error clears. Reduced motion keeps
// the outline fade and skips the shake.
const POP: Transition = { type: "spring", stiffness: 520, damping: 30, mass: 0.6 };

/** One short horizontal shake, shared by Input and Textarea */
export const SHAKE = { x: [0, -5, 4, -3, 2, -1, 0] };
export const SHAKE_TIMING = { duration: 0.36, ease: "easeOut" } as const;

/** Shakes the element once each time `invalid` turns true after the first render. */
export function useInvalidShake<T extends Element>(invalid: boolean) {
  const [scope, animate] = useAnimate<T>();
  const reduce = useReducedMotion();
  const was = useRef(invalid);
  useEffect(() => {
    const before = was.current;
    was.current = invalid;
    if (invalid && !before && !reduce && scope.current) animate(scope.current, SHAKE, SHAKE_TIMING);
  }, [invalid, reduce, animate, scope]);
  return scope;
}

export type InputSize = "sm" | "md";

export type InputProps = Omit<ComponentProps<"input">, "size"> & {
  /** Leading icon (lucide), shown grey at 16 px */
  icon?: ReactNode;
  /** Error look: red edge and a trailing alert icon. Also set by aria-invalid (Field does it). */
  invalid?: boolean;
  /** Height: 28 or 32 px */
  size?: InputSize;
  /** Class of the inner <input>; `className` styles the outer box */
  inputClassName?: string;
};

/**
 * Note: `cn` (tailwind-merge) treats `text-body` and `text-ink` as one group and keeps only the last,
 * so text sizes are concatenated outside `cn` in Joinery components.
 *
 * Shared look of single-edge form controls (Input, Textarea, Select trigger):
 * white surface, hairline card shadow, 7 px radius, focus and error outlines.
 */
export const controlClassName =
  "rounded-md bg-surface text-ink shadow-card outline-0 outline-transparent outline-offset-3 " +
  "transition-[outline-color,outline-width,outline-offset,background-color] duration-250 ease-[cubic-bezier(0.22,1,0.36,1)] motion-reduce:transition-[outline-color] " +
  "focus-within:outline-2 focus-within:outline-offset-0 focus-within:outline-focus focus-visible:outline-2 focus-visible:outline-offset-0 focus-visible:outline-focus " +
  "data-[invalid=true]:outline-offset-0 " +
  "data-[invalid=true]:outline-1 data-[invalid=true]:outline-danger data-[invalid=true]:focus-within:outline-2 " +
  "data-[disabled=true]:cursor-not-allowed data-[disabled=true]:bg-subtle data-[disabled=true]:text-muted-foreground data-[disabled=true]:shadow-none";

const heights: Record<InputSize, string> = { sm: "h-7", md: "h-8" };

export function Input({
  icon,
  invalid,
  size = "md",
  className,
  inputClassName,
  disabled,
  "aria-invalid": ariaInvalid,
  ...props
}: InputProps) {
  const isInvalid = invalid ?? (ariaInvalid === true || ariaInvalid === "true");
  const scope = useInvalidShake<HTMLSpanElement>(isInvalid);
  return (
    <MotionConfig reducedMotion="user">
      <span
        ref={scope}
        data-slot="input"
        data-invalid={isInvalid}
        data-disabled={!!disabled}
        className={"text-body " + cn(controlClassName, "flex w-full items-center gap-1.5 px-2.5", heights[size], className)}
      >
        {icon ? <span className="flex shrink-0 text-muted-foreground [&_svg]:size-4">{icon}</span> : null}
        <input
          disabled={disabled}
          aria-invalid={isInvalid || undefined}
          className={
            "text-body " +
            cn("h-full min-w-0 flex-1 bg-transparent text-inherit outline-none placeholder:text-placeholder disabled:cursor-not-allowed", inputClassName)
          }
          {...props}
        />
        <AnimatePresence initial={false}>
          {isInvalid ? (
            <motion.span
              key="alert"
              initial={{ opacity: 0, scale: 0.5, filter: "blur(2px)" }}
              animate={{ opacity: 1, scale: 1, filter: "blur(0px)" }}
              exit={{ opacity: 0, scale: 0.5, filter: "blur(2px)", transition: { duration: 0.12, ease: "easeOut" } }}
              transition={POP}
              className="flex shrink-0"
            >
              <CircleAlert aria-hidden className="size-4 text-danger" />
            </motion.span>
          ) : null}
        </AnimatePresence>
      </span>
    </MotionConfig>
  );
}
