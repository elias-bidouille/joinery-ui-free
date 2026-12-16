"use client";

import { useEffect, useId, useState, useSyncExternalStore, type ReactNode } from "react";
import { AnimatePresence, LayoutGroup, MotionConfig, motion, animate, useMotionValue, useTransform, type Transition, type Variants } from "motion/react";
import { CircleAlert, Clock, LifeBuoy, Maximize2, Minimize2, Pause, Play, Receipt, RotateCw, Sparkles, Square, Wrench } from "lucide-react";
import { cn } from "@/lib/utils";
import { Badge } from "@/components/joinery/badge/badge";
import { Button } from "@/components/joinery/button/button";
import { Spinner } from "@/components/joinery/spinner/spinner";
import { AppLogo } from "@/components/joinery/app-logo/app-logo";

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

export type AgentKind = "assistant" | "billing" | "support" | "ops";
export type AgentMonitorStatus = "running" | "needs-you" | "paused" | "finished" | "failed" | "stopped";

export type AgentMonitorStep = {
  /** What the agent did, in the past tense */
  label: string;
  /** Time since the start, e.g. "1:40" */
  time: string;
  /** The tool it used, shown as a small tile with the app initial */
  app: string;
  /** The step that broke the run */
  failed?: boolean;
};

export type AgentMonitorProps = {
  /** Agent name */
  name?: string;
  /** Line under the name */
  owner?: string;
  /** Picks the agent face icon */
  agent?: AgentKind;
  /** Status when the monitor mounts. Pause, Resume, Stop and Retry change it. */
  defaultStatus?: AgentMonitorStatus;
  /** Controlled status. When set, the buttons only call their handlers and the parent sets it. */
  status?: AgentMonitorStatus;
  /** The run is live: the task types itself in, the clock ticks, the current step fills. Default true. */
  live?: boolean;
  /** Start folded into a pill */
  defaultFolded?: boolean;
  /** What the agent is doing now */
  task?: string;
  /** The tool used for the current task */
  taskApp?: string;
  /** Line shown in the task box while paused */
  pausedTask?: string;
  /** Current step, from 1 */
  step?: number;
  totalSteps?: number;
  /** Seconds since the start. Ticks every second while running and live; a new value resets it. */
  elapsedSeconds?: number;
  /** Finished steps, oldest first */
  steps?: AgentMonitorStep[];
  /** Spend so far, already formatted */
  spend?: string;
  /** The question when the agent needs you */
  question?: string;
  approveLabel?: string;
  declineLabel?: string;
  /** Headline and detail when finished */
  result?: string;
  outcome?: string;
  /** Headline and detail when failed */
  error?: string;
  reason?: string;
  onPause?: () => void;
  onResume?: () => void;
  onStop?: () => void;
  onApprove?: () => void;
  onDecline?: () => void;
  onRetry?: () => void;
  className?: string;
};

export const defaultAgentMonitorData = {
  name: "Support agent",
  owner: "Owned by Amara Okafor",
  agent: "support" as AgentKind,
  task: "Replying to conversation 19",
  taskApp: "Intercom",
  pausedTask: "Paused at conversation 19",
  step: 5,
  totalSteps: 7,
  elapsedSeconds: 252,
  spend: "$0.42",
  steps: [
    { label: "Read 31 new conversations", time: "0:12", app: "Intercom" },
    { label: "Matched 18 to help center articles", time: "1:40", app: "Intercom" },
    { label: "Answered 15 conversations", time: "3:05", app: "Intercom" },
    { label: "Handed 3 to Amara Okafor", time: "4:02", app: "Slack" },
  ] as AgentMonitorStep[],
  question: "Hand 3 billing questions to Amara Okafor? The help center has no answer for them.",
  approveLabel: "Hand off",
  declineLabel: "Keep them",
  result: "Finished in 6m 40s",
  outcome: "Answered 28, handed 3 to Amara Okafor.",
  error: "Stopped at conversation 19",
  reason: "Intercom rate limit, nothing sent twice.",
};

const EASE = "ease-[cubic-bezier(0.22,1,0.36,1)]";
const PRESS = `transition-[color,box-shadow,scale] duration-150 active:scale-[0.97] motion-reduce:transition-none ${EASE}`;
const ICON_PRESS = `transition-[color,box-shadow,scale] duration-150 active:scale-[0.94] motion-reduce:transition-none ${EASE}`;

// Motion: the monitor arrives in a short cascade. While running, the agent face breathes, the
// current segment glows, the clock ticks digit by digit and the spend counts on a spring. When a
// step completes, the spinner gives way to a check that draws itself, the segment fills on a
// spring, the next task slides in and the log grows by one row while the card springs taller.
// Live, the task streams in character by character behind a soft caret, the current segment
// fills slowly while the step runs and the clock keeps ticking on its own.
// Status changes swap the pill and the task box with a blur. Folding morphs the card into the
// pill: the white card shrinks into the chip, the face, name and status glide to their places.
// Reduced motion keeps fades only.
const POP: Transition = { type: "spring", stiffness: 520, damping: 32, mass: 0.6 };
const SETTLE: Transition = { type: "spring", stiffness: 440, damping: 38 };
/** The card and the pill morphing into each other, and the card growing with the log */
const MORPH: Transition = { type: "spring", stiffness: 420, damping: 40, mass: 0.9 };
/** Progress segments: a hint of weight, no bounce */
const FILL: Transition = { type: "spring", stiffness: 140, damping: 20, mass: 1 };
const TICK: Transition = { type: "spring", stiffness: 420, damping: 32, mass: 0.6 };
const DRAW: Transition = { type: "spring", stiffness: 200, damping: 24 };
const COUNT: Transition = { type: "spring", stiffness: 90, damping: 20, mass: 1 };
const BREATHE: Transition = { duration: 2.4, repeat: Infinity, ease: "easeInOut" };
/** A block that replaces another on a status change */
const SWAP_IN = { opacity: 0, y: 6, filter: "blur(4px)" };
const SWAP_SHOWN = { opacity: 1, y: 0, filter: "blur(0px)" };
const SWAP_OUT = { opacity: 0, scale: 0.98, filter: "blur(4px)", transition: { duration: 0.14 } };

const sections: Variants = {
  hidden: {},
  shown: { transition: { staggerChildren: 0.045 } },
};
const section: Variants = {
  hidden: { opacity: 0, y: 6, filter: "blur(4px)" },
  shown: { opacity: 1, y: 0, filter: "blur(0px)", transition: SETTLE },
};

/** The tray and card radii from the tokens, so layout morphs keep their corners round. */
function useRadii() {
  const [radii, setRadii] = useState<{ xl?: string; lg?: string }>({});
  useEffect(() => {
    const css = getComputedStyle(document.documentElement);
    const frame = requestAnimationFrame(() =>
      setRadii({ xl: css.getPropertyValue("--radius-xl").trim() || undefined, lg: css.getPropertyValue("--radius-lg").trim() || undefined }),
    );
    return () => cancelAnimationFrame(frame);
  }, []);
  return radii;
}

/** The spend: the number inside the formatted string ("$0.42") springs to its value, decimals kept. */
function SpringAmount({ text, fromZero = true }: { text: string; fromZero?: boolean }) {
  const reduce = useReducedMotionSafe();
  const match = text.match(/\d+(?:[.,]\d+)?/);
  const target = match ? Number(match[0].replace(",", ".")) : NaN;
  const decimals = match ? (match[0].split(/[.,]/)[1]?.length ?? 0) : 0;
  const mv = useMotionValue(fromZero || Number.isNaN(target) ? 0 : target);
  useEffect(() => {
    if (Number.isNaN(target)) return;
    const controls = animate(mv, target, reduce ? { duration: 0 } : COUNT);
    return () => controls.stop();
  }, [mv, target, reduce]);
  const shown = useTransform(mv, (v) => (match ? text.replace(match[0], v.toFixed(decimals)) : text));
  return <motion.span>{shown}</motion.span>;
}

/** Text where only the characters that change move: the new one rises in, the old one leaves. */
function Ticker({ text }: { text: string }) {
  const chars = text.split("");
  return (
    <span className="inline-flex">
      <span className="sr-only">{text}</span>
      <span aria-hidden className="inline-flex whitespace-pre">
        {chars.map((c, i) => (
          <AnimatePresence key={chars.length - i} mode="popLayout" initial={false}>
            <motion.span
              key={c}
              className="inline-block"
              initial={{ opacity: 0, y: "55%", filter: "blur(2px)" }}
              animate={{ opacity: 1, y: "0%", filter: "blur(0px)" }}
              exit={{ opacity: 0, y: "-55%", filter: "blur(2px)", transition: { duration: 0.16 } }}
              transition={TICK}
            >
              {c}
            </motion.span>
          </AnimatePresence>
        ))}
      </span>
    </span>
  );
}

/** Lucide's check, drawn stroke by stroke. Sized by its parent like any lucide icon. */
function DrawnCheck({ className, delay = 0 }: { className?: string; delay?: number }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" aria-hidden className={className}>
      <motion.path
        d="M20 6 9 17l-5-5"
        initial={{ pathLength: 0, opacity: 0 }}
        animate={{ pathLength: 1, opacity: 1 }}
        transition={{ pathLength: { ...DRAW, delay }, opacity: { duration: 0.05, delay } }}
      />
    </svg>
  );
}

/** Replays a short fade and lift when `id` changes, for a line of text or an icon. */
function Swap({ id, className, children }: { id: string; className?: string; children: ReactNode }) {
  return (
    <AnimatePresence mode="popLayout" initial={false}>
      <motion.span
        key={id}
        className={cn("inline-flex", className)}
        initial={{ opacity: 0, y: 5, filter: "blur(3px)" }}
        animate={{ opacity: 1, y: 0, filter: "blur(0px)" }}
        exit={{ opacity: 0, y: -5, filter: "blur(3px)", transition: { duration: 0.12 } }}
        transition={SETTLE}
      >
        {children}
      </motion.span>
    </AnimatePresence>
  );
}

/** A line that streams in character by character behind a soft caret, like an agent writing it. */
function Typing({ text, play }: { text: string; play: boolean }) {
  const [n, setN] = useState(play ? 0 : text.length);
  const typing = play && n < text.length;
  useEffect(() => {
    if (!typing) return;
    const id = setTimeout(() => setN((v) => v + 1), n === 0 ? 220 : 26);
    return () => clearTimeout(id);
  }, [typing, n]);
  return (
    <span className="truncate">
      <span className="sr-only">{text}</span>
      <span aria-hidden>{play ? text.slice(0, n) : text}</span>
      <AnimatePresence>
        {typing && (
          <motion.span
            key="caret"
            aria-hidden
            className="ml-px inline-block h-3.5 w-px translate-y-[2px] bg-ink/60"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0, transition: { duration: 0.3 } }}
          />
        )}
      </AnimatePresence>
    </span>
  );
}

const faces: Record<AgentKind, ReactNode> = {
  assistant: <Sparkles />,
  billing: <Receipt />,
  support: <LifeBuoy />,
  ops: <Wrench />,
};

function AgentFace({ agent, size = "md", live = false, layoutId }: { agent: AgentKind; size?: "sm" | "md"; live?: boolean; layoutId?: string }) {
  const reduce = useReducedMotionSafe();
  return (
    <motion.span
      aria-hidden
      layoutId={layoutId}
      transition={MORPH}
      className={cn(
        "relative grid shrink-0 place-items-center bg-subtle text-muted-foreground",
        size === "md" ? "size-7 rounded-md [&_svg]:size-4" : "size-5 rounded-sm [&_svg]:size-3",
      )}
    >
      {faces[agent]}
      {/* a soft ring breathes around the face while the agent runs */}
      <AnimatePresence>
        {live ? (
          <motion.span
            key="live"
            initial={{ opacity: 0, scale: 0.9 }}
            animate={reduce ? { opacity: 0.7, scale: 1 } : { opacity: [0.3, 0.9, 0.3], scale: [1, 1.06, 1] }}
            exit={{ opacity: 0, scale: 0.9, transition: { duration: 0.2 } }}
            transition={reduce ? { duration: 0.2 } : BREATHE}
            className={cn("pointer-events-none absolute -inset-0.5 ring-1 ring-info/40", size === "md" ? "rounded-lg" : "rounded-md")}
          />
        ) : null}
      </AnimatePresence>
    </motion.span>
  );
}

/** Neutral tile with the app initial, in place of a brand logo. */
function AppTile({ app }: { app: string }) {
  return <AppLogo app={app} size={20} />;
}

const statusPill: Record<AgentMonitorStatus, { tone: "info" | "warning" | "neutral" | "success" | "danger"; label: string; icon: ReactNode }> = {
  running: { tone: "info", label: "Running", icon: <Spinner size="sm" label="Running" /> },
  "needs-you": { tone: "warning", label: "Needs you", icon: <Clock /> },
  paused: { tone: "neutral", label: "Paused", icon: <Pause /> },
  finished: { tone: "success", label: "Done", icon: <DrawnCheck delay={0.12} /> },
  failed: { tone: "danger", label: "Failed", icon: <CircleAlert /> },
  stopped: { tone: "neutral", label: "Stopped", icon: <Square /> },
};

/** The status pill. A new status pops in with a blur that clears while the old one fades out. */
export function AgentStatus({ status }: { status: AgentMonitorStatus }) {
  const s = statusPill[status];
  return (
    <MotionConfig reducedMotion="user">
      <span className="inline-flex shrink-0">
        <AnimatePresence mode="popLayout" initial={false}>
          <motion.span
            key={status}
            className="inline-flex"
            initial={{ opacity: 0, scale: 0.9, filter: "blur(4px)" }}
            animate={{ opacity: 1, scale: 1, filter: "blur(0px)" }}
            exit={{ opacity: 0, scale: 0.94, filter: "blur(3px)", transition: { duration: 0.12 } }}
            transition={POP}
          >
            <Badge tone={s.tone} icon={s.icon} className="h-[22px] rounded-full pr-2 pl-1.5 [&_svg]:size-3.5">
              {s.label}
            </Badge>
          </motion.span>
        </AnimatePresence>
      </span>
    </MotionConfig>
  );
}

export function formatElapsed(total: number) {
  const m = Math.floor(total / 60);
  const s = total % 60;
  return m > 0 ? `${m}m ${s}s` : `${s}s`;
}

export function AgentMonitor(props: AgentMonitorProps) {
  const d = { ...defaultAgentMonitorData, ...props };
  const { name, owner, agent, task, taskApp, pausedTask, step, totalSteps, steps, spend } = d;
  const [ownStatus, setStatus] = useState<AgentMonitorStatus>(props.defaultStatus ?? "running");
  const status = props.status ?? ownStatus;
  const [folded, setFolded] = useState(props.defaultFolded ?? false);
  const [elapsed, setElapsed] = useState(d.elapsedSeconds);
  const [arrived, setArrived] = useState(false);
  const reduce = useReducedMotionSafe();
  const animated = (props.live ?? true) && !reduce;
  // a new elapsedSeconds from the parent (a rewound or resumed run) resets the clock
  const [seenElapsed, setSeenElapsed] = useState(d.elapsedSeconds);
  if (d.elapsedSeconds !== seenElapsed) {
    setSeenElapsed(d.elapsedSeconds);
    setElapsed(d.elapsedSeconds);
  }
  const radii = useRadii();
  const groupId = useId();

  // A step just completed: hold the finished task with a drawn check for a beat, then show the next one
  const [seen, setSeen] = useState({ step, task });
  const [completed, setCompleted] = useState<{ task: string; app: string } | null>(null);
  if (step !== seen.step || task !== seen.task) {
    setSeen({ step, task });
    if (step > seen.step) setCompleted({ task: seen.task, app: taskApp });
  }
  useEffect(() => {
    if (!completed) return;
    const id = setTimeout(() => setCompleted(null), 900);
    return () => clearTimeout(id);
  }, [completed]);

  useEffect(() => {
    if (status !== "running" || !animated) return;
    const id = setInterval(() => setElapsed((e) => e + 1), 1000);
    return () => clearInterval(id);
  }, [status, animated]);

  const ended = status === "finished" || status === "stopped";
  const running = status === "running";
  const doneSteps = status === "finished" ? totalSteps : step - 1;
  const arrive = arrived ? false : { opacity: 0, y: 8, scale: 0.98, filter: "blur(6px)" };

  if (folded) {
    return (
      <MotionConfig reducedMotion="user">
        <LayoutGroup id={groupId}>
          <motion.div
            layoutId="tray"
            transition={MORPH}
            style={{ borderRadius: radii.xl }}
            className={cn("inline-flex h-9 origin-top-left items-center gap-2 overflow-hidden bg-tray p-1 pr-1.5", !radii.xl && "rounded-xl", props.className)}
          >
            <motion.span
              layoutId="surface"
              transition={MORPH}
              style={{ borderRadius: radii.lg }}
              className={cn("flex h-7 items-center gap-2 bg-surface pr-2.5 pl-1 shadow-card", !radii.lg && "rounded-lg")}
            >
              <AgentFace agent={agent} size="sm" live={running} layoutId="face" />
              <motion.span layoutId="name" transition={MORPH} className="text-body font-medium whitespace-nowrap text-ink">
                {name}
              </motion.span>
            </motion.span>
            <motion.span layoutId="status" transition={MORPH} className="inline-flex">
              <AgentStatus status={status} />
            </motion.span>
            <motion.span layout initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ ...MORPH, opacity: { duration: 0.2, delay: 0.1 } }}>
              <Button variant="ghost" size="sm" iconOnly icon={<Maximize2 />} aria-label="Expand"
                onClick={() => {
                  setArrived(true);
                  setFolded(false);
                }} className={ICON_PRESS} />
            </motion.span>
          </motion.div>
        </LayoutGroup>
      </MotionConfig>
    );
  }

  const boxKey = status === "needs-you" ? "ask" : status === "running" || status === "paused" ? "task" : status;

  const box = (() => {
    if (status === "needs-you") {
      return (
        <div className="flex flex-col gap-2.5 rounded-md bg-subtle px-2.5 py-2.5">
          <p className="text-body text-ink">{d.question}</p>
          <div className="flex gap-1.5">
            <Button
              variant="primary"
              size="sm"
              className={PRESS}
              onClick={() => {
                setStatus("running");
                props.onApprove?.();
              }}
            >
              {d.approveLabel}
            </Button>
            <Button
              size="sm"
              className={PRESS}
              onClick={() => {
                setStatus("running");
                props.onDecline?.();
              }}
            >
              {d.declineLabel}
            </Button>
          </div>
        </div>
      );
    }
    if (status === "finished" || status === "failed" || status === "stopped") {
      const head = status === "finished" ? d.result : status === "failed" ? d.error : `Stopped at step ${step} of ${totalSteps}`;
      const detail = status === "finished" ? d.outcome : status === "failed" ? d.reason : "Nothing after this step was sent.";
      return (
        <div className="flex flex-col rounded-md bg-subtle px-2.5 py-2">
          <p className="text-body font-medium text-ink">{head}</p>
          <p className="text-small text-muted-foreground">{detail}</p>
        </div>
      );
    }
    const line = completed ? completed.task : status === "paused" ? pausedTask : task;
    const trail = completed ? "done" : running ? "running" : "paused";
    return (
      <div className="flex h-9 items-center gap-2 rounded-md bg-subtle pr-2.5 pl-2">
        <Swap id={completed ? completed.app : taskApp}>
          <AppTile app={completed ? completed.app : taskApp} />
        </Swap>
        <p className="min-w-0 flex-1 truncate text-body font-medium text-ink">
          <Swap id={line} className="max-w-full">
            <Typing key={line} text={line} play={animated && running && !completed} />
          </Swap>
        </p>
        <span className="grid size-3.5 place-items-center">
          <AnimatePresence mode="popLayout" initial={false}>
            <motion.span
              key={trail}
              className="grid place-items-center"
              initial={{ opacity: 0, scale: 0.6, filter: "blur(2px)" }}
              animate={{ opacity: 1, scale: 1, filter: "blur(0px)" }}
              exit={{ opacity: 0, scale: 0.6, filter: "blur(2px)", transition: { duration: 0.12 } }}
              transition={POP}
            >
              {trail === "done" ? (
                <DrawnCheck className="size-3.5 text-ink" delay={0.05} />
              ) : trail === "running" ? (
                <Spinner size="sm" className="text-ink" />
              ) : (
                <Pause aria-hidden className="size-3.5 text-muted-foreground" />
              )}
            </motion.span>
          </AnimatePresence>
        </span>
      </div>
    );
  })();

  const footKey = running || status === "needs-you" ? "pause" : status === "paused" ? "resume" : status === "failed" ? "retry" : null;

  return (
    <MotionConfig reducedMotion="user">
      <LayoutGroup id={groupId}>
        <motion.div
          layoutId="tray"
          initial={arrive}
          animate={{ opacity: 1, y: 0, scale: 1, filter: "blur(0px)" }}
          transition={{ ...MORPH, opacity: { duration: 0.25, ease: "easeOut" } }}
          onAnimationComplete={() => setArrived(true)}
          style={{ borderRadius: radii.xl }}
          className={cn("flex w-full max-w-[360px] origin-top-left flex-col overflow-hidden bg-tray px-1 pt-1", !radii.xl && "rounded-xl", props.className)}
        >
          <motion.div
            layoutId="surface"
            transition={MORPH}
            variants={sections}
            initial="hidden"
            animate="shown"
            style={{ borderRadius: radii.lg }}
            className={cn("flex flex-col gap-3.5 bg-surface p-3 shadow-card", !radii.lg && "rounded-lg")}
          >
            <motion.div layout="position" transition={MORPH} className="flex h-9 items-center gap-2.5">
              <AgentFace agent={agent} live={running} layoutId="face" />
              <div className="flex min-w-0 flex-1 flex-col">
                <motion.p layoutId="name" transition={MORPH} className="w-fit max-w-full truncate text-body font-medium text-ink">
                  {name}
                </motion.p>
                <motion.p variants={section} className="truncate text-small text-muted-foreground">
                  {owner}
                </motion.p>
              </div>
              <motion.span layoutId="status" transition={MORPH} className="inline-flex">
                <AgentStatus status={status} />
              </motion.span>
              <Button variant="ghost" size="sm" iconOnly icon={<Minimize2 />} aria-label="Fold into a pill" onClick={() => setFolded(true)} className={ICON_PRESS} />
            </motion.div>

            <motion.div layout="position" transition={MORPH} variants={section} className="relative flex flex-col">
              <AnimatePresence mode="popLayout" initial={false}>
                <motion.div key={boxKey} initial={SWAP_IN} animate={SWAP_SHOWN} exit={SWAP_OUT} transition={SETTLE}>
                  {box}
                </motion.div>
              </AnimatePresence>
            </motion.div>

            <motion.div layout="position" transition={MORPH} variants={section} className="flex flex-col gap-1.5">
              <div className="flex justify-between text-small text-muted-foreground tabular-nums">
                <Swap id={status === "finished" ? "all" : `step-${step}`}>
                  {status === "finished" ? `${totalSteps} of ${totalSteps} steps` : `Step ${step} of ${totalSteps}`}
                </Swap>
                <Ticker text={formatElapsed(elapsed)} />
              </div>
              <div
                role="progressbar"
                aria-label="Steps"
                aria-valuemin={0}
                aria-valuemax={totalSteps}
                aria-valuenow={doneSteps}
                className="flex h-1 gap-[3px]"
              >
                {Array.from({ length: totalSteps }, (_, i) => {
                  const done = i < doneSteps;
                  const current = i === doneSteps && !ended;
                  return (
                    // each segment fills on a spring from the left; the current one glows while running
                    <span key={i} className="relative h-full flex-1 overflow-hidden rounded-[2px] bg-border">
                      <AnimatePresence>
                        {current && (
                          <motion.span
                            key={status === "failed" ? "failed" : "current"}
                            className={cn("absolute inset-0", status === "failed" ? "bg-danger" : "bg-info/35")}
                            initial={{ opacity: 0 }}
                            animate={{ opacity: running && !reduce ? [1, 0.4, 1] : 1 }}
                            exit={{ opacity: 0, transition: { duration: 0.2 } }}
                            transition={running ? { ...BREATHE, delay: 0.6 } : { duration: 0.2 }}
                          />
                        )}
                      </AnimatePresence>
                      {/* live, the running step fills slowly, never quite to the end */}
                      <AnimatePresence>
                        {current && running && animated && (
                          <motion.span
                            key={`creep-${step}`}
                            className="absolute inset-0 origin-left bg-info/70"
                            initial={{ scaleX: 0 }}
                            animate={{ scaleX: 0.88 }}
                            exit={{ opacity: 0, transition: { duration: 0.3, delay: 0.25 } }}
                            transition={{ duration: 7, ease: [0.25, 0.6, 0.35, 1] }}
                          />
                        )}
                      </AnimatePresence>
                      <motion.span
                        className="absolute inset-0 origin-left bg-info"
                        initial={{ scaleX: 0 }}
                        animate={{ scaleX: done ? 1 : 0 }}
                        transition={{ ...FILL, delay: 0.1 + i * 0.05 }}
                      />
                    </span>
                  );
                })}
              </div>
            </motion.div>

            {steps.length > 0 && (
              <motion.ol layout="position" transition={MORPH} variants={section} className="flex flex-col">
                <AnimatePresence mode="popLayout">
                  {steps.map((s, i) => (
                    <motion.li
                      key={s.label + s.time}
                      layout="position"
                      initial={{ opacity: 0, y: 8, filter: "blur(3px)" }}
                      animate={{ opacity: 1, y: 0, filter: "blur(0px)" }}
                      exit={{ opacity: 0, filter: "blur(3px)", transition: { duration: 0.15 } }}
                      transition={{ ...SETTLE, delay: 0.12 + Math.min(i, 8) * 0.04 }}
                      className="flex h-7 items-center gap-2"
                    >
                      {s.failed ? (
                        <span className="grid size-5 shrink-0 place-items-center rounded-sm bg-danger-soft text-danger">
                          <CircleAlert className="size-3" />
                        </span>
                      ) : (
                        <AppTile app={s.app} />
                      )}
                      <span className={"text-body " + cn("min-w-0 flex-1 truncate", s.failed ? "text-danger" : "text-muted-foreground")}>{s.label}</span>
                      <span className="text-small text-placeholder tabular-nums">{s.time}</span>
                    </motion.li>
                  ))}
                </AnimatePresence>
              </motion.ol>
            )}
          </motion.div>

          <motion.div
            layout="position"
            transition={MORPH}
            initial={arrived ? { opacity: 0 } : false}
            animate={{ opacity: 1, transition: { duration: 0.2, delay: 0.16 } }}
            className="flex h-10 items-center gap-1 p-2"
          >
            <AnimatePresence mode="popLayout" initial={false}>
              {footKey && (
                <motion.span key={footKey} className="inline-flex" initial={{ opacity: 0, scale: 0.94, filter: "blur(3px)" }} animate={{ opacity: 1, scale: 1, filter: "blur(0px)" }} exit={{ opacity: 0, scale: 0.94, filter: "blur(3px)", transition: { duration: 0.12 } }} transition={POP}>
                  {footKey === "pause" ? (
                    <Button
                      size="sm"
                      icon={<Pause />}
                      className={PRESS}
                      onClick={() => {
                        setStatus("paused");
                        props.onPause?.();
                      }}
                    >
                      Pause
                    </Button>
                  ) : footKey === "resume" ? (
                    <Button
                      size="sm"
                      icon={<Play />}
                      className={PRESS}
                      onClick={() => {
                        setStatus("running");
                        props.onResume?.();
                      }}
                    >
                      Resume
                    </Button>
                  ) : (
                    <Button
                      size="sm"
                      icon={<RotateCw />}
                      className={PRESS}
                      onClick={() => {
                        setStatus("running");
                        props.onRetry?.();
                      }}
                    >
                      Retry
                    </Button>
                  )}
                </motion.span>
              )}
              {!ended && (
                <motion.span key="stop" layout="position" className="inline-flex" exit={{ opacity: 0, filter: "blur(3px)", transition: { duration: 0.12 } }} transition={SETTLE}>
                  <Button
                    variant="ghost"
                    size="sm"
                    className={cn("text-muted-foreground", PRESS)}
                    onClick={() => {
                      setStatus("stopped");
                      props.onStop?.();
                    }}
                  >
                    Stop
                  </Button>
                </motion.span>
              )}
            </AnimatePresence>
            <span className="ml-auto flex items-center gap-1 pr-1 text-small">
              <span className="font-medium text-ink tabular-nums">
                <SpringAmount key={spend.replace(/\d/g, "#")} text={spend} fromZero={!arrived} />
              </span>
              <Swap id={ended || status === "failed" ? "spent" : "so-far"} className="text-muted-foreground">
                {ended || status === "failed" ? "spent" : "so far"}
              </Swap>
            </span>
          </motion.div>
        </motion.div>
      </LayoutGroup>
    </MotionConfig>
  );
}
