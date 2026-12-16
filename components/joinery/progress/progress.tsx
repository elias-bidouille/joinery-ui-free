"use client";

import { useEffect, useState, useSyncExternalStore, type ComponentProps } from "react";
import { AnimatePresence, MotionConfig, motion, useSpring, useTransform, type Transition } from "motion/react";
import { cn } from "@/lib/utils";

// Reduced motion as a store: the server and the hydrating render both read false, then the client
// value applies, so a page never hydrates differently for people who reduce motion.
const REDUCE_QUERY = "(prefers-reduced-motion: reduce)";
function subscribeReduce(onChange: () => void) {
  const m = window.matchMedia(REDUCE_QUERY);
  m.addEventListener("change", onChange);
  return () => m.removeEventListener("change", onChange);
}
function useReducedMotionSafe() {
  return useSyncExternalStore(subscribeReduce, () => window.matchMedia(REDUCE_QUERY).matches, () => false);
}

/** One job the autoplay runs: a label with a running count, and what it reads once done. */
export type ProgressJob = {
  /** Read while it runs, with the count: "Importing invoices" gives "Importing invoices, 412 of 1,284" */
  label: string;
  /** Items the job goes through */
  total: number;
  /** Read once the job is done, e.g. "1,284 invoices imported" */
  done: string;
};

export type ProgressProps = Omit<ComponentProps<"div">, "children"> & {
  /** Current value, from 0 to max. Ignored while autoplay runs. Default 0. */
  value?: number;
  max?: number;
  /** Label above the bar */
  label?: string;
  /** Shows the percentage on the right of the label row */
  showValue?: boolean;
  /** Time runs: the fill rides a spring from 0 on mount. false renders the value still. Default true. */
  live?: boolean;
  /** Runs jobs one after another: the bar advances unevenly, the count and percent roll, the job completes, rests, and the next one starts. Default false. */
  autoplay?: boolean;
  /** Jobs the autoplay runs, in a loop */
  jobs?: ProgressJob[];
  /** Pace of the autoplay, 1 is real time. Default 1. */
  speed?: number;
};

// Motion: the fill rides one spring from 0 on mount, then to every new value, with a hint of
// weight (no visible bounce); the percent is read off the same spring, so number and bar always
// agree. When a run restarts (the value drops) the spring carries the bar back smoothly instead
// of snapping. The fill moves with a transform, never the width. Autoplay runs real jobs: the
// bar moves in bursts and pauses like a real import, the count in the label ticks digit by digit,
// at the end the label swaps to what was done behind a check that draws itself, the fill turns to success, rests, then the next
// job slides in. Reduced motion jumps to the value, number included, and plays nothing.
const FILL = { stiffness: 120, damping: 22, mass: 1 };
const TICK: Transition = { type: "spring", stiffness: 420, damping: 32, mass: 0.6 };
const SETTLE: Transition = { type: "spring", stiffness: 460, damping: 38 };

export const defaultProgressJobs: ProgressJob[] = [
  { label: "Importing invoices", total: 1284, done: "1,284 invoices imported" },
  { label: "Syncing members", total: 64, done: "64 members synced" },
  { label: "Uploading files", total: 12, done: "12 files uploaded" },
];

/** How a job moves, as [ms, fraction done]: bursts and pauses, like a real import. The last point ends the rest. */
const RUN: [number, number][] = [
  [0, 0],
  [600, 0],
  [1600, 0.31],
  [3000, 0.34],
  [3800, 0.58],
  [5300, 0.66],
  [6000, 0.67],
  [6800, 0.93],
  [7700, 0.96],
  [8200, 1],
  [11200, 1],
];
const RUN_MS = RUN[RUN.length - 1][0];

function fractionAt(ms: number) {
  for (let i = 1; i < RUN.length; i++) {
    const [t1, f1] = RUN[i];
    const [t0, f0] = RUN[i - 1];
    if (ms <= t1) return f0 + ((f1 - f0) * (ms - t0)) / Math.max(1, t1 - t0);
  }
  return 1;
}

/** Text where only the characters that change move. */
function Ticker({ text }: { text: string }) {
  const chars = text.split("");
  return (
    <span className="inline-flex whitespace-pre">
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
  );
}

/** Elapsed ms of the current job while running, a tick every 120 ms, cleared when it stops. */
function useJobClock(running: boolean, speed: number) {
  const [clock, setClock] = useState({ job: 0, ms: 0 });
  useEffect(() => {
    if (!running) return;
    const step = 120;
    const id = setInterval(() => setClock((c) => (c.ms + step * speed >= RUN_MS ? { job: c.job + 1, ms: 0 } : { job: c.job, ms: c.ms + step * speed })), step);
    return () => clearInterval(id);
  }, [running, speed]);
  return clock;
}

const fmt = (n: number) => n.toLocaleString("en-US");

export function Progress({
  value = 0,
  max = 100,
  label,
  showValue = true,
  live = true,
  autoplay = false,
  jobs = defaultProgressJobs,
  speed = 1,
  className,
  ...props
}: ProgressProps) {
  const reduce = useReducedMotionSafe();
  const animated = live && !reduce;
  const playing = autoplay && animated && jobs.length > 0;
  const clock = useJobClock(playing, speed);
  const job = playing ? jobs[clock.job % jobs.length] : null;
  const fraction = job ? fractionAt(clock.ms) : 0;
  // the count in the label reads a little less often than the bar moves, so its digits can settle
  const count = job ? Math.round(fractionAt(Math.floor(clock.ms / 400) * 400) * job.total) : 0;
  const complete = job !== null && fraction >= 1;
  // the done bar fades out at the end of its rest, so the next job starts from an empty track
  const fading = complete && clock.ms > RUN_MS - 700;

  const pct = job ? Math.round(fraction * 100) : Math.round((Math.min(Math.max(value, 0), max) / max) * 100);
  const shownLabel = job ? (complete ? job.done : `${job.label}, ${fmt(count)} of ${fmt(job.total)}`) : label;
  const head = shownLabel || showValue;
  // Starts from live alone, not reduced motion: the server cannot know the preference, so a start
  // that depended on it would not hydrate. The effect below jumps to the value when motion is reduced.
  const spring = useSpring(live ? 0 : pct, FILL);
  const x = useTransform(spring, (v) => `${Math.min(100, Math.max(0, v)) - 100}%`);
  const text = useTransform(spring, (v) => `${Math.round(Math.min(100, Math.max(0, v)))}%`);
  useEffect(() => {
    if (!animated || (playing && pct === 0)) spring.jump(pct);
    else spring.set(pct);
  }, [spring, pct, animated, playing]);

  return (
    <MotionConfig reducedMotion="user">
      <div className={cn("flex w-full max-w-[240px] flex-col gap-2", className)} {...props}>
        {head && (
          <div className="flex items-center justify-between gap-3">
            {job ? (
              <span className="relative min-w-0 flex-1 text-body font-medium text-ink">
                <span className="sr-only">{shownLabel}</span>
                {/* a new job or the done line swaps with a soft blur; the count inside ticks digit by digit */}
                <AnimatePresence mode="popLayout" initial={false}>
                  <motion.span
                    key={`${clock.job}-${complete ? "done" : "run"}`}
                    aria-hidden
                    className="flex min-w-0 whitespace-pre"
                    initial={{ opacity: 0, y: 5, filter: "blur(3px)" }}
                    animate={{ opacity: 1, y: 0, filter: "blur(0px)" }}
                    exit={{ opacity: 0, y: -5, filter: "blur(3px)", transition: { duration: 0.14 } }}
                    transition={SETTLE}
                  >
                    {complete ? (
                      <>
                        {/* the check draws itself as the job lands */}
                        <svg aria-hidden viewBox="0 0 16 16" fill="none" className="mr-1.5 size-4 shrink-0 self-center text-success">
                          <motion.path
                            d="M3.5 8.5l3 3 6-7"
                            stroke="currentColor"
                            strokeWidth={1.75}
                            strokeLinecap="round"
                            strokeLinejoin="round"
                            initial={{ pathLength: 0 }}
                            animate={{ pathLength: 1 }}
                            transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1], delay: 0.08 }}
                          />
                        </svg>
                        {job.done}
                      </>
                    ) : (
                      <>
                        {`${job.label}, `}
                        <Ticker text={fmt(count)} />
                        {` of ${fmt(job.total)}`}
                      </>
                    )}
                  </motion.span>
                </AnimatePresence>
              </span>
            ) : shownLabel ? (
              <span className="text-body font-medium text-ink">{shownLabel}</span>
            ) : null}
            {showValue && <motion.span className="ml-auto shrink-0 text-small text-muted-foreground tabular-nums">{text}</motion.span>}
          </div>
        )}
        <div
          role="progressbar"
          aria-label={shownLabel}
          aria-valuemin={0}
          aria-valuemax={job ? 100 : max}
          aria-valuenow={job ? pct : value}
          className="h-1 w-full overflow-hidden rounded-full bg-border"
        >
          <motion.div
            className={cn("h-full w-full rounded-full transition-colors duration-500", complete ? "bg-success" : "bg-info")}
            style={{ x }}
            initial={false}
            animate={{ opacity: fading ? 0 : 1 }}
            transition={{ duration: fading ? 0.5 : 0.2, ease: "easeOut" }}
          />
        </div>
      </div>
    </MotionConfig>
  );
}
