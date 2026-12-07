"use client";

import { useEffect, useRef, useState, type ComponentProps, type MouseEvent, type ReactNode, type Ref } from "react";
import { AnimatePresence, MotionConfig, motion, type Transition } from "motion/react";
import { Check, CircleAlert, Copy } from "lucide-react";
import { cn } from "@/lib/utils";
import { Button, type ButtonProps } from "@/components/joinery/button/button";
import { controlClassName, useInvalidShake, type InputSize } from "@/components/joinery/input/input";

// Motion: the same as Input (focus outline drawn in by CSS, one shake on the way to invalid, the
// alert icon pops in). The copy button swaps its icon for a check that pops on a spring, then
// swaps back after a beat. Reduced motion keeps fades only.
const POP: Transition = { type: "spring", stiffness: 520, damping: 30, mass: 0.6 };
const QUICK: Transition = { duration: 0.12, ease: "easeOut" };

export type InputGroupProps = Omit<ComponentProps<"input">, "size" | "prefix"> & {
  /** Inside the box, before the value: text ("https://", "$") or a lucide icon. Grey. */
  prefix?: ReactNode;
  /** Inside the box, after the value: text ("USD", ".northwind.io") or an icon. Grey. */
  suffix?: ReactNode;
  /** A small button attached at the right edge, e.g. InputGroupCopy */
  action?: ReactNode;
  /** Error look: red edge and an alert icon. Also set by aria-invalid (Field does it). */
  invalid?: boolean;
  /** Height: 28 or 32 px, the same as Input */
  size?: InputSize;
  /** Class of the inner <input>; `className` styles the outer box */
  inputClassName?: string;
};

const heights: Record<InputSize, string> = { sm: "h-7", md: "h-8" };
// pulls the attached button in, so it sits 2 px (sm) or 4 px (md) from the edge
const actionInset: Record<InputSize, string> = { sm: "-mr-2", md: "-mr-1.5" };

function Affix({ side, children }: { side: "start" | "end"; children: ReactNode }) {
  const isText = typeof children === "string" || typeof children === "number";
  return (
    <span
      className={"text-body " + cn("flex shrink-0 items-center whitespace-nowrap text-muted-foreground select-none [&_svg]:size-4", isText && (side === "start" ? "-mr-1" : "-ml-1"))}
    >
      {children}
    </span>
  );
}

function setRef<T>(ref: Ref<T> | undefined, value: T | null) {
  if (typeof ref === "function") ref(value);
  else if (ref) (ref as { current: T | null }).current = value;
}

/** An Input with text or icons on either side and an optional attached button. Same box, height and focus ring as Input. */
export function InputGroup({
  prefix,
  suffix,
  action,
  invalid,
  size = "md",
  className,
  inputClassName,
  disabled,
  ref,
  "aria-invalid": ariaInvalid,
  ...props
}: InputGroupProps) {
  const isInvalid = invalid ?? (ariaInvalid === true || ariaInvalid === "true");
  const scope = useInvalidShake<HTMLSpanElement>(isInvalid);
  const inputRef = useRef<HTMLInputElement | null>(null);

  // A click on the prefix or suffix focuses the value, like a click inside the box
  function focusInput(e: MouseEvent<HTMLSpanElement>) {
    const target = e.target as HTMLElement;
    if (disabled || target === inputRef.current || target.closest("button, a")) return;
    e.preventDefault();
    inputRef.current?.focus();
  }

  return (
    <MotionConfig reducedMotion="user">
      <span
        ref={scope}
        data-slot="input-group"
        data-invalid={isInvalid}
        data-disabled={!!disabled}
        onMouseDown={focusInput}
        className={"text-body " + cn(controlClassName, "flex w-full cursor-text items-center gap-1.5 px-2.5", heights[size], className)}
      >
        {prefix != null ? <Affix side="start">{prefix}</Affix> : null}
        <input
          ref={(el) => {
            inputRef.current = el;
            setRef(ref, el);
          }}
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
              exit={{ opacity: 0, scale: 0.5, filter: "blur(2px)", transition: QUICK }}
              transition={POP}
              className="flex shrink-0"
            >
              <CircleAlert aria-hidden className="size-4 text-danger" />
            </motion.span>
          ) : null}
        </AnimatePresence>
        {suffix != null ? <Affix side="end">{suffix}</Affix> : null}
        {action ? <span className={cn("flex shrink-0 items-center", actionInset[size])}>{action}</span> : null}
      </span>
    </MotionConfig>
  );
}

export type InputGroupCopyProps = Omit<ButtonProps, "onClick" | "icon" | "children"> & {
  /** The text written to the clipboard */
  value: string;
  /** Button label. Pass null for an icon-only button (it keeps label as its aria-label). */
  label?: string | null;
  /** Label shown for a moment after copying */
  copiedLabel?: string;
  /** How long the copied state lasts, in ms */
  resetAfter?: number;
  onCopy?: (value: string) => void;
};

/** A ghost Copy button for the action slot: copies `value`, then shows a check and "Copied". */
export function InputGroupCopy({
  value,
  label = "Copy",
  copiedLabel = "Copied",
  resetAfter = 1600,
  onCopy,
  size = "sm",
  variant = "ghost",
  className,
  ...props
}: InputGroupCopyProps) {
  const [copied, setCopied] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  useEffect(() => () => clearTimeout(timer.current), []);

  const icon = (
    <AnimatePresence initial={false} mode="popLayout">
      <motion.span
        key={copied ? "check" : "copy"}
        initial={{ opacity: 0, scale: 0.5, filter: "blur(2px)" }}
        animate={{ opacity: 1, scale: 1, filter: "blur(0px)" }}
        exit={{ opacity: 0, scale: 0.5, filter: "blur(2px)", transition: QUICK }}
        transition={POP}
        className="inline-flex"
      >
        {copied ? <Check /> : <Copy />}
      </motion.span>
    </AnimatePresence>
  );

  return (
    <MotionConfig reducedMotion="user">
      <Button
        variant={variant}
        size={size}
        icon={icon}
        iconOnly={label === null}
        aria-label={label === null ? (copied ? copiedLabel : "Copy") : undefined}
        className={cn(variant === "ghost" && "[&_svg]:text-muted-foreground", className)}
        onClick={() => {
          navigator.clipboard?.writeText(value).catch(() => {});
          onCopy?.(value);
          setCopied(true);
          clearTimeout(timer.current);
          timer.current = setTimeout(() => setCopied(false), resetAfter);
        }}
        {...props}
      >
        {label === null ? undefined : copied ? copiedLabel : label}
      </Button>
      <span aria-live="polite" className="sr-only">
        {copied ? copiedLabel : ""}
      </span>
    </MotionConfig>
  );
}
