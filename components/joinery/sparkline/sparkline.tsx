"use client";

import { useId, useSyncExternalStore } from "react";
import { MotionConfig, motion } from "motion/react";
import { cn } from "@/lib/utils";
import { POP, SWEEP, chartStroke, chartSwatch, chartText, linearPath, smoothPath, type ChartColor } from "@/components/joinery/chart-tooltip/chart-tooltip";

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

// Motion: the line sweeps in from the left, then the last point pops in at its end; bars grow
// out of the baseline one after another. Reduced motion keeps fades only.

export type SparklineProps = {
  /** The values, oldest first */
  data?: number[];
  /** line: a tiny trend line. bar: one bar per value, the last one in full colour. */
  variant?: "line" | "bar";
  /** Palette token of the line or bars */
  color?: ChartColor;
  /** A soft gradient under the line */
  area?: boolean;
  /** Mark the last point (line) */
  showLast?: boolean;
  /** smooth: a curve that never overshoots. linear: straight segments. */
  curve?: "smooth" | "linear";
  /** Width in px, or any CSS width such as "100%" */
  width?: number | string;
  /** Height in px */
  height?: number;
  /** Read to screen readers, e.g. "Revenue, last 7 days, from $11k to $15.1k" */
  "aria-label"?: string;
  /** Time runs: on arrival the line sweeps in. false renders it still. Default true. */
  live?: boolean;
  className?: string;
};

/** A tiny trend line (or bars) for table cells and KPI tiles, with the last point marked. */
export function Sparkline({
  data = [11050, 12000, 12350, 13600, 14100, 14150, 15100],
  variant = "line",
  color = "blue",
  area = false,
  showLast = true,
  curve = "smooth",
  width = 96,
  height = 28,
  live = true,
  className,
  ...props
}: SparklineProps) {
  const gid = useId().replace(/[^a-zA-Z0-9_-]/g, "");
  const reduce = useReducedMotionSafe();
  const animated = live && !reduce;
  const n = data.length;
  // bars stand on zero; a line spans its own range, so the trend reads at any level
  const lo = variant === "bar" ? Math.min(0, ...data) : Math.min(...data);
  const hi = Math.max(...data, lo + 1);
  const label = props["aria-label"] ?? (n ? `Trend from ${data[0]} to ${data[n - 1]}` : "No data");

  if (variant === "bar") {
    return (
      <MotionConfig reducedMotion="user">
        <span data-slot="sparkline" role="img" aria-label={label} className={cn("inline-flex shrink-0 items-end gap-px", className)} style={{ width, height }}>
          {n ? (
            data.map((v, i) => (
              <motion.span
                key={i}
                aria-hidden
                className={cn("block min-w-0 flex-1 origin-bottom rounded-xs", chartSwatch[color], i < n - 1 && "opacity-35")}
                style={{ height: `${Math.max(6, ((v - lo) / (hi - lo)) * 100)}%` }}
                initial={live ? { scaleY: 0 } : false}
                animate={{ scaleY: 1 }}
                transition={{ ...POP, delay: animated ? Math.min(i, 20) * 0.025 : 0 }}
              />
            ))
          ) : (
            <span aria-hidden className="block h-px w-full bg-border" />
          )}
        </span>
      </MotionConfig>
    );
  }

  // 3 px inside top and bottom so the stroke and the last point are never cut
  const pad = 3;
  const pts = data.map((v, i) => ({ x: n <= 1 ? 500 : (i / (n - 1)) * 1000, y: pad + (1 - (v - lo) / (hi - lo)) * (height - pad * 2) }));
  const line = n ? (curve === "smooth" ? smoothPath(pts) : linearPath(pts)) : "";
  const last = pts[n - 1];

  return (
    <MotionConfig reducedMotion="user">
      <span data-slot="sparkline" role="img" aria-label={label} className={cn("relative inline-block shrink-0", className)} style={{ width, height }}>
        {n ? (
          <>
            <motion.svg
              aria-hidden
              viewBox={`0 0 1000 ${height}`}
              preserveAspectRatio="none"
              className="absolute inset-0 size-full overflow-visible"
              initial={live ? { clipPath: "inset(-4px 100% -4px -4px)" } : false}
              animate={{ clipPath: "inset(-4px -4px -4px -4px)" }}
              transition={animated ? SWEEP : { duration: 0 }}
            >
              {area ? (
                <>
                  <defs>
                    <linearGradient id={`${gid}-fill`} x1="0" y1="0" x2="0" y2="1" className={chartText[color]}>
                      <stop offset="0%" stopColor="currentColor" stopOpacity={0.22} />
                      <stop offset="100%" stopColor="currentColor" stopOpacity={0} />
                    </linearGradient>
                  </defs>
                  <path d={`${line} L1000 ${height} L0 ${height} Z`} fill={`url(#${gid}-fill)`} />
                </>
              ) : null}
              <path d={line} fill="none" className={chartStroke[color]} strokeWidth={1.5} vectorEffect="non-scaling-stroke" strokeLinejoin="round" strokeLinecap="round" />
            </motion.svg>
            {showLast && last ? (
              <motion.span
                aria-hidden
                className={cn("absolute size-1.5 -translate-x-1/2 -translate-y-1/2 rounded-full ring-2 ring-surface", chartSwatch[color])}
                style={{ left: `${last.x / 10}%`, top: last.y }}
                initial={live ? { scale: 0, opacity: 0 } : false}
                animate={{ scale: 1, opacity: 1 }}
                transition={{ ...POP, delay: animated ? 0.75 : 0 }}
              />
            ) : null}
          </>
        ) : (
          <span aria-hidden className="absolute inset-x-0 top-1/2 block h-px bg-border" />
        )}
      </span>
    </MotionConfig>
  );
}
