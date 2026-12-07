"use client";

import { Fragment, useEffect, useId, useRef, useState, type ClipboardEvent, type KeyboardEvent, type ReactNode } from "react";
import { AnimatePresence, LayoutGroup, MotionConfig, motion, useAnimate, useReducedMotion, type Transition } from "motion/react";
import { CircleAlert } from "lucide-react";
import { cn } from "@/lib/utils";

// Motion: the focus ring is one shared element that glides from box to box as you type, go back
// or click. Each digit drops into its box and sharpens; a deleted one sinks away. A wrong code
// shakes the row once. A right one runs a wave through the boxes (each lifts in turn, edged in
// green), then the row gives way to the Verified chip, whose check draws itself. Reduced motion
// keeps fades only: no glide, no shake, no wave.
const GLIDE: Transition = { type: "spring", stiffness: 700, damping: 46, mass: 0.5 };
const DROP: Transition = { type: "spring", stiffness: 560, damping: 30, mass: 0.6 };
const POP: Transition = { type: "spring", stiffness: 480, damping: 32, mass: 0.7 };
const SHAKE = { x: [0, -6, 5, -4, 3, -1, 0] };
const WAVE_STEP = 0.045;

export type OtpStatus = "idle" | "error" | "verified";

export type OtpInputProps = {
  /** Number of boxes */
  length?: number;
  /** A short dash after this many boxes (0 for none) */
  groupSize?: number;
  /** The code typed so far (controlled) */
  value?: string;
  /** The code at first render (uncontrolled) */
  defaultValue?: string;
  /** Called on every change with the digits typed so far */
  onValueChange?: (code: string) => void;
  /** Called once every box is filled */
  onComplete?: (code: string) => void;
  /** "error" turns the boxes red and shows the message, "verified" replaces the boxes with a chip */
  status?: OtpStatus;
  /** Line under the boxes when status is "error" */
  errorMessage?: ReactNode;
  /** Text of the chip when status is "verified" */
  verifiedLabel?: ReactNode;
  /** Seconds before the code can be sent again (0 hides the resend line) */
  resendSeconds?: number;
  /** Called by "Resend code"; the timer starts again */
  onResend?: () => void;
  /** Focus the first empty box on mount */
  autoFocus?: boolean;
  disabled?: boolean;
  /** Accessible name of the group */
  "aria-label"?: string;
  className?: string;
};

const clock = (s: number) => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;

/** Six boxes for a one-time code: paste the whole code, type, or go back with Backspace. */
export function OtpInput({
  length = 6,
  groupSize = 3,
  value,
  defaultValue = "",
  onValueChange,
  onComplete,
  status = "idle",
  errorMessage = "That code didn't work. 2 tries left.",
  verifiedLabel = "Verified",
  resendSeconds = 30,
  onResend,
  autoFocus,
  disabled,
  "aria-label": ariaLabel = "Verification code",
  className,
}: OtpInputProps) {
  const [own, setOwn] = useState(defaultValue.replace(/\D/g, "").slice(0, length));
  const code = (value ?? own).slice(0, length);
  const refs = useRef<(HTMLInputElement | null)[]>([]);
  const [left, setLeft] = useState(resendSeconds);
  // focus moves after the render that holds the new code, so the gap check below sees it
  const [focusAt, setFocusAt] = useState<{ index: number } | null>(null);

  useEffect(() => {
    if (focusAt) refs.current[focusAt.index]?.focus();
  }, [focusAt]);

  const ringId = useId();
  const reduce = useReducedMotion();
  const [focused, setFocused] = useState<number | null>(null);
  const [row, animateRow] = useAnimate<HTMLDivElement>();
  // A status change seen during render: "verified" first plays the wave, then shows the chip
  const [seen, setSeen] = useState(status);
  const [waving, setWaving] = useState(false);
  if (seen !== status) {
    setSeen(status);
    setWaving(status === "verified" && !reduce);
  }
  useEffect(() => {
    if (!waving) return;
    const t = setTimeout(() => setWaving(false), (length * WAVE_STEP + 0.38) * 1000);
    return () => clearTimeout(t);
  }, [waving, length]);
  // shake once when the code turns out wrong (not when the error is there from the start)
  const wasError = useRef(status === "error");
  useEffect(() => {
    const before = wasError.current;
    wasError.current = status === "error";
    if (status === "error" && !before && !reduce && row.current) animateRow(row.current, SHAKE, { duration: 0.4, ease: "easeOut" });
  }, [status, reduce, animateRow, row]);

  useEffect(() => {
    if (left <= 0 || status === "verified") return;
    const t = setTimeout(() => setLeft((s) => s - 1), 1000);
    return () => clearTimeout(t);
  }, [left, status]);

  useEffect(() => {
    if (autoFocus) refs.current[Math.min(code.length, length - 1)]?.focus();
    // only on mount
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  function commit(next: string, focusIndex?: number) {
    next = next.replace(/\D/g, "").slice(0, length);
    setOwn(next);
    onValueChange?.(next);
    if (next.length === length && next !== code) onComplete?.(next);
    if (focusIndex !== undefined) setFocusAt({ index: Math.max(0, Math.min(focusIndex, length - 1)) });
  }

  function typeAt(i: number, raw: string) {
    const digits = raw.replace(/\D/g, "");
    if (!digits) return;
    // typing over a box replaces it; several digits (autofill) spread over the next boxes
    const chars = code.padEnd(length, " ").split("");
    digits.split("").forEach((d, k) => {
      if (i + k < length) chars[i + k] = d;
    });
    const next = chars.join("").replace(/ .*$/, "").replace(/\s/g, "");
    commit(next, i + digits.length);
  }

  function onKeyDown(i: number, e: KeyboardEvent<HTMLInputElement>) {
    if (e.key === "Backspace") {
      e.preventDefault();
      if (code[i]) commit(code.slice(0, i) + code.slice(i + 1), i);
      else if (i > 0) commit(code.slice(0, i - 1) + code.slice(i), i - 1);
    } else if (e.key === "ArrowLeft" && i > 0) {
      e.preventDefault();
      refs.current[i - 1]?.focus();
    } else if (e.key === "ArrowRight" && i < Math.min(code.length, length - 1)) {
      e.preventDefault();
      refs.current[i + 1]?.focus();
    }
  }

  function onPaste(e: ClipboardEvent<HTMLInputElement>) {
    const digits = e.clipboardData.getData("text").replace(/\D/g, "").slice(0, length);
    if (!digits) return;
    e.preventDefault();
    commit(digits, digits.length);
  }

  if (status === "verified" && !waving) {
    return (
      <MotionConfig reducedMotion="user">
        <div className={cn("flex flex-col items-start gap-2.5", className)}>
          <motion.span
            role="status"
            initial={{ opacity: 0, scale: 0.94, filter: "blur(4px)" }}
            animate={{ opacity: 1, scale: 1, filter: "blur(0px)" }}
            transition={POP}
            className="text-body inline-flex h-8 items-center gap-1.5 rounded-lg border border-border-strong bg-surface pr-3 pl-2.5 font-medium text-ink"
          >
            <svg viewBox="0 0 16 16" fill="none" aria-hidden className="size-4 text-success">
              <motion.path
                d="M3.5 8.5l3 3 6-7"
                stroke="currentColor"
                strokeWidth={1.75}
                strokeLinecap="round"
                strokeLinejoin="round"
                initial={{ pathLength: 0 }}
                animate={{ pathLength: 1 }}
                transition={{ type: "spring", stiffness: 300, damping: 26, delay: 0.1 }}
              />
            </svg>
            {verifiedLabel}
          </motion.span>
        </div>
      </MotionConfig>
    );
  }

  const error = status === "error";

  return (
    <MotionConfig reducedMotion="user">
      <div className={cn("flex flex-col items-start gap-2.5", className)}>
        <LayoutGroup id={ringId}>
          <motion.div ref={row} layoutRoot role="group" aria-label={ariaLabel} className="flex items-center gap-2">
            {Array.from({ length }, (_, i) => {
              const digit = code[i] ?? "";
              return (
                <Fragment key={i}>
                  {groupSize > 0 && i > 0 && i % groupSize === 0 ? <span aria-hidden className="h-0.5 w-2.5 rounded-full bg-border-strong" /> : null}
                  <motion.span
                    className="relative flex"
                    animate={waving ? { y: [0, -5, 0] } : { y: 0 }}
                    transition={waving ? { duration: 0.34, ease: "easeInOut", delay: i * WAVE_STEP } : DROP}
                  >
                  <input
                    ref={(el) => {
                      refs.current[i] = el;
                    }}
                    value={digit}
                    onChange={(e) => typeAt(i, e.target.value.replace(digit, "") || e.target.value)}
                    onKeyDown={(e) => onKeyDown(i, e)}
                    onPaste={onPaste}
                    onFocus={(e) => {
                      // never leave a gap: focus jumps to the first empty box
                      if (i > code.length) refs.current[code.length]?.focus();
                      else {
                        setFocused(i);
                        e.target.select();
                      }
                    }}
                    onBlur={(e) => {
                      // moving to another box keeps the ring mounted so it can glide there
                      if (!refs.current.includes(e.relatedTarget as HTMLInputElement)) setFocused(null);
                    }}
                    inputMode="numeric"
                    autoComplete={i === 0 ? "one-time-code" : "off"}
                    pattern="[0-9]*"
                    maxLength={length}
                    disabled={disabled}
                    aria-label={`Digit ${i + 1} of ${length}`}
                    aria-invalid={error || undefined}
                    className={
                      "text-heading " +
                      cn(
                        // the digit is drawn by the layer below so it can drop in; the caret stays native
                        "h-12 w-10 rounded-lg border text-center text-transparent caret-ink outline-none transition-[border-color,background-color] duration-150 ease-out selection:bg-transparent",
                        digit ? "border-border-strong bg-surface" : "border-border bg-subtle",
                        "focus:bg-surface",
                        error && "border-danger bg-surface",
                        waving && "border-success bg-surface",
                        "disabled:cursor-not-allowed disabled:opacity-50",
                      )
                    }
                  />
                  <span aria-hidden className={"text-heading pointer-events-none absolute inset-0 grid place-items-center text-ink " + (disabled ? "opacity-50" : "")}>
                    <AnimatePresence initial={false} mode="popLayout">
                      {digit ? (
                        <motion.span
                          key={digit}
                          initial={{ opacity: 0, y: -10, scale: 0.9, filter: "blur(3px)" }}
                          animate={{ opacity: 1, y: 0, scale: 1, filter: "blur(0px)" }}
                          exit={{ opacity: 0, y: 8, filter: "blur(3px)", transition: { duration: 0.12, ease: "easeOut" } }}
                          transition={DROP}
                          className="block"
                        >
                          {digit}
                        </motion.span>
                      ) : null}
                    </AnimatePresence>
                  </span>
                  {focused === i && !waving ? (
                    <motion.span
                      layoutId="otp-ring"
                      transition={GLIDE}
                      aria-hidden
                      className={cn(
                        "pointer-events-none absolute inset-0 rounded-lg border",
                        error ? "border-danger shadow-[0_0_0_0.5px_var(--danger)]" : "border-ink shadow-[0_0_0_0.5px_var(--ink)]",
                      )}
                    />
                  ) : null}
                  </motion.span>
                </Fragment>
              );
            })}
          </motion.div>
        </LayoutGroup>
        {error && errorMessage ? (
          <p role="alert" className="text-small flex items-center gap-1.5 text-ink animate-in fade-in-0 slide-in-from-left-1 duration-200 motion-reduce:animate-none">
            <CircleAlert aria-hidden className="size-3.5 shrink-0 text-danger" />
            {errorMessage}
          </p>
        ) : null}
        {resendSeconds > 0 ? (
          <p className="text-small flex items-center gap-1 text-muted-foreground">
            Didn&apos;t get a code?
            {left > 0 ? (
              <span className="text-ink tabular-nums">Resend in {clock(left)}</span>
            ) : (
              <button
                type="button"
                onClick={() => {
                  setLeft(resendSeconds);
                  onResend?.();
                }}
                className="rounded-sm font-medium text-ink underline-offset-2 outline-none hover:underline focus-visible:ring-2 focus-visible:ring-focus"
              >
                Resend code
              </button>
            )}
          </p>
        ) : null}
      </div>
    </MotionConfig>
  );
}
