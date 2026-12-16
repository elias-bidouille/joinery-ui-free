"use client";

import { useEffect, useRef, useState, useSyncExternalStore, type ReactNode } from "react";
import { Popover as PopoverPrimitive } from "radix-ui";
import { AnimatePresence, MotionConfig, motion, type Transition, type Variants } from "motion/react";
import { Check, ChevronDown, ChevronRight, Clock, Layers, LifeBuoy, Pause, Play, Receipt, Sparkles, Wrench } from "lucide-react";
import { cn } from "@/lib/utils";
import { Badge } from "@/components/joinery/badge/badge";
import { Button } from "@/components/joinery/button/button";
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

export type RunAgent = "assistant" | "billing" | "support" | "ops";
export type RunStatus = "needs-you" | "running" | "paused";

export type BackgroundRun = {
  id: string;
  title: string;
  /** Short muted detail after the title */
  detail?: string;
  /** Picks the agent face icon */
  agent: RunAgent;
  status: RunStatus;
};

export type RunningNowProps = {
  /** The runs. Pause and resume update their status locally. */
  runs?: BackgroundRun[];
  /** Heading of the dropdown */
  title?: string;
  /** Muted line in the dropdown foot */
  note?: string;
  openAllLabel?: string;
  defaultOpen?: boolean;
  /** Render the list in place instead of in a portal on body (previews, scaled frames). Default true. */
  portal?: boolean;
  /** Flip or shift the list to stay in the viewport. Default true; false keeps it under the pill. */
  avoidCollisions?: boolean;
  /** Runs move on their own: counts climb, runs finish and leave, new ones start, a run that needs you arrives with a nudge. Default true. */
  live?: boolean;
  /** Pace of the live runs, 1 is a beat every 1.2 s. Default 1. */
  speed?: number;
  /** Runs that start while live, in turn. Default: a few Northwind runs with the default runs, none otherwise. */
  incoming?: BackgroundRun[];
  /** Jump to a run: the row or its chevron */
  onOpenRun?: (run: BackgroundRun) => void;
  onPauseRun?: (run: BackgroundRun) => void;
  onResumeRun?: (run: BackgroundRun) => void;
  onOpenAll?: () => void;
  className?: string;
};

export const defaultRuns: BackgroundRun[] = [
  { id: "refund", title: "Refund review", detail: "$240 to Acme Corp", agent: "billing", status: "needs-you" },
  { id: "seats", title: "Seat cleanup", detail: "6 inactive members", agent: "ops", status: "needs-you" },
  { id: "triage", title: "Triage Intercom inbox", detail: "18 of 31", agent: "support", status: "running" },
  { id: "pricing", title: "Q4 pricing summary", detail: "Step 2 of 4", agent: "assistant", status: "paused" },
];

/** Runs that start on the live pill, in turn, after the default runs. */
export const defaultIncomingRuns: BackgroundRun[] = [
  { id: "credit", title: "Seat credit", detail: "2 seats to Globex", agent: "billing", status: "needs-you" },
  { id: "sync", title: "Sync HubSpot contacts", detail: "0 of 3,300", agent: "ops", status: "running" },
  { id: "replies", title: "Send drafted replies", detail: "0 of 12", agent: "support", status: "needs-you" },
];

const EASE = "ease-[cubic-bezier(0.22,1,0.36,1)]";

// Motion: the list springs out of the pill (scale, lift and a blur that clears) and its runs
// cascade in; closing is a quick CSS fade so Radix can unmount. The pill resizes on a spring as
// its counts change, and the numbers roll. A waiting clock breathes; running faces have a soft
// ring that breathes. Pausing or resuming swaps the status pill with a blur and turns the
// pause and play icons into each other. The runs are live: running counts climb ("19 of 31"),
// a run that reaches its end reads Done for a moment then folds away, new runs grow in at the
// top, and a run that needs you arrives with a soft glow while the pill's clock gives a nudge and
// the counts roll. Runs that leave come back later, so it loops without a reset. live={false}
// keeps the runs still; reduced motion too, with fades only.
const POP: Transition = { type: "spring", stiffness: 560, damping: 34, mass: 0.6 };
const SETTLE: Transition = { type: "spring", stiffness: 440, damping: 38 };
const TICK: Transition = { type: "spring", stiffness: 420, damping: 32, mass: 0.6 };
const BREATHE: Transition = { duration: 2.4, repeat: Infinity, ease: "easeInOut" };
const SWAP_IN = { opacity: 0, scale: 0.9, filter: "blur(3px)" };
const SWAP_SHOWN = { opacity: 1, scale: 1, filter: "blur(0px)" };
const SWAP_OUT = { opacity: 0, scale: 0.94, filter: "blur(3px)", transition: { duration: 0.12 } };

const panel: Variants = {
  closed: { opacity: 0, scale: 0.94, y: -4, filter: "blur(4px)" },
  open: { opacity: 1, scale: 1, y: 0, filter: "blur(0px)", transition: { ...POP, staggerChildren: 0.03, delayChildren: 0.04 } },
};
const rowIn: Variants = {
  /** custom: the row arrived live, it grows in */
  closed: (fresh?: boolean) => (fresh ? { opacity: 0, height: 0, filter: "blur(3px)" } : { opacity: 0, y: -3 }),
  open: (fresh?: boolean) =>
    fresh
      ? { opacity: 1, height: 32, filter: "blur(0px)", transition: { height: SETTLE, opacity: { duration: 0.3, delay: 0.08 }, filter: { duration: 0.3, delay: 0.08 } } }
      : { opacity: 1, y: 0, transition: { type: "spring", stiffness: 500, damping: 36 } },
};
const listIn: Variants = {
  closed: { opacity: 0, y: -3 },
  open: { opacity: 1, y: 0, transition: { type: "spring", stiffness: 500, damping: 36, staggerChildren: 0.03 } },
};
const EXIT =
  "data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=closed]:zoom-out-[0.97] data-[state=closed]:duration-100 motion-reduce:animate-none";

const faces: Record<RunAgent, ReactNode> = {
  assistant: <Sparkles />,
  billing: <Receipt />,
  support: <LifeBuoy />,
  ops: <Wrench />,
};

/** A run as the list shows it: a finished run reads Done for a moment before it leaves. */
type Row = Omit<BackgroundRun, "status"> & { status: RunStatus | "done" };

const pills: Record<RunStatus | "done", { tone: "warning" | "info" | "neutral" | "success"; label: string; icon: ReactNode }> = {
  "needs-you": { tone: "warning", label: "Needs you", icon: <Clock /> },
  running: { tone: "info", label: "Running", icon: <Spinner size="sm" label="Running" /> },
  paused: { tone: "neutral", label: "Paused", icon: <Pause /> },
  done: { tone: "success", label: "Done", icon: <Check /> },
};

/** Time between two beats of the live runs, ms (at speed 1) */
const BEAT_MS = 1200;
/** A run starts or one is answered every this many beats */
const EVENT_EVERY = 5;
/** Most rows in the list */
const MAX_ROWS = 5;

type Live = { rows: Row[]; pool: BackgroundRun[]; ticks: Record<string, number>; beats: number; serial: number; nudge: number };

const baseId = (id: string) => id.split("~")[0];
const num = (s: string) => Number(s.replace(/,/g, ""));
const fmt = (n: number) => n.toLocaleString("en-US");
/** "18 of 31" or "Step 2 of 4" in a detail */
const COUNT = /([\d,]+)( of )([\d,]+)/;

/**
 * One beat of runs that go on in the background. Running counts climb ("19 of 31"); a run that
 * reaches its end reads Done for a moment, then leaves. Every few beats a new run starts at the
 * top, or the oldest run that needs you is answered and starts running. Runs that leave come
 * back later, so the pill loops without a reset.
 */
function beat(l: Live, origins: Record<string, BackgroundRun>): Live {
  const next: Live = { ...l, beats: l.beats + 1, ticks: { ...l.ticks } };
  const back: BackgroundRun[] = [];
  next.rows = l.rows.flatMap((r) => {
    if (r.status !== "running" && r.status !== "done") return [r];
    const t = (next.ticks[r.id] ?? 0) + 1;
    next.ticks[r.id] = t;
    if (r.status === "done") {
      if (t < 3) return [r];
      const o = origins[baseId(r.id)];
      if (o) back.push(o);
      return [];
    }
    const m = r.detail ? COUNT.exec(r.detail) : null;
    if (!m) return t >= 8 ? [{ ...r, status: "done" as const }] : [r];
    const max = num(m[3]);
    if (t % (max < 10 ? 3 : 1) !== 0) return [r];
    const value = Math.min(max, num(m[1]) + Math.max(1, Math.round(max / 15)));
    const detail = r.detail!.replace(COUNT, `${fmt(value)}$2$3`);
    if (value >= max) next.ticks[r.id] = 0;
    return [{ ...r, detail, status: value >= max ? ("done" as const) : r.status }];
  });
  next.pool = [...l.pool, ...back];
  if (next.beats % EVENT_EVERY === 0) {
    const waiting = next.rows.filter((r) => r.status === "needs-you");
    const canArrive = next.pool.length > 0 && next.rows.length < MAX_ROWS && waiting.length < 3;
    const canAnswer = waiting.length > 1;
    if (canArrive && ((next.beats / EVENT_EVERY) % 2 === 1 || !canAnswer)) {
      const [o, ...pool] = next.pool;
      const id = `${baseId(o.id)}~${next.serial}`;
      const detail = o.status === "running" && o.detail ? o.detail.replace(COUNT, "0$2$3") : o.detail;
      next.rows = [{ ...o, id, detail }, ...next.rows];
      next.pool = pool;
      next.serial += 1;
      next.ticks[id] = 0;
      if (o.status === "needs-you") next.nudge += 1;
    } else if (canAnswer) {
      const oldest = waiting[waiting.length - 1];
      next.ticks[oldest.id] = 0;
      next.rows = next.rows.map((r) => (r.id === oldest.id ? { ...r, status: "running" } : r));
    }
  }
  return next;
}

/** The control radius from the tokens, so the pill keeps its corners while it resizes. */
function useRadius() {
  const [radius, setRadius] = useState<string>();
  useEffect(() => {
    const frame = requestAnimationFrame(() => setRadius(getComputedStyle(document.documentElement).getPropertyValue("--radius-md").trim() || undefined));
    return () => cancelAnimationFrame(frame);
  }, []);
  return radius;
}

/** Text where only the characters that change move. */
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

function StatusPill({ status }: { status: Row["status"] }) {
  const p = pills[status];
  return (
    <span className="inline-flex shrink-0">
      <AnimatePresence mode="popLayout" initial={false}>
        <motion.span key={status} className="inline-flex" initial={SWAP_IN} animate={SWAP_SHOWN} exit={SWAP_OUT} transition={POP}>
          <Badge tone={p.tone} icon={p.icon} className="h-[22px] rounded-full pr-2 pl-1.5 [&_svg]:size-3.5">
            {p.label}
          </Badge>
        </motion.span>
      </AnimatePresence>
    </span>
  );
}

/** The agent face; a soft ring breathes around it while its run is running. */
function Face({ agent, live }: { agent: RunAgent; live: boolean }) {
  const reduce = useReducedMotionSafe();
  return (
    <span aria-hidden className="relative grid size-5 shrink-0 place-items-center rounded-sm bg-subtle text-muted-foreground [&_svg]:size-3">
      {faces[agent]}
      <AnimatePresence>
        {live ? (
          <motion.span
            key="live"
            className="pointer-events-none absolute -inset-0.5 rounded-md ring-1 ring-info/40"
            initial={{ opacity: 0, scale: 0.9 }}
            animate={reduce ? { opacity: 0.7, scale: 1 } : { opacity: [0.3, 0.9, 0.3], scale: [1, 1.08, 1] }}
            exit={{ opacity: 0, scale: 0.9, transition: { duration: 0.2 } }}
            transition={reduce ? { duration: 0.2 } : BREATHE}
          />
        ) : null}
      </AnimatePresence>
    </span>
  );
}

/** The pause or play icon: the new one turns in while the old one turns away. */
function Toggle({ playing }: { playing: boolean }) {
  return (
    <AnimatePresence mode="popLayout" initial={false}>
      <motion.span
        key={playing ? "pause" : "play"}
        className="grid place-items-center"
        initial={{ opacity: 0, scale: 0.5, rotate: -45 }}
        animate={{ opacity: 1, scale: 1, rotate: 0 }}
        exit={{ opacity: 0, scale: 0.5, rotate: 45, transition: { duration: 0.12 } }}
        transition={POP}
      >
        {playing ? <Pause /> : <Play />}
      </motion.span>
    </AnimatePresence>
  );
}

function summary(runs: Row[]) {
  const running = runs.filter((r) => r.status === "running").length;
  const needs = runs.filter((r) => r.status === "needs-you").length;
  return { running, needs };
}

function MaybePortal({ portal, children }: { portal: boolean; children: ReactNode }) {
  return portal ? <PopoverPrimitive.Portal>{children}</PopoverPrimitive.Portal> : <>{children}</>;
}

export function RunningNow({
  runs: initialRuns = defaultRuns,
  title = "Background runs",
  note = "Runs keep going when you close this",
  openAllLabel = "Open all runs",
  defaultOpen = false,
  portal = true,
  avoidCollisions = true,
  live = true,
  speed = 1,
  incoming,
  onOpenRun,
  onPauseRun,
  onResumeRun,
  onOpenAll,
  className,
}: RunningNowProps) {
  const [open, setOpen] = useState(defaultOpen);
  const reduce = useReducedMotionSafe();
  const animated = live && !reduce;
  const pool = incoming ?? (initialRuns === defaultRuns ? defaultIncomingRuns : []);
  const [state, setState] = useState<Live>(() => ({ rows: initialRuns, pool, ticks: {}, beats: 0, serial: 0, nudge: 0 }));
  const runs = state.rows;
  // where each run started, so a run that leaves can come back the same way
  const origins = useRef<Record<string, BackgroundRun>>({});
  useEffect(() => {
    origins.current = Object.fromEntries([...initialRuns, ...pool].map((r) => [r.id, r]));
  });
  useEffect(() => {
    if (!animated) return;
    const id = setInterval(() => setState((l) => beat(l, origins.current)), BEAT_MS / Math.max(0.1, speed));
    return () => clearInterval(id);
  }, [animated, speed]);
  const radius = useRadius();
  // An open-on-mount dropdown should not steal focus from the page
  const quietFocus = useRef(defaultOpen);
  const { running, needs } = summary(runs);

  const setStatus = (id: string, status: RunStatus) => setState((l) => ({ ...l, rows: l.rows.map((r) => (r.id === id ? { ...r, status } : r)) }));
  // the run as passed in (or as it started), for the callbacks
  const asRun = (r: Row): BackgroundRun => ({ ...r, status: r.status === "done" ? "running" : r.status });
  const part = { initial: SWAP_IN, animate: SWAP_SHOWN, exit: SWAP_OUT, transition: POP };

  return (
    <MotionConfig reducedMotion="user">
      <PopoverPrimitive.Root open={open} onOpenChange={setOpen}>
        <PopoverPrimitive.Trigger asChild>
          {/* the pill springs to its new width as counts come and go */}
          <motion.button
            layout
            transition={SETTLE}
            style={{ borderRadius: radius }}
            className={
              "text-body font-medium " +
              cn(
                "group inline-flex h-7 items-center gap-2.5 rounded-md bg-tray px-2 text-ink shadow-card outline-none hover:bg-subtle focus-visible:ring-2 focus-visible:ring-focus",
                "transition-[background-color,scale] duration-150 active:scale-[0.97] motion-reduce:transition-none",
                EASE,
                className,
              )
            }
          >
            <AnimatePresence mode="popLayout" initial={false}>
              {running > 0 && (
                <motion.span key="running" layout="position" className="flex items-center gap-1.5" {...part}>
                  <Spinner size="sm" label="" aria-hidden />
                  <span className="flex">
                    <Ticker text={String(running)} />
                    &nbsp;running
                  </span>
                </motion.span>
              )}
              {needs > 0 && (
                <motion.span key="needs" layout="position" className="flex items-center gap-1.5" {...part}>
                  {/* runs waiting on you breathe softly; a new one nudges the clock */}
                  <motion.span
                    key={state.nudge}
                    className="grid place-items-center"
                    initial={state.nudge ? { rotate: -18, scale: 1.25 } : false}
                    animate={{ rotate: 0, scale: 1 }}
                    transition={{ rotate: { type: "spring", stiffness: 300, damping: 9 }, scale: POP }}
                  >
                    <motion.span
                      className="grid place-items-center"
                      animate={reduce ? { opacity: 1 } : { opacity: [1, 0.45, 1] }}
                      transition={reduce ? { duration: 0 } : BREATHE}
                    >
                      <Clock aria-hidden className="size-3.5 text-muted-foreground" />
                    </motion.span>
                  </motion.span>
                  <span className="flex">
                    <Ticker text={String(needs)} />
                    &nbsp;{needs === 1 ? "needs" : "need"} you
                  </span>
                </motion.span>
              )}
              {running === 0 && needs === 0 && (
                <motion.span key="none" layout="position" {...part}>
                  {runs.length ? `${runs.length} paused` : "No runs"}
                </motion.span>
              )}
            </AnimatePresence>
            <motion.span layout="position" className="grid place-items-center" animate={{ rotate: open ? 180 : 0 }} transition={POP}>
              <ChevronDown aria-hidden className="size-3 text-muted-foreground" />
            </motion.span>
          </motion.button>
        </PopoverPrimitive.Trigger>
        <MaybePortal portal={portal}>
          <PopoverPrimitive.Content
            asChild
            align="start"
            sideOffset={6}
            avoidCollisions={avoidCollisions}
            onOpenAutoFocus={(e) => {
              if (quietFocus.current) e.preventDefault();
              quietFocus.current = false;
            }}
          >
            <motion.div
              variants={panel}
              initial="closed"
              animate="open"
              className={cn(
                "z-50 w-[440px] max-w-[calc(100vw-16px)] origin-(--radix-popover-content-transform-origin) rounded-xl bg-tray p-1 shadow-popover outline-none will-change-transform",
                EXIT,
              )}
            >
              <MotionConfig reducedMotion="user">
                <motion.div variants={rowIn} className="flex h-9 items-center gap-2 px-2.5 pb-1">
                  <Layers aria-hidden className="size-4 text-muted-foreground" />
                  <p className="text-body font-medium text-ink">{title}</p>
                  <p className="ml-auto flex text-small text-muted-foreground tabular-nums">
                    {runs.length} {runs.length === 1 ? "run" : "runs"}
                    <AnimatePresence mode="popLayout" initial={false}>
                      {needs > 0 && (
                        <motion.span key="needs" className="flex" initial={{ opacity: 0, filter: "blur(3px)" }} animate={{ opacity: 1, filter: "blur(0px)" }} exit={{ opacity: 0, filter: "blur(3px)", transition: { duration: 0.12 } }}>
                          ,&nbsp;
                          <Ticker text={String(needs)} />
                          &nbsp;{needs === 1 ? "needs" : "need"} you
                        </motion.span>
                      )}
                    </AnimatePresence>
                  </p>
                </motion.div>
                <motion.ul variants={listIn} className="flex flex-col rounded-lg bg-surface p-1 shadow-card">
                  <AnimatePresence initial={false}>
                    {runs.map((run) => (
                      <motion.li
                        key={run.id}
                        layout="position"
                        custom={run.id.includes("~")}
                        variants={rowIn}
                        exit={{ opacity: 0, height: 0, filter: "blur(3px)", transition: { height: SETTLE, opacity: { duration: 0.18 } } }}
                        className="group relative flex h-8 items-center gap-2 overflow-hidden rounded-md pr-1 pl-2 transition-colors duration-150 hover:bg-subtle"
                      >
                      {/* a run that just came in to wait on you glows softly, then settles */}
                      {run.id.includes("~") && run.status === "needs-you" && (
                        <motion.span aria-hidden className="pointer-events-none absolute inset-0 rounded-md bg-warning-soft" initial={{ opacity: 1 }} animate={{ opacity: 0 }} transition={{ duration: 2.4, ease: "easeOut", delay: 0.3 }} />
                      )}
                      <button
                        type="button"
                        onClick={() => onOpenRun?.(asRun(run))}
                        className="flex min-w-0 flex-1 items-center gap-2 rounded-sm text-left outline-none focus-visible:ring-2 focus-visible:ring-focus"
                      >
                        <Face agent={run.agent} live={run.status === "running"} />
                        <span className="shrink-0 text-body font-medium text-ink">{run.title}</span>
                        {run.detail && (
                          <span className="flex min-w-0 flex-1 truncate text-small text-muted-foreground tabular-nums">
                            <Ticker text={run.detail} />
                          </span>
                        )}
                      </button>
                      <StatusPill status={run.status} />
                      {run.status === "needs-you" || run.status === "done" ? (
                        <Button
                          variant="ghost"
                          size="sm"
                          iconOnly
                          icon={<ChevronRight className={cn("transition-[translate] duration-200 group-hover:translate-x-0.5 motion-reduce:transition-none", EASE)} />}
                          aria-label={`Open ${run.title}`}
                          onClick={() => onOpenRun?.(asRun(run))}
                        />
                      ) : (
                        <Button
                          variant="ghost"
                          size="sm"
                          iconOnly
                          icon={<Toggle playing={run.status === "running"} />}
                          aria-label={`${run.status === "running" ? "Pause" : "Resume"} ${run.title}`}
                          onClick={() => {
                            if (run.status === "running") {
                              setStatus(run.id, "paused");
                              onPauseRun?.(asRun(run));
                            } else {
                              setStatus(run.id, "running");
                              onResumeRun?.(asRun(run));
                            }
                          }}
                        />
                      )}
                      </motion.li>
                    ))}
                  </AnimatePresence>
                </motion.ul>
                <motion.div variants={rowIn} className="flex h-10 items-center justify-between pt-1 pr-1 pl-2.5">
                  <p className="text-small text-muted-foreground">{note}</p>
                  <Button variant="ghost" size="sm" className="text-muted-foreground" onClick={onOpenAll}>
                    {openAllLabel}
                  </Button>
                </motion.div>
              </MotionConfig>
            </motion.div>
          </PopoverPrimitive.Content>
        </MaybePortal>
      </PopoverPrimitive.Root>
    </MotionConfig>
  );
}
