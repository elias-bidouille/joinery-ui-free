"use client";

import { useEffect, useRef, useState, type ComponentProps, type KeyboardEvent, type ReactNode } from "react";
import { AnimatePresence, MotionConfig, motion, type Transition } from "motion/react";
import { ChevronDown, ChevronUp, CircleAlert, Minus, Plus } from "lucide-react";
import { cn } from "@/lib/utils";
import { controlClassName, useInvalidShake, type InputSize } from "@/components/joinery/input/input";

// Motion: the box is Input's (focus outline drawn in by CSS, one shake on the way to invalid).
// Step buttons press in like a Button and repeat while held: after 400 ms, then every 60 ms.
// When the value changes from a step, the digits slide up (more) or down (less) and sharpen.
// Reduced motion keeps fades only.
const POP: Transition = { type: "spring", stiffness: 520, damping: 30, mass: 0.6 };
const ROLL: Transition = { type: "spring", stiffness: 560, damping: 38, mass: 0.6 };
const QUICK: Transition = { duration: 0.12, ease: "easeOut" };

export type NumberInputLayout = "split" | "stacked";

export type NumberInputProps = Omit<ComponentProps<"input">, "size" | "value" | "defaultValue" | "onChange" | "min" | "max" | "step" | "type"> & {
  /** Controlled value. null is an empty field. */
  value?: number | null;
  defaultValue?: number | null;
  onValueChange?: (value: number | null) => void;
  min?: number;
  max?: number;
  /** Amount added by a button or an arrow key. Shift + arrow and Page Up / Down step ten times. */
  step?: number;
  /** Text after the value, grey: "seats", "%", "days" */
  unit?: ReactNode;
  /** "split": minus on the left, plus on the right. "stacked": two chevrons on the right. */
  layout?: NumberInputLayout;
  /** Height: 28 or 32 px, the same as Input */
  size?: InputSize;
  invalid?: boolean;
  /** Formats the value when the field is not being typed in */
  format?: (value: number) => string;
  /** Class of the inner <input>; `className` styles the outer box */
  inputClassName?: string;
};

const heights: Record<InputSize, string> = { sm: "h-7", md: "h-8" };

const decimals = (n: number) => (String(n).split(".")[1] ?? "").length;
const parse = (text: string) => {
  const t = text.replace(/[^0-9.,-]/g, "").replace(",", ".");
  if (t === "" || t === "-" || t === ".") return null;
  const n = Number(t);
  return Number.isFinite(n) ? n : null;
};

function StepButton({ dir, disabled, onStep, layout, label }: { dir: 1 | -1; disabled: boolean; onStep: () => void; layout: NumberInputLayout; label: string }) {
  const hold = useRef<{ t?: ReturnType<typeof setTimeout>; i?: ReturnType<typeof setInterval> }>({});
  const stepRef = useRef(onStep);
  useEffect(() => {
    stepRef.current = onStep;
  }, [onStep]);
  const stop = () => {
    clearTimeout(hold.current.t);
    clearInterval(hold.current.i);
  };
  useEffect(() => stop, []);
  useEffect(() => {
    if (disabled) stop();
  }, [disabled]);

  const stacked = layout === "stacked";
  return (
    <button
      type="button"
      tabIndex={-1}
      aria-label={label}
      disabled={disabled}
      onPointerDown={(e) => {
        if (e.button !== 0) return;
        e.preventDefault();
        stepRef.current();
        hold.current.t = setTimeout(() => {
          hold.current.i = setInterval(() => stepRef.current(), 60);
        }, 400);
      }}
      onPointerUp={stop}
      onPointerLeave={stop}
      onPointerCancel={stop}
      className={cn(
        "flex shrink-0 items-center justify-center text-muted-foreground transition-[color,background-color,scale] duration-150 ease-out outline-none select-none hover:bg-subtle hover:text-ink active:scale-[0.94] disabled:pointer-events-none disabled:opacity-40 motion-reduce:active:scale-100",
        stacked ? "min-h-0 w-5 flex-1 [&_svg]:size-3" : "size-6 rounded-sm [&_svg]:size-3.5",
      )}
    >
      {dir === 1 ? stacked ? <ChevronUp /> : <Plus /> : stacked ? <ChevronDown /> : <Minus />}
    </button>
  );
}

/** A number field with step buttons, min and max, and keyboard arrows. The buttons dim at the bounds. */
export function NumberInput({
  value: valueProp,
  defaultValue = null,
  onValueChange,
  min = -Infinity,
  max = Infinity,
  step = 1,
  unit,
  layout = "split",
  size = "md",
  invalid,
  format,
  disabled,
  readOnly,
  className,
  inputClassName,
  onKeyDown,
  onBlur,
  onFocus,
  "aria-invalid": ariaInvalid,
  ...props
}: NumberInputProps) {
  const [inner, setInner] = useState<number | null>(valueProp !== undefined ? valueProp : defaultValue);
  const value = valueProp !== undefined ? valueProp : inner;
  const [draft, setDraft] = useState<string | null>(null);
  const [dir, setDir] = useState<1 | -1>(1);
  const isInvalid = invalid ?? (ariaInvalid === true || ariaInvalid === "true");
  const scope = useInvalidShake<HTMLSpanElement>(isInvalid);
  const inputRef = useRef<HTMLInputElement>(null);

  const places = Math.max(decimals(step), value != null ? decimals(value) : 0);
  const clamp = (n: number) => Math.min(max, Math.max(min, n));
  const round = (n: number) => Number(n.toFixed(Math.max(decimals(step), decimals(n) > 6 ? 6 : decimals(n))));
  const show = (n: number | null) => (n == null ? "" : format ? format(n) : n.toFixed(places));

  function commit(next: number | null) {
    const v = next == null ? null : round(clamp(next));
    if (v !== value) {
      if (v != null && value != null) setDir(v > value ? 1 : -1);
      if (valueProp === undefined) setInner(v);
      onValueChange?.(v);
    }
  }

  function stepBy(times: number) {
    if (disabled || readOnly) return;
    const base = draft != null ? (parse(draft) ?? value) : value;
    setDraft(null);
    const start = base ?? (min > -Infinity ? min : 0);
    commit(base == null ? start : start + step * times);
  }

  function handleKey(e: KeyboardEvent<HTMLInputElement>) {
    onKeyDown?.(e);
    if (e.defaultPrevented) return;
    const big = e.shiftKey ? 10 : 1;
    const map: Record<string, () => void> = {
      ArrowUp: () => stepBy(big),
      ArrowDown: () => stepBy(-big),
      PageUp: () => stepBy(10),
      PageDown: () => stepBy(-10),
      Home: () => min > -Infinity && commit(min),
      End: () => max < Infinity && commit(max),
      Enter: () => {
        if (draft != null) commit(parse(draft));
        setDraft(null);
      },
    };
    if (map[e.key]) {
      e.preventDefault();
      map[e.key]();
    }
  }

  const atMin = value != null && value <= min;
  const atMax = value != null && value >= max;
  const typing = draft != null;
  const text = typing ? draft : show(value);

  const down = <StepButton dir={-1} layout={layout} label="Decrease" disabled={!!disabled || !!readOnly || atMin} onStep={() => stepBy(-1)} />;
  const up = <StepButton dir={1} layout={layout} label="Increase" disabled={!!disabled || !!readOnly || atMax} onStep={() => stepBy(1)} />;

  return (
    <MotionConfig reducedMotion="user">
      <span
        ref={scope}
        data-slot="number-input"
        data-invalid={isInvalid}
        data-disabled={!!disabled}
        onMouseDown={(e) => {
          if (e.target === inputRef.current || disabled) return;
          e.preventDefault();
          inputRef.current?.focus();
        }}
        className={
          "text-body " +
          cn(controlClassName, "flex w-full cursor-text items-center overflow-hidden", heights[size], layout === "split" ? (size === "sm" ? "px-0.5" : "px-1") : "pl-2.5", className)
        }
      >
        {layout === "split" ? down : null}
        <span className={cn("relative flex h-full min-w-0 flex-1 items-center gap-1", layout === "split" ? "justify-center px-1.5" : "pr-1.5")}>
          <span className={cn("relative grid h-full min-w-0 items-center", layout === "split" ? "max-w-full" : "flex-1")}>
            <input
              ref={inputRef}
              type="text"
              inputMode={places > 0 ? "decimal" : "numeric"}
              role="spinbutton"
              aria-valuenow={value ?? undefined}
              aria-valuemin={min > -Infinity ? min : undefined}
              aria-valuemax={max < Infinity ? max : undefined}
              aria-invalid={isInvalid || undefined}
              autoComplete="off"
              disabled={disabled}
              readOnly={readOnly}
              value={text}
              size={1}
              onChange={(e) => setDraft(e.target.value)}
              onKeyDown={handleKey}
              onFocus={onFocus}
              onBlur={(e) => {
                if (draft != null) commit(parse(draft));
                setDraft(null);
                onBlur?.(e);
              }}
              className={
                "text-body " +
                cn(
                  "col-start-1 row-start-1 h-full min-w-0 bg-transparent text-inherit tabular-nums outline-none placeholder:text-placeholder disabled:cursor-not-allowed",
                  layout === "split" ? "w-full px-px text-center" : "w-full",
                  // while not typing, the rolling copy below shows the digits
                  !typing && value != null && "text-transparent caret-ink selection:text-ink",
                  inputClassName,
                )
              }
              {...props}
            />
            {layout === "split" ? (
              // sizes the value column to the digits, so the unit sits right after them
              <span aria-hidden className="invisible col-start-1 row-start-1 px-px whitespace-pre tabular-nums">
                {text || props.placeholder || " "}
              </span>
            ) : null}
            {!typing && value != null ? (
              <span aria-hidden className={cn("pointer-events-none col-start-1 row-start-1 flex h-full overflow-hidden tabular-nums", layout === "split" ? "justify-center" : "")}>
                <AnimatePresence initial={false} mode="popLayout" custom={dir}>
                  <motion.span
                    key={text}
                    custom={dir}
                    variants={{
                      enter: (d: number) => ({ y: d * 10, opacity: 0, filter: "blur(2px)" }),
                      still: { y: 0, opacity: 1, filter: "blur(0px)" },
                      leave: (d: number) => ({ y: d * -10, opacity: 0, filter: "blur(2px)", transition: QUICK }),
                    }}
                    initial="enter"
                    animate="still"
                    exit="leave"
                    transition={ROLL}
                    className="flex items-center whitespace-pre"
                  >
                    {text}
                  </motion.span>
                </AnimatePresence>
              </span>
            ) : null}
          </span>
          {unit != null ? <span className="shrink-0 whitespace-nowrap text-muted-foreground select-none">{unit}</span> : null}
          <AnimatePresence initial={false}>
            {isInvalid ? (
              <motion.span
                key="alert"
                initial={{ opacity: 0, scale: 0.5, filter: "blur(2px)" }}
                animate={{ opacity: 1, scale: 1, filter: "blur(0px)" }}
                exit={{ opacity: 0, scale: 0.5, filter: "blur(2px)", transition: QUICK }}
                transition={POP}
                className={cn("flex shrink-0", layout === "split" && "absolute right-1")}
              >
                <CircleAlert aria-hidden className="size-4 text-danger" />
              </motion.span>
            ) : null}
          </AnimatePresence>
        </span>
        {layout === "split" ? (
          up
        ) : (
          <span className="flex h-full shrink-0 flex-col border-l border-border">
            {up}
            <span aria-hidden className="h-px bg-border" />
            {down}
          </span>
        )}
      </span>
    </MotionConfig>
  );
}
