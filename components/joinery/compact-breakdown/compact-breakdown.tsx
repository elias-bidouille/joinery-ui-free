"use client";

import { createContext, useContext, useEffect, useId, useState, useSyncExternalStore, type ReactNode } from "react";
import { AnimatePresence, LayoutGroup, MotionConfig, animate, motion, useMotionValue, useTransform, type Transition } from "motion/react";
import { cn } from "@/lib/utils";
import { Badge, type BadgeTone } from "@/components/joinery/badge/badge";
import { SegmentedControl } from "@/components/joinery/segmented-control/segmented-control";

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

// Motion: the bar sweeps open from the left on mount while the total rolls its digits like an
// odometer. Switching the range morphs every segment to its new share on a spring (a part that
// overtakes another trades places in the bar and in the legend), the amounts and shares spring
// to their values and the change pill swaps with a soft blur. Hovering the legend glides one
// highlight from row to row and dims the other segments. Autoplay plays the channels competing:
// every couple of seconds new revenue lands on a channel, its row lights and its amount springs,
// the segments shift to the new shares, the total rolls, and when one channel overtakes another
// they trade places in the bar and the legend. Reduced motion keeps fades only and no autoplay.
const GLIDE: Transition = { type: "spring", stiffness: 700, damping: 46, mass: 0.5 };
const SETTLE: Transition = { type: "spring", stiffness: 460, damping: 38 };
/** Segments: a weighted spring, about 700 ms, a hint of overshoot */
const MORPH: Transition = { type: "spring", stiffness: 170, damping: 24, mass: 1 };
const SWEEP: Transition = { duration: 0.9, ease: [0.22, 1, 0.36, 1] };
const ROLL: Transition = { type: "spring", stiffness: 140, damping: 22, mass: 1 };
const COUNT: Transition = { type: "spring", stiffness: 90, damping: 20, mass: 1 };

/** Still (live off): numbers start at their value instead of counting up on mount. */
const Still = createContext(false);

/** A number that springs from its last value (0 on mount) to `value`. */
function SpringNumber({ value, format }: { value: number; format: (n: number) => string }) {
  const reduce = useReducedMotionSafe();
  const still = useContext(Still);
  const mv = useMotionValue(still ? value : 0);
  useEffect(() => {
    const controls = animate(mv, value, reduce ? { duration: 0 } : COUNT);
    return () => controls.stop();
  }, [mv, value, reduce]);
  const text = useTransform(mv, (v) => format(Number.isInteger(value) ? Math.round(v) : v));
  return <motion.span>{text}</motion.span>;
}

/** One odometer column: 0 to 9 stacked, slid so `digit` shows. Rolls up from 0 on mount. */
function RollDigit({ digit, delay }: { digit: number; delay: number }) {
  const still = useContext(Still);
  return (
    <span className="relative inline-block h-[1lh] overflow-hidden">
      <span className="invisible">0</span>
      <motion.span className="absolute inset-x-0 top-0 flex flex-col" initial={still ? false : { y: "0%" }} animate={{ y: `${-digit * 10}%` }} transition={{ ...ROLL, delay }}>
        {Array.from({ length: 10 }, (_, n) => (
          <span key={n}>{n}</span>
        ))}
      </motion.span>
    </span>
  );
}

/** Formatted number whose digits roll; columns keyed by place so only changed digits move. */
function Roll({ text }: { text: string }) {
  const chars = text.split("");
  return (
    <span className="inline-flex">
      <span className="sr-only">{text}</span>
      <span aria-hidden className="inline-flex select-none">
        {chars.map((c, i) => {
          const place = chars.length - i;
          return /\d/.test(c) ? <RollDigit key={`d${place}`} digit={Number(c)} delay={i * 0.035} /> : <span key={`s${place}`}>{c}</span>;
        })}
      </span>
    </span>
  );
}

/** Re-plays a fade and lift with a soft blur when `id` changes. */
function Swap({ id, children, className }: { id: string; children: ReactNode; className?: string }) {
  return (
    <AnimatePresence mode="popLayout" initial={false}>
      <motion.span
        key={id}
        className={cn("inline-flex", className)}
        initial={{ opacity: 0, y: 4, filter: "blur(3px)" }}
        animate={{ opacity: 1, y: 0, filter: "blur(0px)" }}
        exit={{ opacity: 0, y: -4, filter: "blur(3px)", transition: { duration: 0.12 } }}
        transition={SETTLE}
      >
        {children}
      </motion.span>
    </AnimatePresence>
  );
}

export type BreakdownPart = {
  name: string;
  amount: number;
};

export type BreakdownRange = {
  /** Value of the switch, e.g. "7d" */
  value: string;
  /** Label in the switch */
  label: string;
  /** Change pill next to the total, e.g. "+12.4%" */
  change?: string;
  /** Tone of the change pill. Default: success when it starts with "+", danger with "-". */
  changeTone?: BadgeTone;
  /** The parts, largest first */
  parts: BreakdownPart[];
};

export type CompactBreakdownProps = {
  /** Heading of the card */
  title?: ReactNode;
  /** Line under the total */
  caption?: ReactNode;
  /** One entry per range in the switch */
  ranges?: BreakdownRange[];
  /** Range shown at first render */
  defaultRange?: string;
  /** Called when the switch changes */
  onRangeChange?: (value: string) => void;
  /** How the total and amounts read */
  formatAmount?: (n: number) => string;
  /** Label before the largest part on the tray. Empty to hide the line. */
  largestLabel?: ReactNode;
  /** Time runs: on arrival the bar sweeps open and the numbers roll. false renders it still. Default true. */
  live?: boolean;
  /** Plays the channels competing: new revenue lands every few seconds, the shares shift and channels overtake each other. Stops at the first click or key. Default false. */
  autoplay?: boolean;
  /** Pace of the autoplay, 1 is real time. Default 1. */
  speed?: number;
  className?: string;
};

// Shades of one accent for the main parts, then quiet greys for the rest.
const shades = ["bg-blue", "bg-blue/55", "bg-blue/28", "bg-border-strong", "bg-border"];

const usd = new Intl.NumberFormat("en-US", { style: "currency", currency: "USD", maximumFractionDigits: 0 });

export const defaultBreakdownRanges: BreakdownRange[] = [
  {
    value: "7d",
    label: "7d",
    change: "+12.4%",
    parts: [
      { name: "Direct", amount: 4820 },
      { name: "Organic search", amount: 3910 },
      { name: "Referrals", amount: 2240 },
      { name: "Social", amount: 1680 },
      { name: "Email", amount: 940 },
    ],
  },
  {
    value: "30d",
    label: "30d",
    change: "+8.1%",
    parts: [
      { name: "Direct", amount: 19240 },
      { name: "Organic search", amount: 17880 },
      { name: "Referrals", amount: 8460 },
      { name: "Social", amount: 6120 },
      { name: "Email", amount: 4310 },
    ],
  },
  {
    value: "90d",
    label: "90d",
    change: "-2.3%",
    parts: [
      { name: "Organic search", amount: 55120 },
      { name: "Direct", amount: 54380 },
      { name: "Referrals", amount: 24900 },
      { name: "Social", amount: 19650 },
      { name: "Email", amount: 13020 },
    ],
  },
];

/** Deterministic noise in [0, 1) */
const noise = (n: number) => {
  const v = Math.sin(n * 12.9898 + 78.233) * 43758.5453;
  return v - Math.floor(v);
};

const LAND_MS = 1700;
/** Beats a channel keeps the momentum before the other one of the top two gets it */
const PHASE = 13;

/**
 * The revenue that has landed after `beats` beats, per part, and the part that got the last one.
 * The top two take turns having the momentum, a phase each: the one with it gets the larger
 * amounts and overtakes, then the other one wins it back. Small amounts land everywhere.
 */
function landings(parts: BreakdownPart[], beats: number) {
  const add = parts.map(() => 0);
  let last = -1;
  const scale = parts.reduce((s, p) => s + p.amount, 0) / 55;
  for (let k = 1; k <= beats; k++) {
    // the one with the momentum: second place first, so the first overtake comes early
    const lead = Math.floor((k - 1) / PHASE) % 2 === 0 ? Math.min(1, parts.length - 1) : 0;
    const r = noise(k * 1.7);
    const i = r < 0.5 ? lead : Math.min(parts.length - 1, Math.floor(noise(k * 5.9 + 2) * parts.length));
    const size = i === lead && r < 0.5 ? 1 : 0.35;
    add[i] += Math.max(10, Math.round((scale * size * (0.6 + noise(k * 3.3) * 0.8)) / 10) * 10);
    last = i;
  }
  return { add, last };
}

/** Counts beats while running, one every interval, cleared when it stops. */
function useBeats(running: boolean, ms: number) {
  const [n, setN] = useState(0);
  useEffect(() => {
    if (!running) return;
    const id = setInterval(() => setN((k) => k + 1), ms);
    return () => clearInterval(id);
  }, [running, ms]);
  return n;
}

/** One total split into a few parts: a segmented bar, a legend with amounts and shares, and a range switch. */
export function CompactBreakdown({
  title = "Revenue by channel",
  caption = "Total revenue",
  ranges = defaultBreakdownRanges,
  defaultRange,
  onRangeChange,
  formatAmount = (n) => usd.format(n),
  largestLabel = "Largest:",
  live = true,
  autoplay = false,
  speed = 1,
  className,
}: CompactBreakdownProps) {
  const [rangeValue, setRangeValue] = useState(defaultRange ?? ranges[0]?.value);
  const [hovered, setHovered] = useState<number | null>(null);
  const reduce = useReducedMotionSafe();
  const animated = live && !reduce;
  const range = ranges.find((r) => r.value === rangeValue) ?? ranges[0];
  // Autoplay: revenue lands on the range shown; the first click or key keeps what landed and stops
  const [takenOver, setTakenOver] = useState<{ range: string; parts: BreakdownPart[] } | null>(null);
  const playing = autoplay && animated && takenOver === null && (range?.parts.length ?? 0) > 1;
  const beats = useBeats(playing, LAND_MS / speed);
  // the beats count from the first one on this range: a switch starts again from its own parts
  const [since, setSince] = useState({ range: range?.value, beat: 0 });
  const startBeat = since.range === range?.value ? since.beat : beats;
  const streamed = playing && range ? landings(range.parts, beats - startBeat) : null;
  const landed = streamed
    ? range.parts.map((p, i) => ({ ...p, amount: p.amount + streamed.add[i] })).sort((a, b) => b.amount - a.amount)
    : null;
  const hot = streamed && streamed.last >= 0 && beats > startBeat ? range.parts[streamed.last].name : null;
  const parts = landed ?? (takenOver && takenOver.range === range?.value ? takenOver.parts : (range?.parts ?? []));
  function takeOver() {
    if (landed && range) setTakenOver({ range: range.value, parts: landed });
  }
  const total = parts.reduce((sum, p) => sum + p.amount, 0);
  const share = (n: number) => (total ? Math.round((n / total) * 100) : 0);
  const largest = parts.reduce<BreakdownPart | null>((best, p) => (!best || p.amount > best.amount ? p : best), null);
  const tone = range?.changeTone ?? (range?.change?.startsWith("-") ? "danger" : "success");
  const groupId = useId();

  return (
    <MotionConfig reducedMotion="user">
      <Still value={!animated}>
      <div
        data-slot="compact-breakdown"
        className={cn("flex w-full max-w-90 flex-col rounded-xl bg-tray p-1", className)}
        onPointerDownCapture={takeOver}
        onKeyDownCapture={takeOver}
      >
        <div className="flex flex-col gap-3 rounded-lg bg-surface px-3.5 pt-2.5 pb-2 shadow-card">
          <div className="flex items-center justify-between gap-3">
            <h3 className="text-body font-medium text-ink">{title}</h3>
            {ranges.length > 1 ? (
              <SegmentedControl
                aria-label="Range"
                items={ranges.map((r) => ({ value: r.value, label: r.label }))}
                value={range?.value}
                onValueChange={(v) => {
                  setRangeValue(v);
                  setSince({ range: v, beat: beats });
                  onRangeChange?.(v);
                }}
              />
            ) : null}
          </div>

          <div className="flex flex-col gap-0.5">
            <div className="flex items-center gap-2">
              <span className="text-heading text-ink tabular-nums">
                <Roll text={formatAmount(total)} />
              </span>
              {range?.change ? (
                <Swap id={range.value}>
                  <Badge tone={tone}>{range.change}</Badge>
                </Swap>
              ) : null}
            </div>
            {caption ? <p className="text-small text-muted-foreground">{caption}</p> : null}
          </div>

          {/* the bar sweeps open once; after that each segment morphs to its share and trades places by layout */}
          <motion.div
            className="flex h-2 w-full gap-0.5 overflow-hidden rounded-full"
            initial={live ? { clipPath: "inset(0 100% 0 0)" } : false}
            animate={{ clipPath: "inset(0 0% 0 0)" }}
            transition={animated ? SWEEP : { duration: 0 }}
            aria-hidden
          >
            {parts.map((p, i) => (
              <motion.span
                key={p.name}
                layout
                transition={{ layout: MORPH, opacity: { duration: 0.2, ease: "easeOut" } }}
                animate={{ opacity: hovered !== null && hovered !== i ? 0.35 : 1 }}
                className={cn("h-full min-w-1 transition-colors duration-300", shades[Math.min(i, shades.length - 1)])}
                style={{ flexGrow: p.amount, flexBasis: 0 }}
              />
            ))}
          </motion.div>

          <LayoutGroup id={groupId}>
            <ul className="flex flex-col" onMouseLeave={() => setHovered(null)}>
              {parts.map((p, i) => (
                <motion.li
                  key={p.name}
                  layout="position"
                  onMouseEnter={() => setHovered(i)}
                  initial={live ? { opacity: 0, y: 4 } : false}
                  animate={{ opacity: hovered !== null && hovered !== i ? 0.6 : 1, y: 0 }}
                  transition={{ layout: MORPH, y: { ...SETTLE, delay: Math.min(i, 8) * 0.04 }, opacity: { duration: 0.15, delay: 0 } }}
                  className="relative flex h-7 items-center gap-2.5"
                >
                  {/* the channel that just got revenue lights its row, then fades */}
                  {hot === p.name && hovered === null ? (
                    <motion.span
                      key={beats}
                      aria-hidden
                      className="pointer-events-none absolute inset-y-0 -inset-x-1.5 rounded-md bg-subtle"
                      initial={{ opacity: 1 }}
                      animate={{ opacity: 0 }}
                      transition={{ duration: 1.3, ease: "easeOut", delay: 0.2 }}
                    />
                  ) : null}
                  {hovered === i ? (
                    <motion.span layoutId="legend-highlight" transition={GLIDE} aria-hidden className="pointer-events-none absolute inset-y-0 -inset-x-1.5 rounded-md bg-subtle" />
                  ) : null}
                  <motion.span
                    aria-hidden
                    className={cn("relative size-2 shrink-0 rounded-xs transition-colors duration-300", shades[Math.min(i, shades.length - 1)])}
                    animate={{ scale: hovered === i ? 1.25 : 1 }}
                    transition={GLIDE}
                  />
                  <span className="text-body relative min-w-0 flex-1 truncate text-ink">{p.name}</span>
                  <span className="text-body relative font-medium text-ink tabular-nums">
                    <SpringNumber value={p.amount} format={formatAmount} />
                  </span>
                  <span className="text-small relative w-9 shrink-0 text-right text-muted-foreground tabular-nums">
                    <SpringNumber value={share(p.amount)} format={(n) => `${n}%`} />
                  </span>
                </motion.li>
              ))}
            </ul>
          </LayoutGroup>
        </div>

        {largestLabel && largest ? (
          <p className="flex items-center gap-1 pt-2 pr-2.5 pb-1.5 pl-3">
            <span className="text-small text-muted-foreground">{largestLabel}</span>
            <Swap id={largest.name}>
              <span className="text-small font-medium text-ink">{largest.name}</span>
            </Swap>
          </p>
        ) : null}
      </div>
      </Still>
    </MotionConfig>
  );
}
