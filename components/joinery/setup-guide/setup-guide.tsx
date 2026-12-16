"use client";

import { useEffect, useRef, useState, type ReactNode, useSyncExternalStore } from "react";
import { Accordion } from "radix-ui";
import { AnimatePresence, MotionConfig, motion, type Transition } from "motion/react";
import { ChevronRight, X } from "lucide-react";
import { cn } from "@/lib/utils";
import { Button } from "@/components/joinery/button/button";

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

export type SetupTask = {
  id: string;
  label: string;
  done?: boolean;
};

export type SetupGroup = {
  id: string;
  title: string;
  tasks: SetupTask[];
};

export type SetupGuideProps = {
  title?: string;
  /** Groups of tasks. Only one group is open at a time. */
  groups?: SetupGroup[];
  /** Group open on mount. Defaults to the group of the next task. */
  defaultOpenGroup?: string;
  /** Called when a task is ticked or unticked */
  onTaskChange?: (task: SetupTask, done: boolean) => void;
  /** Foot line once every task is done */
  doneText?: string;
  /** Close button. Without it, the button is hidden. */
  onClose?: () => void;
  /** Time runs: the card settles in and the bar fills on arrival. false renders it still. Default true. */
  live?: boolean;
  /** Plays the person: ticks the open tasks one by one, walks to the next group, folds the guide when all is done, then rests and starts over. Stops at the first click or key. Default false. */
  autoplay?: boolean;
  /** Pace of the autoplay, 1 is real time. Default 1. */
  speed?: number;
  className?: string;
};

export const defaultSetupGroups: SetupGroup[] = [
  {
    id: "workspace",
    title: "Set up your workspace",
    tasks: [
      { id: "name", label: "Choose a workspace name", done: true },
      { id: "invite", label: "Invite your teammates" },
      { id: "calendar", label: "Connect your calendar" },
    ],
  },
  {
    id: "billing",
    title: "Set up billing",
    tasks: [
      { id: "card", label: "Add a payment method" },
      { id: "plan", label: "Confirm the Team plan" },
    ],
  },
  {
    id: "verify",
    title: "Verify your account",
    tasks: [{ id: "email", label: "Verify elena@northwind.io", done: true }],
  },
];

const EASE = "ease-[cubic-bezier(0.22,1,0.36,1)]";

// Motion: ticking a task pops its circle and draws the check stroke by stroke; the bar fills on a
// spring and the count rolls. When the last task of a group is ticked, the group closes and the
// group of the next task opens a beat later, heights on a spring, so the guide walks you forward.
// The "Next" line swaps with a soft blur; once all is done the bar turns success and a check draws
// itself in a circle beside the done line while a small confetti fan bursts out of it (only when the
// guide is finished here, never on one that arrives done). Live, the card settles in and the bar fills from empty.
// Autoplay plays onboarding: the pointer rests on the next task, presses it, the check draws, the
// count rolls; a finished group folds and the next opens; at the end every group folds, the guide
// rests on its completion, fades and starts over. Reduced motion keeps fades only and no autoplay.
const POP: Transition = { type: "spring", stiffness: 520, damping: 30, mass: 0.6 };
const SETTLE: Transition = { type: "spring", stiffness: 460, damping: 40 };
const FILL: Transition = { type: "spring", stiffness: 120, damping: 22, mass: 1 };
/** Pause between ticking the last task of a group and opening the next group */
const ADVANCE_MS = 520;
const DRAW: Transition = { type: "spring", stiffness: 200, damping: 24 };

/** A check drawn in a circle, stroke by stroke. */
function DrawnCircleCheck({ still }: { still?: boolean }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" aria-hidden className="size-3.5 shrink-0 text-success">
      <motion.circle cx="12" cy="12" r="10" initial={still ? false : { pathLength: 0, rotate: -90 }} animate={{ pathLength: 1 }} transition={{ ...DRAW, delay: 0.1 }} />
      <motion.path d="m9 12 2 2 4-4" initial={still ? false : { pathLength: 0 }} animate={{ pathLength: 1 }} transition={{ ...DRAW, delay: 0.32 }} />
    </svg>
  );
}

// Fixed confetti pieces (no Math.random, same on every render): angle from straight up in degrees,
// distance, spin, size and colour token. A short fan out of the done check, gone in about 700 ms.
const PIECES = [
  [-58, 44, 220, "w-1.5 h-1", "bg-success"], [-42, 60, -180, "w-1 h-1.5", "bg-chart-1"], [-28, 40, 260, "w-1.5 h-1", "bg-chart-3"],
  [-16, 66, -240, "w-1 h-2", "bg-chart-4"], [-4, 50, 200, "w-1.5 h-1", "bg-success"], [8, 72, -300, "w-1 h-1.5", "bg-chart-5"],
  [20, 54, 240, "w-1.5 h-1", "bg-chart-1"], [32, 68, -200, "w-1 h-2", "bg-chart-3"], [46, 46, 280, "w-1.5 h-1", "bg-chart-4"],
  [60, 58, -260, "w-1 h-1.5", "bg-success"], [72, 36, 180, "w-1 h-1", "bg-chart-5"],
] as const;

/** The guide is finished: a small confetti fan out of the done check, once. Only rendered when motion is allowed. */
function ConfettiBurst() {
  return (
    <span aria-hidden className="pointer-events-none absolute top-1/2 left-[19px] z-10 mt-[3px]">
      {PIECES.map(([angle, dist, spin, size, colour], i) => {
        // the check sits at the left edge of the tray: the fan leans right, over the card
        const r = ((angle + 16) * Math.PI) / 180;
        const dx = Math.sin(r) * dist;
        const dy = -Math.cos(r) * dist;
        return (
          <motion.span
            key={i}
            initial={{ x: 0, y: 0, opacity: 0, rotate: 0, scale: 0.4 }}
            animate={{ x: [0, dx, dx * 1.08], y: [0, dy, dy + 16], opacity: [1, 1, 0], rotate: spin, scale: [0.4, 1, 0.9] }}
            // fires as the circle of the done check closes
            transition={{ duration: 0.7, times: [0, 0.45, 1], ease: ["easeOut", "easeIn"], delay: 0.34 + (i % 4) * 0.015 }}
            className={cn("absolute -translate-1/2 rounded-[1px]", size, colour)}
          />
        );
      })}
    </span>
  );
}

/** One beat of the autoplay: the guide on screen and what the person is pointing at. */
type Beat = { groups: SetupGroup[]; open: string; ms: number; hot?: string; press?: boolean; fading?: boolean };

const tick = (groups: SetupGroup[], id: string) => groups.map((g) => ({ ...g, tasks: g.tasks.map((t) => (t.id === id ? { ...t, done: true } : t)) }));

/** The person working through the guide, from the given state to all done. */
function buildBeats(initial: SetupGroup[]): Beat[] {
  let groups = initial;
  const firstOpen = initial.find((g) => g.tasks.some((t) => !t.done));
  if (!firstOpen) return [];
  let open = firstOpen.id;
  const beats: Beat[] = [{ groups, open, ms: 2200 }];
  for (const group of initial) {
    for (const task of group.tasks) {
      if (task.done) continue;
      if (open !== group.id) {
        open = group.id;
        beats.push({ groups, open, ms: 1100 });
      }
      beats.push({ groups, open, hot: task.id, ms: 750 });
      beats.push({ groups, open, hot: task.id, press: true, ms: 170 });
      groups = tick(groups, task.id);
      beats.push({ groups, open, ms: 1050 });
    }
  }
  beats.push({ groups, open: "", ms: 4600 });
  beats.push({ groups, open: "", fading: true, ms: 520 });
  return beats;
}

/** Re-plays a short lift and blur when `id` changes. */
function Swap({ id, className, children }: { id: string; className?: string; children: ReactNode }) {
  return (
    <AnimatePresence mode="popLayout" initial={false}>
      <motion.span
        key={id}
        className={cn("inline-block", className)}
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

/** The check in a ticked circle, drawn with pathLength (Lucide check path). */
function DrawnCheck({ still }: { still?: boolean }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" aria-hidden className="size-2.5">
      <motion.path
        d="M20 6 9 17l-5-5"
        stroke="currentColor"
        strokeWidth={3}
        strokeLinecap="round"
        strokeLinejoin="round"
        initial={still ? false : { pathLength: 0, opacity: 0 }}
        animate={{ pathLength: 1, opacity: 1 }}
        transition={{ pathLength: { type: "spring", stiffness: 280, damping: 26, delay: 0.05 }, opacity: { duration: 0.08 } }}
      />
    </svg>
  );
}

export function SetupGuide({
  title = "Setup guide",
  groups: initialGroups = defaultSetupGroups,
  defaultOpenGroup,
  doneText = "All set, Northwind is ready.",
  onTaskChange,
  onClose,
  live = true,
  autoplay = false,
  speed = 1,
  className,
}: SetupGuideProps) {
  const [innerGroups, setGroups] = useState(initialGroups);
  const reduce = useReducedMotionSafe();
  const animated = live && !reduce;
  // The first click or key hands the guide back to the person
  const [takenOver, setTakenOver] = useState(false);
  const [beats] = useState(() => buildBeats(initialGroups));
  const playing = autoplay && animated && !takenOver && beats.length > 0;
  const [n, setN] = useState(0);
  useEffect(() => {
    if (!playing) return;
    const id = setTimeout(() => setN((k) => k + 1), beats[n % beats.length].ms / speed);
    return () => clearTimeout(id);
  }, [n, playing, beats, speed]);
  const beat = playing ? beats[n % beats.length] : null;
  // Starting over: the bar jumps back while the guide is faded, it does not drain
  const restart = !!beat && n > 0 && n % beats.length === 0;
  const groups = beat ? beat.groups : innerGroups;
  const all = groups.flatMap((g) => g.tasks.map((t) => ({ ...t, group: g.id })));
  const done = all.filter((t) => t.done).length;
  const next = all.find((t) => !t.done);
  const [innerOpen, setOpen] = useState(defaultOpenGroup ?? next?.group ?? "");
  const open = beat ? beat.open : innerOpen;
  function takeOver() {
    if (!beat) return;
    setTakenOver(true);
    setGroups(beat.groups);
    setOpen(beat.open);
  }
  const advance = useRef<ReturnType<typeof setTimeout> | null>(null);
  useEffect(() => () => clearTimeout(advance.current ?? undefined), []);
  const pct = (done / Math.max(all.length, 1)) * 100;
  // finishing the guide (here, not on a guide that arrives done) earns a small burst
  const allDone = all.length > 0 && !next;
  const [wasDone, setWasDone] = useState(allDone);
  const [party, setParty] = useState(0);
  if (wasDone !== allDone) {
    setWasDone(allDone);
    if (allDone && animated) setParty((k) => k + 1);
  }

  const toggle = (groupId: string, task: SetupTask) => {
    const value = !task.done;
    const updated = groups.map((g) => (g.id === groupId ? { ...g, tasks: g.tasks.map((t) => (t.id === task.id ? { ...t, done: value } : t)) } : g));
    setGroups(updated);
    onTaskChange?.(task, value);
    // the group is now complete: walk on to the group of the next task
    clearTimeout(advance.current ?? undefined);
    const upcoming = updated.find((g) => g.id !== groupId && g.tasks.some((t) => !t.done));
    if (value && updated.find((g) => g.id === groupId)?.tasks.every((t) => t.done) && upcoming) {
      advance.current = setTimeout(() => setOpen(upcoming.id), ADVANCE_MS);
    }
  };

  return (
    <MotionConfig reducedMotion="user">
      <motion.div
        className={cn("flex w-full max-w-[320px] flex-col rounded-xl bg-tray p-1", className)}
        initial={animated ? { opacity: 0, y: 6, filter: "blur(4px)" } : false}
        animate={{ opacity: 1, y: 0, filter: "blur(0px)" }}
        transition={SETTLE}
        onPointerDownCapture={takeOver}
        onKeyDownCapture={takeOver}
      >
        <motion.div
          className="flex flex-col"
          initial={false}
          animate={beat?.fading ? { opacity: 0, filter: "blur(4px)" } : { opacity: 1, filter: "blur(0px)" }}
          transition={{ duration: beat?.fading ? 0.36 : 0.5, ease: "easeOut" }}
        >
        <div className="flex h-[34px] items-center gap-2 pt-1 pr-1 pb-1.5 pl-3">
          <p className="text-body font-medium text-ink">{title}</p>
          <p className="flex-1 text-small text-muted-foreground tabular-nums">
            <span className="sr-only">{`${done} of ${all.length} done`}</span>
            <span aria-hidden>
              <Swap id={String(done)}>{done}</Swap> of {all.length} done
            </span>
          </p>
          {onClose && <Button variant="ghost" size="sm" iconOnly icon={<X />} aria-label={`Close ${title}`} onClick={onClose} />}
        </div>
        <div className="flex flex-col gap-0.5 rounded-lg bg-surface p-1.5 shadow-card">
          <div className="px-1.5 pt-1.5 pb-2">
            <div
              role="progressbar"
              aria-label={title}
              aria-valuemin={0}
              aria-valuemax={all.length}
              aria-valuenow={done}
              className="h-1 overflow-hidden rounded-full bg-border"
            >
              <motion.div
                className={cn("h-full w-full rounded-full transition-colors duration-500", next ? "bg-info" : "bg-success")}
                initial={animated ? { x: "-100%" } : false}
                animate={{ x: `${pct - 100}%` }}
                transition={restart ? { duration: 0 } : { ...FILL, delay: n === 0 && animated ? 0.2 : 0 }}
              />
            </div>
          </div>
          <Accordion.Root type="single" collapsible value={open} onValueChange={setOpen} className="flex flex-col gap-0.5">
            {groups.map((group) => {
              const complete = group.tasks.every((t) => t.done);
              const isOpen = open === group.id;
              return (
                <Accordion.Item key={group.id} value={group.id} className="rounded-md transition-colors duration-200 data-[state=open]:bg-subtle">
                  <Accordion.Header asChild>
                    <h3>
                      <Accordion.Trigger
                        className={
                          "text-body font-medium " +
                          cn(
                            "group flex h-9 w-full items-center rounded-md px-2.5 text-left text-ink outline-none transition-colors duration-150 hover:bg-subtle focus-visible:ring-2 focus-visible:ring-focus data-[state=open]:hover:bg-transparent",
                            complete && "text-muted-foreground line-through",
                          )
                        }
                      >
                        <span className="min-w-0 flex-1 truncate">{group.title}</span>
                        <ChevronRight aria-hidden className={cn("size-3.5 shrink-0 text-muted-foreground transition-transform duration-200 group-data-[state=open]:rotate-90 motion-reduce:transition-none", EASE)} />
                      </Accordion.Trigger>
                    </h3>
                  </Accordion.Header>
                  {/* kept mounted so the height can spring both ways; inert while closed */}
                  <Accordion.Content forceMount asChild>
                    <motion.div
                      className="overflow-hidden"
                      inert={!isOpen}
                      initial={false}
                      animate={isOpen ? { height: "auto", opacity: 1 } : { height: 0, opacity: 0 }}
                      transition={{ height: SETTLE, opacity: { duration: isOpen ? 0.24 : 0.12 } }}
                    >
                      {/* the bottom padding lives inside, so it collapses with the height */}
                      <ul className="flex flex-col pb-1.5">
                        {group.tasks.map((task) => {
                          const isNext = next?.id === task.id && next.group === group.id;
                          const hot = beat?.hot === task.id;
                          return (
                            <li key={task.id}>
                              <button
                                type="button"
                                role="checkbox"
                                aria-checked={!!task.done}
                                onClick={() => toggle(group.id, task)}
                                className={cn(
                                  "group/task flex h-[30px] w-full items-center gap-2.5 rounded-md px-2.5 text-left outline-none transition-colors duration-150 hover:bg-border/50 focus-visible:ring-2 focus-visible:ring-focus motion-reduce:transition-none",
                                  hot && "bg-border/50",
                                )}
                              >
                                <motion.span
                                  aria-hidden
                                  initial={false}
                                  animate={{ scale: task.done ? [0.8, 1.12, 1] : 1 }}
                                  transition={task.done ? { duration: 0.36, ease: [0.22, 1, 0.36, 1] } : POP}
                                  className={cn(
                                    "grid size-4 shrink-0 place-items-center rounded-full transition-[background-color,border-color,scale] duration-150 ease-out group-active/task:scale-90 motion-reduce:transition-none",
                                    task.done ? "bg-info text-on-primary" : isNext ? "border-[1.5px] border-ink" : "border-[1.5px] border-border-strong",
                                    hot && beat?.press && "scale-90",
                                  )}
                                >
                                  {task.done && <DrawnCheck still={!animated} />}
                                </motion.span>
                                <span
                                  className={
                                    "text-body " +
                                    cn("min-w-0 flex-1 truncate transition-colors duration-150", task.done ? "text-muted-foreground line-through" : isNext ? "text-ink" : "text-muted-foreground")
                                  }
                                >
                                  {task.label}
                                </span>
                              </button>
                            </li>
                          );
                        })}
                      </ul>
                    </motion.div>
                  </Accordion.Content>
                </Accordion.Item>
              );
            })}
          </Accordion.Root>
        </div>
        <div className="relative flex h-[30px] items-center gap-1 pt-2 pr-2.5 pb-1.5 pl-3 text-small">
          {party > 0 && !next && <ConfettiBurst key={party} />}
          <Swap id={next ? next.id : "done"} className="flex min-w-0 items-center gap-1">
            {next ? (
              <>
                <span className="shrink-0 text-muted-foreground">Next:</span>
                <button
                  type="button"
                  onClick={() => setOpen(next.group)}
                  className="min-w-0 truncate rounded-sm text-ink outline-none hover:underline focus-visible:ring-2 focus-visible:ring-focus"
                >
                  {next.label}
                </button>
              </>
            ) : (
              <>
                <DrawnCircleCheck still={!animated} />
                <span className="truncate text-muted-foreground">{doneText}</span>
              </>
            )}
          </Swap>
        </div>
        </motion.div>
      </motion.div>
    </MotionConfig>
  );
}
