"use client";

import { createContext, useContext, useEffect, useMemo, useState, useSyncExternalStore, type ReactNode } from "react";
import { AnimatePresence, MotionConfig, animate, motion, useMotionValue, useTransform, type Transition } from "motion/react";
import { cn } from "@/lib/utils";
import { Badge } from "@/components/joinery/badge/badge";
import { Button } from "@/components/joinery/button/button";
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

// Motion: the headline rolls its digits like an odometer, every other number counts on a spring,
// the meter and quota bars fill on a slightly underdamped spring (a hint of weight, no bounce),
// the day bars grow from the baseline one after another and today's bar breathes. Near the limit
// the fill breathes softly; at the limit the pill pops in and the foot line swaps with a blur.
// Switching the period springs every value to its new place. Autoplay plays the month going on:
// credits land a few at a time, the meter creeps up, today's bar grows and the next day starts,
// the headline, percent and credits left roll. Near the limit the series turns warning with a
// Running low pill; at the limit the pill turns danger and Upgrade turns primary; after a rest a
// new period starts, everything springs back to empty and fills again. Reduced motion keeps fades
// only and no autoplay.
const POP: Transition = { type: "spring", stiffness: 520, damping: 32, mass: 0.6 };
const SETTLE: Transition = { type: "spring", stiffness: 460, damping: 38 };
/** Bars and fills: about 800 ms with a 1 to 2 % overshoot, enough to feel weight */
const FILL: Transition = { type: "spring", stiffness: 90, damping: 16, mass: 1 };
/** Odometer digits */
const ROLL: Transition = { type: "spring", stiffness: 140, damping: 22, mass: 1 };
/** Counters */
const COUNT: Transition = { type: "spring", stiffness: 90, damping: 20, mass: 1 };
const BREATHE: Transition = { duration: 2.6, repeat: Infinity, ease: "easeInOut" };

/** Still (live off): numbers and bars start at their value instead of growing on mount. */
const Still = createContext(false);

/** A number that springs from its last value (0 on mount) to `value`. */
function SpringNumber({ value, format }: { value: number; format: (n: number) => string }) {
  const reduce = useReducedMotionSafe();
  const still = useContext(Still);
  const mv = useMotionValue(still ? value : 0);
  useEffect(() => {
    // keeps the current velocity, so a value changing mid-count bends smoothly; reduced motion jumps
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
      <motion.span
        className="absolute inset-x-0 top-0 flex flex-col"
        initial={still ? false : { y: "0%" }}
        animate={{ y: `${-digit * 10}%` }}
        transition={{ ...ROLL, delay }}
      >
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

/** Re-plays its fade and lift when `id` changes (period switch), used for rows of text. */
function Swap({ id, children }: { id: string; children: ReactNode }) {
  return (
    <AnimatePresence mode="popLayout" initial={false}>
      <motion.span
        key={id}
        className="inline-block"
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

export type UsageFeature = { label: string; credits: number };

export type UsagePeriod = {
  value: string;
  label: string;
  /** Credits used in the period */
  used: number;
  /** Split by feature, largest first. Up to 4 get their own shade. */
  features: UsageFeature[];
  /** Credits per day. null marks days still to come. */
  days: (number | null)[];
  /** Index of today in days, highlighted. Omit for a past period. */
  today?: number;
};

export type UsageQuota = {
  label: string;
  /** Value as shown, e.g. "64 of 80" */
  value: string;
  used?: number;
  /** Omit for unlimited: the track stays empty */
  limit?: number;
};

export type UsageMeterProps = {
  title?: string;
  subtitle?: string;
  /** Credit limit of the plan */
  limit?: number;
  unit?: string;
  periods?: UsagePeriod[];
  defaultPeriod?: string;
  onPeriodChange?: (period: string) => void;
  quotas?: UsageQuota[];
  /** Foot action. Turns primary at the limit. */
  actionLabel?: string;
  limitActionLabel?: string;
  /** Foot line at the limit */
  limitNote?: string;
  onAction?: () => void;
  /** Time runs: on arrival the bars grow and the numbers roll. false renders the meter still. Default true. */
  live?: boolean;
  /** Plays the period going on: credits land, today's bar grows, the meter nears the limit, then a new period starts. Stops at the first click or key. Default false. */
  autoplay?: boolean;
  /** Pace of the autoplay, 1 is real time. Default 1. */
  speed?: number;
  className?: string;
};

const thisMonth = [180, 260, 220, 310, 360, 160, 120, 290, 340, 390, 330, 250, 310];

export const defaultUsagePeriods: UsagePeriod[] = [
  {
    value: "month",
    label: "This month",
    used: 7420,
    features: [
      { label: "Chat", credits: 3980 },
      { label: "Search", credits: 1640 },
      { label: "Image", credits: 1120 },
      { label: "API", credits: 680 },
    ],
    days: [...thisMonth, ...Array<null>(17).fill(null)],
    today: 12,
  },
  {
    value: "last",
    label: "Last month",
    used: 9180,
    features: [
      { label: "Chat", credits: 4870 },
      { label: "Search", credits: 2050 },
      { label: "Image", credits: 1410 },
      { label: "API", credits: 850 },
    ],
    days: [260, 310, 290, 340, 380, 170, 140, 300, 350, 330, 360, 410, 190, 150, 320, 370, 340, 390, 360, 200, 160, 310, 330, 300, 280, 240, 170, 130, 330, 360],
  },
  {
    value: "week",
    label: "7 days",
    used: 2140,
    features: [
      { label: "Chat", credits: 1150 },
      { label: "Search", credits: 470 },
      { label: "Image", credits: 320 },
      { label: "API", credits: 200 },
    ],
    days: [120, 290, 340, 390, 330, 250, 310],
    today: 6,
  },
];

export const defaultUsageQuotas: UsageQuota[] = [
  { label: "Seats", value: "64 of 80", used: 64, limit: 80 },
  { label: "Storage", value: "3.2 of 5 GB", used: 3.2, limit: 5 },
  { label: "Projects", value: "12, unlimited" },
];

// Shades of the one series colour, then a neutral for the rest; near the limit, shades of warning
const shades = ["bg-blue", "bg-blue/55", "bg-blue/28", "bg-border-strong"];
const warningShades = ["bg-warning", "bg-warning/55", "bg-warning/28", "bg-border-strong"];

const fmt = (n: number) => n.toLocaleString("en-US");

/** Deterministic noise in [0, 1) */
const noise = (n: number) => {
  const v = Math.sin(n * 12.9898 + 78.233) * 43758.5453;
  return v - Math.floor(v);
};

type Beat = { period: UsagePeriod; ms: number };

const TICK_MS = 1100;
/** Ticks per day: credits land a few times before the next day starts */
const PER_DAY = 2;

/**
 * The period the autoplay plays, beat by beat: from the period given, credits land on today and
 * split over the features, the day turns every few beats, up to the limit; a rest at the limit,
 * then a new period starts empty and fills again. Returns the first act and the loop after it.
 */
function buildBeats(start: UsagePeriod, limit: number) {
  const shares = start.features.map((f) => f.credits / Math.max(1, start.features.reduce((s, x) => s + x.credits, 0)));
  const known = start.days.filter((d): d is number => d != null);
  const dayLevel = known.length ? known.reduce((a, b) => a + b, 0) / known.length : limit / 30;

  function play(from: UsagePeriod, seed: number) {
    const beats: Beat[] = [];
    let used = from.used;
    let credits = from.features.map((f) => f.credits);
    const days = [...from.days];
    let today = from.today ?? 0;
    let inDay = 0;
    let dayTarget = Math.round(dayLevel * (0.8 + noise(seed) * 0.45));
    const snap = (ms: number) =>
      beats.push({ ms, period: { ...from, used, features: from.features.map((f, i) => ({ ...f, credits: credits[i] })), days: [...days], today } });
    snap(TICK_MS * 1.6);
    for (let k = 1; k < 400 && used < limit; k++) {
      // a quieter or busier slice of the day, never past the limit
      const add = Math.min(limit - used, Math.max(10, Math.round(((dayTarget / PER_DAY) * (0.7 + noise(seed + k * 3.1) * 0.6)) / 10) * 10));
      used += add;
      let left = add;
      credits = credits.map((c, i) => {
        const part = i === credits.length - 1 ? left : Math.round(add * shares[i] * (0.85 + noise(seed + k + i * 7.7) * 0.3));
        const take = Math.min(left, part);
        left -= take;
        return c + take;
      });
      days[today] = (days[today] ?? 0) + add;
      inDay++;
      snap(TICK_MS);
      if (used >= limit) break;
      if (inDay >= PER_DAY && today < days.length - 1) {
        today++;
        inDay = 0;
        days[today] = 0;
        dayTarget = Math.round(dayLevel * (0.75 + noise(seed + k * 5.3) * 0.5));
      }
    }
    // the rest at the limit: the pill, the upgrade
    beats[beats.length - 1].ms = TICK_MS * 4.5;
    return beats;
  }

  const first = play(start, 1);
  const empty: UsagePeriod = {
    ...start,
    used: 0,
    features: start.features.map((f) => ({ ...f, credits: 0 })),
    days: start.days.map((_, i) => (i === 0 ? 0 : null)),
    today: 0,
  };
  const loop = play(empty, 7);
  return { first, loop };
}

/** Counts beats while running, a timeout per beat, cleared when it stops. */
function useBeat(running: boolean, ms: (n: number) => number, speed: number) {
  const [n, setN] = useState(0);
  useEffect(() => {
    if (!running) return;
    const id = setTimeout(() => setN((k) => k + 1), ms(n) / speed);
    return () => clearTimeout(id);
  }, [n, running, ms, speed]);
  return n;
}

export function UsageMeter({
  title = "Northwind",
  subtitle = "Team plan, resets Dec 1",
  limit = 10000,
  unit = "credits",
  periods = defaultUsagePeriods,
  defaultPeriod,
  onPeriodChange,
  quotas = defaultUsageQuotas,
  actionLabel = "Manage plan",
  limitActionLabel = "Upgrade plan",
  limitNote = "No credits left until Dec 1",
  onAction,
  live = true,
  autoplay = false,
  speed = 1,
  className,
}: UsageMeterProps) {
  const [period, setPeriod] = useState(defaultPeriod ?? periods[0]?.value);
  const reduce = useReducedMotionSafe();
  const animated = live && !reduce;

  // Autoplay plays the period shown first, if it is a current one (it has a today)
  const startPeriod = periods.find((x) => x.value === (defaultPeriod ?? periods[0]?.value));
  const beats = useMemo(() => (startPeriod?.today !== undefined ? buildBeats(startPeriod, limit) : null), [startPeriod, limit]);
  const [takenOver, setTakenOver] = useState<UsagePeriod | null>(null);
  const playing = autoplay && animated && beats !== null && takenOver === null;
  const beatMs = useMemo(
    () => (n: number) => {
      if (!beats) return TICK_MS;
      return (n < beats.first.length ? beats.first[n] : beats.loop[(n - beats.first.length) % beats.loop.length]).ms;
    },
    [beats],
  );
  const beat = useBeat(playing, beatMs, speed);
  const streamed = playing && beats ? (beat < beats.first.length ? beats.first[beat] : beats.loop[(beat - beats.first.length) % beats.loop.length]).period : null;
  // the first click or key hands the meter back, kept where the autoplay was
  function takeOver() {
    if (streamed) setTakenOver(streamed);
  }
  const scripted = streamed ?? takenOver;
  const p = scripted && period === scripted.value ? scripted : (periods.find((x) => x.value === period) ?? periods[0]);
  const used = p?.used ?? 0;
  const atLimit = used >= limit;
  const pct = Math.min(100, Math.round((used / limit) * 100));
  // From 90 % the fill breathes softly: close to the limit, still counting
  const nearLimit = pct >= 90;
  const tones = nearLimit ? warningShades : shades;
  const total = p ? p.features.reduce((s, f) => s + f.credits, 0) : 0;
  // while playing, the day bars keep the scale of the period given, so a fresh period starts low
  const max = Math.max(1, ...(p?.days ?? []).map((d) => d ?? 0), ...(scripted ? (startPeriod?.days ?? []).map((d) => d ?? 0) : []));
  const todayCredits = p?.today !== undefined ? p.days[p.today] : null;

  // Day bars as SVG: 12 wide, 2 apart, up to 30 tall
  const barW = 12;
  const gap = 2;
  const h = 30;
  const n = p?.days.length ?? 0;
  const width = n * barW + Math.max(0, n - 1) * gap;

  return (
    <MotionConfig reducedMotion="user">
      <Still value={!animated}>
      <div className={cn("flex w-full max-w-[460px] flex-col rounded-xl bg-tray p-1", className)} onPointerDownCapture={takeOver} onKeyDownCapture={takeOver}>
        <div className="flex flex-col gap-3.5 rounded-lg bg-surface px-4 pt-3 pb-4 shadow-card">
          <div className="flex items-center justify-between gap-3">
            <div className="flex min-w-0 flex-col">
              <p className="truncate text-body font-medium text-ink">{title}</p>
              <p className="truncate text-small text-muted-foreground">{subtitle}</p>
            </div>
            {periods.length > 1 && (
              <SegmentedControl
                aria-label="Period"
                items={periods.map((x) => ({ value: x.value, label: x.label }))}
                value={period}
                onValueChange={(v) => {
                  setPeriod(v);
                  onPeriodChange?.(v);
                }}
                className="shrink-0 gap-0"
              />
            )}
          </div>

          <div className="flex flex-col gap-2">
            <div className="flex items-end gap-1.5">
              <p className="text-heading text-ink tabular-nums">
                <Roll text={fmt(used)} />
              </p>
              <p className="flex-1 pb-1 text-body text-muted-foreground">
                of {fmt(limit)} {unit}
              </p>
              <motion.div layout="position" transition={SETTLE} className="flex items-center gap-2 pb-1">
                <AnimatePresence initial={false} mode="popLayout">
                  {nearLimit && (
                    <motion.span
                      key={atLimit ? "limit" : "low"}
                      className="inline-flex"
                      initial={{ opacity: 0, scale: 0.9, filter: "blur(4px)" }}
                      animate={{ opacity: 1, scale: 1, filter: "blur(0px)" }}
                      exit={{ opacity: 0, scale: 0.94, filter: "blur(2px)", transition: { duration: 0.14 } }}
                      transition={{ ...POP, delay: 0.35 }}
                    >
                      {atLimit ? <Badge tone="danger">Limit reached</Badge> : <Badge tone="warning">Running low</Badge>}
                    </motion.span>
                  )}
                </AnimatePresence>
                <motion.p layout="position" transition={SETTLE} className="text-body font-medium text-ink tabular-nums">
                  <SpringNumber value={pct} format={(v) => `${v}%`} />
                </motion.p>
              </motion.div>
            </div>
            <div
              role="meter"
              aria-label={`${unit} used`}
              aria-valuemin={0}
              aria-valuemax={limit}
              aria-valuenow={used}
              className="flex h-2 gap-0.5 overflow-hidden rounded-full"
            >
              {p?.features.map((f, i) => (
                <motion.span
                  key={f.label}
                  title={`${f.label}: ${fmt(f.credits)}`}
                  className={cn("h-full transition-colors duration-500", tones[Math.min(i, tones.length - 1)])}
                  initial={live ? { width: "0%", opacity: 1 } : false}
                  animate={{
                    width: `${(f.credits / Math.max(limit, total)) * 100}%`,
                    opacity: nearLimit && !reduce ? [1, 0.72, 1] : 1,
                  }}
                  transition={{ width: animated ? { ...FILL, delay: i * 0.06 } : { duration: 0 }, opacity: nearLimit ? { ...BREATHE, delay: 1.2 } : { duration: 0.2 } }}
                />
              ))}
              {!atLimit && <span className="h-full flex-1 bg-border" />}
            </div>
          </div>

          <ul className="flex flex-col">
            {p?.features.map((f, i) => (
              <motion.li
                key={f.label}
                initial={live ? { opacity: 0, y: 6, filter: "blur(3px)" } : false}
                animate={{ opacity: 1, y: 0, filter: "blur(0px)" }}
                transition={{ ...SETTLE, delay: 0.08 + Math.min(i, 8) * 0.04 }}
                className="flex h-7 items-center gap-2.5"
              >
                <span aria-hidden className={cn("size-2 shrink-0 rounded-[2px] transition-colors duration-500", tones[Math.min(i, tones.length - 1)])} />
                <span className="min-w-0 flex-1 truncate text-body text-ink">{f.label}</span>
                <span className="text-body font-medium text-ink tabular-nums">
                  <SpringNumber value={f.credits} format={fmt} />
                </span>
                <span className="w-9 text-right text-small text-muted-foreground tabular-nums">
                  <SpringNumber value={total ? Math.round((f.credits / total) * 100) : 0} format={(v) => `${v}%`} />
                </span>
              </motion.li>
            ))}
          </ul>

          {p && n > 0 && (
            <div className="flex flex-col gap-1.5">
              <div className="flex justify-between text-small text-muted-foreground">
                <span>Per day</span>
                <Swap id={p.value}>
                  {todayCredits != null ? (
                    <>
                      Today, {fmt(todayCredits)} {unit}
                    </>
                  ) : (
                    <>
                      Peak, {fmt(max)} {unit}
                    </>
                  )}
                </Swap>
              </div>
              {/* keyed by period: on a switch the bars grow again from the baseline, left to right */}
              <svg key={p.value} viewBox={`0 0 ${width} ${h}`} preserveAspectRatio="none" className="h-[30px] w-full" role="img" aria-label={`${unit} per day`}>
                {p.days.map((d, i) => {
                  const bh = d == null ? 2 : Math.max(2, Math.round((d / max) * h));
                  const isToday = i === p.today;
                  const fill = d == null ? "fill-border" : isToday ? "fill-blue" : "fill-border-strong";
                  return (
                    <motion.rect
                      key={i}
                      x={i * (barW + gap)}
                      width={barW}
                      rx={1}
                      className={cn("transition-colors duration-300", fill)}
                      style={{ originY: 1 }}
                      // grows from the baseline on arrival; while time runs, today's bar rises as credits land
                      initial={live ? { scaleY: 0, opacity: 1, attrY: h - bh, height: bh } : false}
                      animate={{ scaleY: 1, attrY: h - bh, height: bh, opacity: isToday && d != null && !reduce ? [1, 0.55, 1] : 1 }}
                      transition={{
                        scaleY: { type: "spring", stiffness: 260, damping: 20, delay: 0.1 + Math.min(i, 30) * 0.018 },
                        attrY: FILL,
                        height: FILL,
                        opacity: isToday ? { ...BREATHE, delay: 1.4 } : { duration: 0 },
                      }}
                    >
                      <title>{d == null ? `Day ${i + 1}, to come` : `Day ${i + 1}: ${fmt(d)} ${unit}`}</title>
                    </motion.rect>
                  );
                })}
              </svg>
            </div>
          )}

          {quotas.length > 0 && (
            <div className="grid gap-4 border-t border-border pt-3.5" style={{ gridTemplateColumns: `repeat(${quotas.length}, minmax(0, 1fr))` }}>
              {quotas.map((q, i) => (
                <div key={q.label} className="flex flex-col gap-1.5">
                  <div className="flex flex-col">
                    <span className="text-small text-muted-foreground">{q.label}</span>
                    <span className="text-small font-medium text-ink">{q.value}</span>
                  </div>
                  <div className="h-1 overflow-hidden rounded-full bg-border">
                    {q.limit != null && q.used != null && (
                      <motion.div
                        className="h-full rounded-full bg-ink/70"
                        initial={live ? { width: "0%" } : false}
                        animate={{ width: `${Math.min(100, (q.used / q.limit) * 100)}%` }}
                        transition={animated ? { ...FILL, delay: 0.3 + i * 0.08 } : { duration: 0 }}
                      />
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
        <div className="flex h-9 items-center justify-between pt-1.5 pr-0.5 pb-0.5 pl-3">
          <p className="text-small text-muted-foreground tabular-nums">
            <Swap id={atLimit ? "limit" : "left"}>
              {atLimit ? (
                limitNote
              ) : (
                <>
                  <SpringNumber value={Math.max(0, limit - used)} format={fmt} /> {unit} left
                </>
              )}
            </Swap>
          </p>
          <Button variant={atLimit ? "primary" : "secondary"} onClick={onAction}>
            {atLimit ? limitActionLabel : actionLabel}
          </Button>
        </div>
      </div>
      </Still>
    </MotionConfig>
  );
}
