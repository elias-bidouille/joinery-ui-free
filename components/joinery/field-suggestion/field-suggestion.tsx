"use client";

import { useEffect, useEffectEvent, useId, useState, type ComponentProps, type ReactNode, useSyncExternalStore } from "react";
import { AnimatePresence, MotionConfig, motion, type Transition } from "motion/react";
import { Sparkles, X } from "lucide-react";
import { cn } from "@/lib/utils";
import { Button } from "@/components/joinery/button/button";
import { controlClassName } from "@/components/joinery/input/input";
import { Kbd } from "@/components/joinery/kbd/kbd";
import { Spinner } from "@/components/joinery/spinner/spinner";

const REDUCED = "(prefers-reduced-motion: reduce)";
function subscribeReduced(onChange: () => void) {
  const mq = window.matchMedia(REDUCED);
  mq.addEventListener("change", onChange);
  return () => mq.removeEventListener("change", onChange);
}
/** Reduced motion, hydration safe: false on the server and while hydrating, then the real value. */
function useReducedMotionSafe() {
  return useSyncExternalStore(subscribeReduced, () => window.matchMedia(REDUCED).matches, () => false);
}


export type FieldSuggestionProps = Omit<ComponentProps<"input">, "value" | "defaultValue" | "onChange"> & {
  /** Field label */
  label?: string;
  /** The suggested value, shown as ghost text until accepted */
  suggestion?: string;
  /** Where the suggestion comes from, shown under the field */
  source?: string;
  /** Right-hand hint under the field */
  hint?: string;
  /** Value on mount. A non-empty value starts in the accepted state. */
  defaultValue?: string;
  /** Looking for a suggestion: spinner and a muted line */
  loading?: boolean;
  loadingText?: string;
  onValueChange?: (value: string) => void;
  onAccept?: (value: string) => void;
  onDismiss?: () => void;
  /** Time runs: the loading line shimmers and autoplay may play. false keeps the field still. Default true. */
  live?: boolean;
  /** Plays someone filling the form: the field is focused, the agent looks, a few letters are typed, the ghost value appears, Tab accepts it, then it starts over. Stops at the first click or key. Default false. */
  autoplay?: boolean;
  /** Wait before the autoplay starts, ms: lets the fields of a form take their turn. The loop stays the same length. Default 0. */
  autoplayDelay?: number;
  /** Pace of the autoplay, 1 is real time. Default 1. */
  speed?: number;
  className?: string;
};

/** One loop of the autoplay, ms: every field of a form loops on the same beat */
const CYCLE = 18000;

const EASE = "ease-[cubic-bezier(0.22,1,0.36,1)]";
// Motion: the ghost value fades in out of a soft blur, sliding a hair from the caret. Tab or the
// right arrow accepts it: a soft highlight sweeps across the accepted part and fades, the
// sparkles turn into a check that draws itself. Escape lets the ghost drift off. The Tab key and
// dismiss button pop in and out, the help line swaps with a blur, and "Looking in Stripe
// invoices" shimmers while it looks. Autoplay plays someone filling the form: the field takes focus,
// letters land, the agent looks, the ghost appears, the Tab key sinks and the value is accepted
// with the sweep. Reduced motion keeps fades only, no shimmer and no autoplay.
const POP: Transition = { type: "spring", stiffness: 520, damping: 32, mass: 0.6 };
const SETTLE: Transition = { type: "spring", stiffness: 440, damping: 38 };
const DRAW: Transition = { type: "spring", stiffness: 240, damping: 24 };
const SWEEP: Transition = { duration: 2.2, repeat: Infinity, ease: "linear", repeatDelay: 0.3 };
const LINK_PRESS = `transition-[color,scale] duration-150 active:scale-[0.97] motion-reduce:transition-none ${EASE}`;

export const defaultFieldSuggestionData = {
  label: "Billing email",
  suggestion: "billing@northwind.io",
  source: "From 42 invoices sent in Stripe",
  hint: "Tab to accept",
  placeholder: "name@company.com",
  loadingText: "Looking in Stripe invoices",
};

/** A soft light sweeping across the text while it loads. Static under reduced motion. */
function Shimmer({ children, still }: { children: ReactNode; still?: boolean }) {
  const reduce = useReducedMotionSafe();
  if (reduce || still) return <span className="text-muted-foreground">{children}</span>;
  return (
    <motion.span
      className="bg-linear-to-r from-muted-foreground from-35% via-ink via-50% to-muted-foreground to-65% bg-clip-text text-transparent"
      style={{ backgroundSize: "300% 100%" }}
      initial={{ backgroundPosition: "100% 0%" }}
      animate={{ backgroundPosition: "0% 0%" }}
      transition={SWEEP}
    >
      {children}
    </motion.span>
  );
}

const popIn = { opacity: 0, scale: 0.6, filter: "blur(2px)" };
const popShown = { opacity: 1, scale: 1, filter: "blur(0px)" };
const popOut = { opacity: 0, scale: 0.6, filter: "blur(2px)", transition: { duration: 0.1 } };

export function FieldSuggestion({
  label = defaultFieldSuggestionData.label,
  suggestion = defaultFieldSuggestionData.suggestion,
  source = defaultFieldSuggestionData.source,
  hint = defaultFieldSuggestionData.hint,
  placeholder = defaultFieldSuggestionData.placeholder,
  loadingText = defaultFieldSuggestionData.loadingText,
  defaultValue = "",
  loading = false,
  onValueChange,
  onAccept,
  onDismiss,
  live = true,
  autoplay = false,
  autoplayDelay = 0,
  speed = 1,
  className,
  id,
  disabled,
  ...inputProps
}: FieldSuggestionProps) {
  const autoId = useId();
  const inputId = id ?? `field-suggestion-${autoId}`;
  const helpId = `${inputId}-help`;
  const [value, setValue] = useState(defaultValue);
  const [accepted, setAccepted] = useState(defaultValue !== "" && defaultValue === suggestion);
  const [dismissed, setDismissed] = useState(false);
  // the part just accepted, for the highlight that sweeps across it
  const [flash, setFlash] = useState<{ id: number; prefix: string; rest: string } | null>(null);

  const change = (v: string) => {
    setValue(v);
    setAccepted(v !== "" && v === suggestion);
    onValueChange?.(v);
  };
  const accept = () => {
    setFlash({ id: Date.now(), prefix: value, rest: suggestion.slice(value.length) });
    change(suggestion);
    setAccepted(true);
    onAccept?.(suggestion);
  };
  // Autoplay: the person's beats, one timeout each; the first click or key hands the field back
  const reduce = useReducedMotionSafe();
  const [takenOver, setTakenOver] = useState(false);
  const playing = autoplay && live && !reduce && !takenOver && !!suggestion && !disabled;
  const [beat, setBeat] = useState(0);
  const [looking, setLooking] = useState(false);
  const [tabDown, setTabDown] = useState(false);
  // played, the field holds its ghost back until the agent has looked
  const [quiet, setQuiet] = useState(autoplay);
  const typed = suggestion.slice(0, Math.min(3, Math.max(1, suggestion.length - 1)));
  // wait, focus, a key per letter, the agent looks, the ghost is read, Tab goes down, up (accept), rest
  const head = [autoplayDelay + 700, 650, ...typed.split("").map((_, i) => 150 + (i % 2) * 90), 1400, 1700, 170];
  const holds = [...head, Math.max(2600, CYCLE - head.reduce((a, b) => a + b, 0))];
  const hold = holds[beat % holds.length];
  const beats = holds.length;
  const step = useEffectEvent((b: number) => {
    const letter = b - 2;
    if (b === 0) {
      setValue("");
      setAccepted(false);
      setDismissed(false);
      setQuiet(true);
    } else if (letter >= 0 && letter < typed.length) {
      change(typed.slice(0, letter + 1));
      setLooking(true);
    } else if (b === beats - 3) {
      setLooking(false);
      setQuiet(false);
    }
    else if (b === beats - 2) setTabDown(true);
    else if (b === beats - 1) {
      setTabDown(false);
      accept();
    }
  });
  useEffect(() => {
    if (!playing) return;
    const id = setTimeout(() => {
      const next = (beat + 1) % beats;
      step(next);
      setBeat(next);
    }, hold / speed);
    return () => clearTimeout(id);
  }, [playing, beat, beats, hold, speed]);
  // the field shows focus from the moment the person clicks in, until the value is accepted
  const focused = playing && beat >= 1 && beat < holds.length - 1;
  const isLoading = loading || (playing && looking);
  const takeOver = () => {
    if (!playing) return;
    setTakenOver(true);
    setQuiet(false);
    setLooking(false);
    setTabDown(false);
  };

  // Ghost text shows while the typed value is a prefix of the suggestion
  const offering = !isLoading && !(playing && quiet) && !dismissed && !accepted && !!suggestion && suggestion.toLowerCase().startsWith(value.toLowerCase()) && value.length < suggestion.length;
  const rest = offering ? suggestion.slice(value.length) : "";
  const mode = isLoading ? "loading" : offering ? "offering" : accepted ? "accepted" : dismissed ? "dismissed" : "idle";

  const dismiss = () => {
    setDismissed(true);
    onDismiss?.();
  };
  const undo = () => {
    change("");
    setDismissed(false);
  };

  return (
    <MotionConfig reducedMotion="user">
      <div className={cn("flex w-full max-w-[320px] flex-col gap-1.5", className)} onPointerDownCapture={takeOver} onKeyDownCapture={takeOver}>
        <label htmlFor={inputId} className="w-fit text-body font-medium text-ink">
          {label}
        </label>
        <div data-disabled={!!disabled} className={"text-body " + cn(controlClassName, "flex h-8 items-center gap-2 pr-1 pl-2.5", focused && "outline-2 outline-offset-0 outline-focus")}>
          {/* the leading icon swaps with a pop: spinner, sparkles, then a check that draws itself */}
          <span aria-hidden className="relative grid size-3.5 shrink-0 place-items-center text-muted-foreground">
            <AnimatePresence mode="popLayout" initial={false}>
              <motion.span
                key={isLoading ? "loading" : accepted ? "accepted" : "idle"}
                className="grid place-items-center"
                initial={{ ...popIn, rotate: accepted ? 0 : -30 }}
                animate={{ ...popShown, rotate: 0 }}
                exit={popOut}
                transition={POP}
              >
                {isLoading ? (
                  <Spinner size="sm" />
                ) : accepted ? (
                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" className="size-3.5">
                    <motion.path d="M20 6 9 17l-5-5" initial={{ pathLength: 0 }} animate={{ pathLength: 1 }} transition={{ ...DRAW, delay: 0.05 }} />
                  </svg>
                ) : (
                  <Sparkles className="size-3.5" />
                )}
              </motion.span>
            </AnimatePresence>
          </span>
          <span className="relative flex h-full min-w-0 flex-1 items-center">
            <AnimatePresence>
              {offering ? (
                <motion.span
                  key="ghost"
                  aria-hidden
                  className="text-body pointer-events-none absolute inset-0 flex items-center overflow-hidden whitespace-pre"
                  initial={{ opacity: 0, x: -4, filter: "blur(3px)" }}
                  animate={{ opacity: 1, x: 0, filter: "blur(0px)" }}
                  exit={{ opacity: 0, x: 6, filter: "blur(3px)", transition: { duration: 0.16 } }}
                  transition={SETTLE}
                >
                  <span className="invisible">{value}</span>
                  <span className="text-muted-foreground">{rest}</span>
                </motion.span>
              ) : null}
            </AnimatePresence>
            {flash ? (
              <span aria-hidden className="text-body pointer-events-none absolute inset-0 flex items-center overflow-hidden whitespace-pre">
                <span className="invisible">{flash.prefix}</span>
                <motion.span
                  key={flash.id}
                  className="origin-left rounded-sm bg-info-soft text-transparent"
                  initial={{ scaleX: 0, opacity: 1 }}
                  animate={{ scaleX: [0, 1, 1], opacity: [1, 1, 0] }}
                  transition={{ duration: 0.9, times: [0, 0.3, 1], ease: "easeOut" }}
                  onAnimationComplete={() => setFlash(null)}
                >
                  {flash.rest}
                </motion.span>
              </span>
            ) : null}
            <input
              id={inputId}
              value={value}
              disabled={disabled}
              placeholder={offering || isLoading ? undefined : placeholder}
              aria-describedby={helpId}
              onChange={(e) => change(e.target.value)}
              onKeyDown={(e) => {
                if (offering && (e.key === "Tab" || e.key === "ArrowRight") && !e.shiftKey) {
                  if (e.key === "ArrowRight" && e.currentTarget.selectionStart !== value.length) return;
                  e.preventDefault();
                  accept();
                } else if (offering && e.key === "Escape") {
                  e.preventDefault();
                  dismiss();
                }
              }}
              className="relative h-full w-full min-w-0 bg-transparent text-body text-ink outline-none placeholder:text-placeholder disabled:cursor-not-allowed"
              {...inputProps}
            />
          </span>
          <AnimatePresence mode="popLayout" initial={false}>
            {offering ? (
              <motion.span key="tab" className="inline-flex shrink-0" initial={popIn} animate={popShown} exit={popOut} transition={POP}>
                {/* played, the key sinks as Tab is pressed */}
                <motion.span className="inline-flex" animate={{ scale: tabDown ? 0.88 : 1, y: tabDown ? 1 : 0 }} transition={POP}>
                  <Kbd>Tab</Kbd>
                </motion.span>
              </motion.span>
            ) : null}
            {offering ? (
              <motion.span key="dismiss" className="inline-flex shrink-0" initial={popIn} animate={popShown} exit={popOut} transition={{ ...POP, delay: 0.03 }}>
                <Button
                  variant="ghost"
                  size="sm"
                  iconOnly
                  icon={<X />}
                  aria-label="Dismiss suggestion"
                  onClick={dismiss}
                  className={cn("transition-[color,box-shadow,scale] duration-150 active:scale-[0.94] motion-reduce:transition-none", EASE)}
                />
              </motion.span>
            ) : null}
          </AnimatePresence>
        </div>
        <div id={helpId} className="text-small relative h-4">
          <AnimatePresence mode="popLayout" initial={false}>
            <motion.div
              key={mode}
              className="flex h-4 items-center gap-1.5"
              initial={{ opacity: 0, y: -3, filter: "blur(3px)" }}
              animate={{ opacity: 1, y: 0, filter: "blur(0px)" }}
              exit={{ opacity: 0, y: 3, filter: "blur(3px)", transition: { duration: 0.12 } }}
              transition={SETTLE}
            >
              {isLoading ? (
                <Shimmer still={!live}>{loadingText}</Shimmer>
              ) : offering ? (
                <>
                  <span className="min-w-0 truncate text-muted-foreground">{source}</span>
                  <span className="ml-auto shrink-0 text-placeholder">{hint}</span>
                </>
              ) : accepted ? (
                <>
                  <span className="min-w-0 truncate text-muted-foreground">{source}</span>
                  <button
                    type="button"
                    onClick={undo}
                    className={cn(
                      "ml-auto shrink-0 rounded-sm font-medium text-muted-foreground outline-none hover:text-ink focus-visible:ring-2 focus-visible:ring-focus",
                      LINK_PRESS,
                    )}
                  >
                    Undo
                  </button>
                </>
              ) : dismissed && suggestion && value === "" ? (
                <button
                  type="button"
                  onClick={() => setDismissed(false)}
                  className={cn(
                    "group flex items-center gap-1 rounded-sm text-muted-foreground outline-none hover:text-ink focus-visible:ring-2 focus-visible:ring-focus",
                    LINK_PRESS,
                  )}
                >
                  <Sparkles
                    aria-hidden
                    className={cn("size-3 transition-[rotate,scale] duration-300 group-hover:scale-110 group-hover:rotate-12 motion-reduce:transition-none", EASE)}
                  />
                  Show suggestion
                </button>
              ) : null}
            </motion.div>
          </AnimatePresence>
        </div>
      </div>
    </MotionConfig>
  );
}
