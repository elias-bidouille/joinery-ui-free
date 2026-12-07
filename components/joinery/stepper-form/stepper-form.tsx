"use client";

import { useEffect, useId, useRef, useState, type FormEvent, type ReactNode } from "react";
import { AnimatePresence, LayoutGroup, MotionConfig, motion, useReducedMotion, type Transition, type Variants } from "motion/react";
import { cn } from "@/lib/utils";
import { Button } from "@/components/joinery/button/button";
import { defaultOnboardingSteps, defaultOnboardingValues } from "./onboarding-steps";

// Motion: a soft pill glides along the tray to the current step. A finished step trades its
// number for a check that draws itself. The card follows the step you go to: the panel slides
// out on the side you leave by while the next one slides in from the other, blurred then sharp,
// and the card's height springs to fit the new step. Finishing pops the done view in. Reduced
// motion keeps fades only.
const GLIDE: Transition = { type: "spring", stiffness: 700, damping: 46, mass: 0.5 };
const SETTLE: Transition = { type: "spring", stiffness: 420, damping: 40 };
const POP: Transition = { type: "spring", stiffness: 480, damping: 34, mass: 0.7 };
const QUICK: Transition = { duration: 0.14, ease: "easeOut" };

const panel: Variants = {
  enter: (dir: number) => ({ opacity: 0, x: dir * 28, filter: "blur(4px)" }),
  rest: { opacity: 1, x: 0, filter: "blur(0px)", transition: SETTLE },
  exit: (dir: number) => ({ opacity: 0, x: dir * -28, filter: "blur(4px)", transition: { ...SETTLE, opacity: QUICK } }),
};

/** A check drawn from its short leg, for a finished step */
function StepCheck() {
  return (
    <svg viewBox="0 0 14 14" fill="none" role="img" aria-label="Done" className="size-3.5 shrink-0 text-ink">
      <motion.path
        d="M2.75 7.25l2.75 2.75 5.75-6.25"
        stroke="currentColor"
        strokeWidth={1.6}
        strokeLinecap="round"
        strokeLinejoin="round"
        initial={{ pathLength: 0 }}
        animate={{ pathLength: 1 }}
        transition={{ type: "spring", stiffness: 300, damping: 26 }}
      />
    </svg>
  );
}

/** Springs its height to whatever its content measures, so the card resizes between steps. */
function AutoHeight({ children }: { children: ReactNode }) {
  const inner = useRef<HTMLDivElement>(null);
  const [height, setHeight] = useState<number | "auto">("auto");
  const reduce = useReducedMotion();
  useEffect(() => {
    const el = inner.current;
    if (!el) return;
    const ro = new ResizeObserver(() => setHeight(el.offsetHeight));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);
  return (
    <motion.div initial={false} animate={{ height }} transition={reduce ? { duration: 0 } : SETTLE} className="relative overflow-hidden">
      <div ref={inner}>{children}</div>
    </motion.div>
  );
}

export type StepperValues = Record<string, unknown>;

/** What a step's content receives: every value of the form and a setter. */
export type StepContext<V extends StepperValues = StepperValues> = {
  values: V;
  setValue: <K extends keyof V>(key: K, value: V[K]) => void;
  /** Jump to a step by index, e.g. "Edit" links on a review step */
  goTo: (index: number) => void;
};

export type StepperStep<V extends StepperValues = StepperValues> = {
  id: string;
  /** Short name on the tray */
  label: string;
  /** Question at the top of the card */
  title: ReactNode;
  /** Muted line under the title */
  description?: ReactNode;
  /** The fields of this step */
  content: (ctx: StepContext<V>) => ReactNode;
  /** Continue stays disabled until this returns true */
  isValid?: (values: V) => boolean;
};

export type StepperFormProps<V extends StepperValues = StepperValues> = {
  /** The steps, in order */
  steps?: StepperStep<V>[];
  /** Values of every field at first render */
  defaultValues?: V;
  /** Step shown at first render (index) */
  defaultStep?: number;
  /** Called when the step changes */
  onStepChange?: (index: number) => void;
  /** Called by the last step's button with every value */
  onFinish?: (values: V) => void;
  /** Label of the last step's button */
  finishLabel?: ReactNode;
  /** Shown in the card after finishing. Without it the form stays on the last step. */
  done?: (values: V) => ReactNode;
  className?: string;
};

/** A multi-step form in one card: numbered steps on the tray, one question per step, Back and Continue. */
export function StepperForm<V extends StepperValues = StepperValues>({
  steps = defaultOnboardingSteps as unknown as StepperStep<V>[],
  defaultValues = defaultOnboardingValues as unknown as V,
  defaultStep = 0,
  onStepChange,
  onFinish,
  finishLabel = "Create workspace",
  done,
  className,
}: StepperFormProps<V>) {
  const [index, setIndex] = useState(defaultStep);
  const [reached, setReached] = useState(defaultStep);
  const [values, setValues] = useState<V>(defaultValues);
  const [finished, setFinished] = useState(false);
  // which way the last move went, so the next step slides in from that side
  const [shown, setShown] = useState(index);
  const [direction, setDirection] = useState<1 | -1>(1);
  if (shown !== index) {
    setDirection(index > shown ? 1 : -1);
    setShown(index);
  }
  const step = steps[index];
  const last = index === steps.length - 1;
  const valid = step?.isValid ? step.isValid(values) : true;

  function goTo(i: number) {
    const next = Math.max(0, Math.min(steps.length - 1, i));
    setIndex(next);
    setReached((r) => Math.max(r, next));
    setFinished(false);
    onStepChange?.(next);
  }

  function submit(e: FormEvent) {
    e.preventDefault();
    if (!valid) return;
    if (last) {
      onFinish?.(values);
      if (done) setFinished(true);
    } else goTo(index + 1);
  }

  const pillId = useId();

  const ctx: StepContext<V> = {
    values,
    setValue: (key, value) => setValues((v) => ({ ...v, [key]: value })),
    goTo,
  };

  return (
    <MotionConfig reducedMotion="user">
      <div data-slot="stepper-form" className={cn("flex w-full max-w-130 flex-col rounded-xl bg-tray p-1", className)}>
        <LayoutGroup id={pillId}>
          <ol className="grid px-1 pt-1 pb-1.5" style={{ gridTemplateColumns: `repeat(${steps.length}, minmax(0, 1fr))` }}>
            {steps.map((s, i) => {
              const state = finished || i < index ? "done" : i === index ? "current" : "upcoming";
              const canGo = i !== index && (i <= reached || finished);
              return (
                <li key={s.id} className="min-w-0">
                  <button
                    type="button"
                    disabled={!canGo}
                    onClick={() => goTo(i)}
                    aria-current={state === "current" ? "step" : undefined}
                    className="relative isolate flex h-6 max-w-full items-center gap-1.5 rounded-sm px-1.5 outline-none transition-[background-color,scale] duration-150 enabled:hover:bg-subtle enabled:active:scale-[0.97] focus-visible:ring-2 focus-visible:ring-focus disabled:cursor-default motion-reduce:transition-none"
                  >
                    {i === index && !finished ? (
                      <motion.span layoutId="step" transition={GLIDE} aria-hidden className="absolute inset-0 -z-10 rounded-sm bg-subtle" />
                    ) : null}
                    {state === "done" ? (
                      <StepCheck />
                    ) : (
                      <span className={"text-small font-medium tabular-nums transition-colors duration-200 " + (state === "current" ? "text-ink" : "text-placeholder")}>{i + 1}</span>
                    )}
                    <span className={"text-small truncate transition-colors duration-200 " + (state === "upcoming" ? "text-muted-foreground" : "font-medium text-ink")}>{s.label}</span>
                  </button>
                </li>
              );
            })}
          </ol>
        </LayoutGroup>

        <form onSubmit={submit} noValidate className="flex flex-col rounded-lg bg-surface shadow-card">
          {finished && done ? (
            <motion.div
              initial={{ opacity: 0, scale: 0.97, filter: "blur(4px)" }}
              animate={{ opacity: 1, scale: 1, filter: "blur(0px)" }}
              transition={POP}
              className="p-4.5"
            >
              {done(values)}
            </motion.div>
          ) : step ? (
            <>
              <AutoHeight>
                <AnimatePresence initial={false} mode="popLayout" custom={direction}>
                  <motion.div
                    key={step.id}
                    custom={direction}
                    variants={panel}
                    initial="enter"
                    animate="rest"
                    exit="exit"
                    className="flex w-full flex-col gap-4 p-4.5"
                  >
                    <div className="flex flex-col gap-0.5">
                      <h3 className="text-title text-ink">{step.title}</h3>
                      {step.description ? <p className="text-body text-muted-foreground">{step.description}</p> : null}
                    </div>
                    <div className="flex flex-col gap-3.5">{step.content(ctx)}</div>
                  </motion.div>
                </AnimatePresence>
              </AutoHeight>
              <div className="flex items-center justify-between border-t border-border px-3 py-2.5">
                <Button variant="ghost" className="text-muted-foreground" disabled={index === 0} onClick={() => goTo(index - 1)}>
                  Back
                </Button>
                <Button type="submit" variant="primary" disabled={!valid}>
                  {last ? finishLabel : "Continue"}
                </Button>
              </div>
            </>
          ) : null}
        </form>
      </div>
    </MotionConfig>
  );
}
