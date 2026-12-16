"use client";

import { useId, useState, useSyncExternalStore, type KeyboardEvent, type ReactNode } from "react";
import { AnimatePresence, LayoutGroup, MotionConfig, motion } from "motion/react";
import { cn } from "@/lib/utils";
import {
  ChartEmpty,
  ChartTooltip,
  FILL,
  GLIDE,
  SETTLE,
  chartFill,
  chartSwatch,
  formatChange,
  formatNumber,
  niceMax,
  useChartWidth,
  type ChartDatum,
  type ChartSeries,
  type ChartTooltipRow,
} from "@/components/joinery/chart-tooltip/chart-tooltip";
import { ChartLegend, useHiddenSeries } from "@/components/joinery/chart-legend/chart-legend";
import { Skeleton } from "@/components/joinery/skeleton/skeleton";
import { orderData, orderSeries } from "./bar-chart-data";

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

// Motion: bars grow out of the baseline one column after another on a weighted spring (rows
// grow from the left when horizontal). New data or a series switched off in the legend springs
// every bar to its new size while the axis labels crossfade to the new scale. Hovering glides a
// soft band from column to column, dims the others a little and opens the tooltip beside it.
// Reduced motion keeps fades only.

export type BarChartProps = {
  /** Heading on the tray */
  title?: ReactNode;
  /** Muted text on the right of the heading, e.g. "Last 7 days" */
  period?: ReactNode;
  /** Replaces the period, e.g. a SegmentedControl */
  action?: ReactNode;
  /** One entry per day or category, in order */
  data?: ChartDatum[];
  /** Bars per entry. Stacked, the first series sits at the bottom (or the left). */
  series?: ChartSeries[];
  /** vertical: columns over days. horizontal: one row per category, the total at the end. */
  orientation?: "vertical" | "horizontal";
  /** grouped: bars side by side. stacked: segments that add up. */
  layout?: "grouped" | "stacked";
  /** How tooltip, legend and row values read */
  format?: (n: number) => string;
  /** How the y axis reads. Default: `format`. */
  axisFormat?: (n: number) => string;
  /** Top of the value axis. Default: a round number above the highest bar. */
  max?: number;
  /** Plot height in px (vertical) */
  height?: number;
  /** Entry shown highlighted with its tooltip at first render, as if hovered */
  defaultActive?: number;
  /** Show the legend on the tray. Default: when there are several series. */
  legend?: boolean;
  /** Skeleton while the data loads */
  loading?: boolean;
  /** Shown over the plot when there is no data */
  emptyTitle?: ReactNode;
  emptyDescription?: ReactNode;
  /** Time runs: on arrival the bars grow in. false renders the chart still. Default true. */
  live?: boolean;
  className?: string;
};

const INSET = 8;
const LOADING_BARS = [0.45, 0.6, 0.5, 0.72, 0.8, 0.66, 0.86];

/** Values per day or category, grouped or stacked, vertical or horizontal, with a tooltip and a legend. */
export function BarChart({
  title = "Orders",
  period = "Last 7 days",
  action,
  data = orderData,
  series = orderSeries,
  orientation = "vertical",
  layout = "stacked",
  format = formatNumber,
  axisFormat,
  max,
  height = 160,
  defaultActive,
  legend,
  loading = false,
  emptyTitle,
  emptyDescription,
  live = true,
  className,
}: BarChartProps) {
  const id = useId();
  const reduce = useReducedMotionSafe();
  const animated = live && !reduce;
  const [plotRef, width] = useChartWidth<HTMLDivElement>();
  const [active, setActive] = useState<number | null>(defaultActive ?? null);
  const [hidden, toggle] = useHiddenSeries(series.map((s) => s.key));
  const fmtAxis = axisFormat ?? format;
  const stacked = layout === "stacked";

  const count = data.length;
  const visible = series.filter((s) => !hidden.includes(s.key));
  const value = (d: ChartDatum, key: string) => d.values[key] ?? 0;
  const total = (d: ChartDatum) => visible.reduce((sum, s) => sum + value(d, s.key), 0);
  const empty = !loading && (count === 0 || data.every((d) => series.every((s) => !value(d, s.key))));
  const highest = Math.max(0, ...data.map((d) => (stacked ? total(d) : Math.max(0, ...visible.map((s) => value(d, s.key))))));
  const top = max ?? niceMax(highest);
  const at = active !== null && active < count && !empty && !loading ? active : null;
  const datum = at !== null ? data[at] : null;
  const showLegend = legend ?? series.length > 1;

  const rows: ChartTooltipRow[] = datum
    ? visible.map((s) => ({
        key: s.key,
        name: s.name,
        color: s.color,
        value: format(value(datum, s.key)),
        change: formatChange(value(datum, s.key), datum.previous?.[s.key]) ?? undefined,
      }))
    : [];
  const footer = datum && stacked && visible.length > 1 ? { name: "Total", value: format(total(datum)) } : undefined;

  function onKeyDown(e: KeyboardEvent) {
    const next = orientation === "vertical" ? ["ArrowRight", "ArrowLeft"] : ["ArrowDown", "ArrowUp"];
    if (next.includes(e.key)) {
      e.preventDefault();
      const step = e.key === next[0] ? 1 : -1;
      setActive((a) => Math.max(0, Math.min(count - 1, (a ?? (step > 0 ? -1 : count)) + step)));
    } else if (e.key === "Escape") setActive(null);
  }

  const plotProps = {
    role: "img",
    tabIndex: empty || loading ? -1 : 0,
    "aria-labelledby": `${id}-title`,
    "aria-describedby": `${id}-summary`,
    "aria-busy": loading || undefined,
    onFocus: () => setActive((a) => a ?? 0),
    onBlur: () => setActive(null),
    onKeyDown,
  } as const;

  /* Vertical: columns over days */
  const inner = height - INSET * 2;
  const base = INSET + inner;
  const col = count ? width / count : 0;
  const k = Math.max(1, visible.length);
  const barW = stacked ? Math.max(4, Math.min(28, col * 0.5)) : Math.max(3, Math.min(14, (col * 0.66 - (k - 1) * 2) / k));
  const groupW = stacked ? barW : k * barW + (k - 1) * 2;
  const h = (v: number) => (Math.min(Math.max(v, 0), top) / top) * inner;
  const yLabels = empty || loading ? [] : [top, top / 2, 0];
  const longest = yLabels.reduce((a, v) => (fmtAxis(v).length > a.length ? fmtAxis(v) : a), "");
  const ticks = count <= 8 ? data.map((_, i) => i) : [0, Math.floor((count - 1) / 2), count - 1];

  const vertical = (
    <div className="grid grid-cols-[auto_minmax(0,1fr)] gap-x-3 gap-y-2">
      <div className={cn("text-small relative text-right text-muted-foreground tabular-nums", loading && "w-7")} style={{ height }} aria-hidden>
        {loading ? (
          [0, 0.5, 1].map((f) => <Skeleton key={f} className="absolute right-0 h-2.5 w-7 -translate-y-1/2" style={{ top: INSET + inner * f }} />)
        ) : (
          <>
            <span className="invisible block h-0 overflow-hidden">{longest || "0"}</span>
            {yLabels.map((v, i) => (
              <AnimatePresence key={i} initial={false} mode="popLayout">
                <motion.span
                  key={fmtAxis(v)}
                  initial={{ opacity: 0, y: 5, filter: "blur(2px)" }}
                  animate={{ opacity: 1, y: 0, filter: "blur(0px)" }}
                  exit={{ opacity: 0, y: -5, filter: "blur(2px)", transition: { duration: 0.15 } }}
                  transition={SETTLE}
                  className="absolute right-0 -translate-y-1/2 whitespace-nowrap"
                  style={{ top: INSET + (inner * i) / 2 }}
                >
                  {fmtAxis(v)}
                </motion.span>
              </AnimatePresence>
            ))}
          </>
        )}
      </div>

      <div
        ref={plotRef}
        {...plotProps}
        onMouseMove={(e) => {
          if (empty || loading || !count) return;
          const r = e.currentTarget.getBoundingClientRect();
          setActive(Math.max(0, Math.min(count - 1, Math.floor(((e.clientX - r.left) / r.width) * count))));
        }}
        onMouseLeave={() => setActive(null)}
        className="relative min-w-0 rounded-sm outline-none focus-visible:ring-2 focus-visible:ring-focus"
        style={{ height }}
      >
        {/* the band glides from column to column */}
        <AnimatePresence>
          {at !== null ? (
            <motion.span
              aria-hidden
              className="pointer-events-none absolute left-0 rounded-md bg-subtle"
              style={{ top: INSET - 4, height: inner + 4, width: Math.max(groupW + 12, Math.min(col - 4, groupW + 20)) }}
              initial={{ opacity: 0, x: at * col + col / 2 - Math.max(groupW + 12, Math.min(col - 4, groupW + 20)) / 2 }}
              animate={{ opacity: 1, x: at * col + col / 2 - Math.max(groupW + 12, Math.min(col - 4, groupW + 20)) / 2 }}
              exit={{ opacity: 0, transition: { duration: 0.12 } }}
              transition={{ x: GLIDE, opacity: { duration: 0.15 } }}
            />
          ) : null}
        </AnimatePresence>

        <svg className="absolute inset-0 size-full overflow-visible" aria-hidden>
          {[0, 0.5, 1].map((f) => (
            <line key={f} x1="0" x2="100%" y1={INSET + inner * f} y2={INSET + inner * f} className={f === 1 ? "stroke-border-strong" : "stroke-border"} strokeWidth="1" shapeRendering="crispEdges" />
          ))}
          {loading && width
            ? LOADING_BARS.map((f, i) => {
                const lw = width / LOADING_BARS.length;
                const bw = Math.min(28, lw * 0.5);
                return (
                  <motion.rect
                    key={i}
                    x={i * lw + (lw - bw) / 2}
                    width={bw}
                    y={base - inner * f}
                    height={inner * f}
                    rx={2}
                    className="fill-border"
                    initial={{ opacity: 0 }}
                    animate={{ opacity: reduce ? 1 : [1, 0.55, 1] }}
                    transition={reduce ? { duration: 0.3 } : { duration: 1.8, repeat: Infinity, ease: "easeInOut", delay: 0.3 }}
                  />
                );
              })
            : null}
          {width && !empty && !loading
            ? data.map((d, i) => {
                let acc = 0;
                let slot = 0;
                const left = i * col + (col - groupW) / 2;
                return (
                  <motion.g key={d.label} initial={false} animate={{ opacity: at !== null && at !== i ? 0.7 : 1 }} transition={{ duration: 0.2, ease: "easeOut" }}>
                    {series.map((s) => {
                      const off = hidden.includes(s.key);
                      const v = off ? 0 : value(d, s.key);
                      let x: number;
                      let y: number;
                      let bh: number;
                      if (stacked) {
                        x = left;
                        bh = h(v);
                        y = base - h(acc) - bh;
                        acc += v;
                        // a 1 px gap between segments, as in the breakdown chart
                        if (v) {
                          bh = Math.max(bh - (acc > v ? 1 : 0), 1);
                        }
                      } else {
                        x = left + (off ? slot : slot++) * (barW + 2);
                        bh = h(v);
                        y = base - bh;
                      }
                      return (
                        <motion.rect
                          key={s.key}
                          width={barW}
                          rx={2}
                          className={chartFill[s.color]}
                          initial={live ? { attrX: x, attrY: base, height: 0, opacity: off ? 0 : 1 } : false}
                          animate={{ attrX: x, attrY: y, height: bh, opacity: off ? 0 : 1 }}
                          transition={{
                            attrX: GLIDE,
                            attrY: animated ? { ...FILL, delay: Math.min(i, 12) * 0.035 } : { duration: 0 },
                            height: animated ? { ...FILL, delay: Math.min(i, 12) * 0.035 } : { duration: 0 },
                            opacity: { duration: 0.2 },
                          }}
                        />
                      );
                    })}
                  </motion.g>
                );
              })
            : null}
        </svg>

        {empty ? <ChartEmpty title={emptyTitle} description={emptyDescription} /> : null}
        <ChartTooltip open={at !== null} x={at !== null ? at * col + col / 2 + groupW / 2 : 0} flip={at !== null && (at + 0.5) / count > 0.55} gap={at !== null && (at + 0.5) / count > 0.55 ? 12 + groupW : 12} title={datum?.label} rows={rows} footer={footer} />
      </div>

      <span aria-hidden />
      <div className="text-small relative h-4 text-muted-foreground" aria-hidden>
        {loading
          ? LOADING_BARS.map((_, i) => <Skeleton key={i} className="absolute top-1 h-2.5 w-8 -translate-x-1/2" style={{ left: `${((i + 0.5) / LOADING_BARS.length) * 100}%` }} />)
          : empty
            ? null
            : ticks.map((i) => (
                <motion.span
                  key={`${i}-${data[i].label}`}
                  initial={live ? { opacity: 0, y: 2 } : false}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ ...SETTLE, delay: animated ? Math.min(i, 12) * 0.035 : 0 }}
                  className={cn("absolute top-0 -translate-x-1/2 truncate text-center whitespace-nowrap transition-colors duration-150", at === i && "text-ink")}
                  style={{ left: `${((i + 0.5) / count) * 100}%`, maxWidth: `${100 / Math.max(1, ticks.length)}%` }}
                >
                  {data[i].label}
                </motion.span>
              ))}
      </div>
    </div>
  );

  /* Horizontal: one row per category, its total at the end */
  const groupId = useId();
  const ROW = 32;
  const LABEL_W = 112;
  const VALUE_W = 48;
  const GAP = 12;
  const track = Math.max(0, width - LABEL_W - VALUE_W - GAP * 2);
  const hTop = max ?? (highest || 1);
  const frac = (v: number) => Math.min(Math.max(v, 0), hTop) / hTop;
  const endOf = (d: ChartDatum) => (stacked ? frac(total(d)) : Math.max(0, ...visible.map((s) => frac(value(d, s.key)))));

  const horizontal = (
    <div
      ref={plotRef}
      {...plotProps}
      onMouseLeave={() => setActive(null)}
      className="relative rounded-sm outline-none focus-visible:ring-2 focus-visible:ring-focus"
      style={{ minHeight: empty ? height : undefined }}
    >
      {loading ? (
        <div className="flex flex-col" aria-hidden>
          {[0.9, 0.72, 0.5, 0.38, 0.24].map((f, i) => (
            <div key={i} className="flex h-8 items-center gap-3">
              <Skeleton className="h-2.5 w-28" style={{ width: LABEL_W * 0.7 }} />
              <div className="min-w-0 flex-1">
                <Skeleton className="h-3 rounded-xs" style={{ width: `${f * 100}%` }} />
              </div>
              <Skeleton className="h-2.5 w-10" />
            </div>
          ))}
        </div>
      ) : empty ? (
        <ChartEmpty title={emptyTitle} description={emptyDescription} />
      ) : (
        <LayoutGroup id={groupId}>
          <ul className="flex flex-col">
            {data.map((d, i) => {
              return (
                <li key={d.label} className="relative flex items-center" style={{ height: ROW, gap: GAP }} onMouseEnter={() => setActive(i)}>
                  {at === i ? <motion.span layoutId="bar-row-highlight" transition={GLIDE} aria-hidden className="pointer-events-none absolute inset-y-0 -inset-x-1.5 rounded-md bg-subtle" /> : null}
                  <span className="text-body relative shrink-0 truncate text-ink" style={{ width: LABEL_W }}>
                    {d.label}
                  </span>
                  <span className={cn("relative flex min-w-0 flex-1 flex-col justify-center", stacked ? "h-3" : "gap-px")} aria-hidden>
                    {stacked ? (
                      <span className="flex h-3 w-full gap-px">
                        {series.map((s) => {
                          const off = hidden.includes(s.key);
                          const v = off ? 0 : value(d, s.key);
                          return (
                            <motion.span
                              key={s.key}
                              className={cn("block h-full shrink-0 rounded-xs", chartSwatch[s.color])}
                              initial={live ? { width: "0%" } : false}
                              animate={{ width: `${frac(v) * 100}%`, opacity: off ? 0 : 1 }}
                              transition={{ width: animated ? { ...FILL, delay: Math.min(i, 12) * 0.04 } : { duration: 0 }, opacity: { duration: 0.2 } }}
                            />
                          );
                        })}
                      </span>
                    ) : (
                      visible.map((s) => (
                        <motion.span
                          key={s.key}
                          className={cn("block rounded-xs", visible.length > 1 ? "h-2" : "h-3", chartSwatch[s.color])}
                          initial={live ? { width: "0%" } : false}
                          animate={{ width: `${frac(value(d, s.key)) * 100}%` }}
                          transition={animated ? { ...FILL, delay: Math.min(i, 12) * 0.04 } : { duration: 0 }}
                        />
                      ))
                    )}
                  </span>
                  <span className="text-small relative shrink-0 text-right font-medium text-ink tabular-nums" style={{ width: VALUE_W }}>
                    {format(stacked ? total(d) : visible.length === 1 ? value(d, visible[0].key) : Math.max(0, ...visible.map((s) => value(d, s.key))))}
                  </span>
                </li>
              );
            })}
          </ul>
        </LayoutGroup>
      )}
      <ChartTooltip open={at !== null} x={datum ? LABEL_W + GAP + endOf(datum) * track : 0} y={at !== null ? at * ROW + ROW - 2 : 0} flip={datum !== null && endOf(datum) > 0.6} title={datum?.label} rows={rows} footer={footer} />
    </div>
  );

  return (
    <MotionConfig reducedMotion="user">
      <div data-slot="bar-chart" className={cn("flex w-full max-w-140 flex-col rounded-xl bg-tray p-1", className)}>
        <div className="flex min-h-9 items-center justify-between gap-3 pt-1.5 pr-2.5 pb-2 pl-3">
          <h3 id={`${id}-title`} className="text-body font-medium text-ink">
            {title}
          </h3>
          {action ?? (period ? <span className="text-small text-muted-foreground">{period}</span> : null)}
        </div>

        <div className={cn("rounded-lg bg-surface shadow-card", orientation === "vertical" ? "px-4 pt-4 pb-3" : "px-4 py-2.5")}>
          {orientation === "vertical" ? vertical : horizontal}
          <p id={`${id}-summary`} className="sr-only">
            {loading ? "Loading" : empty ? "No data" : data.map((d) => `${d.label}: ${visible.map((s) => `${s.name} ${format(value(d, s.key))}`).join(", ")}`).join(". ")}
          </p>
        </div>

        {showLegend ? (
          loading ? (
            <div className="flex h-7 items-center gap-4 pr-2.5 pl-3" aria-hidden>
              {series.map((s) => (
                <Skeleton key={s.key} className="h-2.5 w-16" />
              ))}
            </div>
          ) : !empty ? (
            <ChartLegend
              className="pt-1 pr-2.5 pb-0.5 pl-1.5"
              items={series.map((s) => ({ key: s.key, name: s.name, color: s.color, value: format(data.reduce((sum, d) => sum + value(d, s.key), 0)) }))}
              hidden={hidden}
              onToggle={toggle}
            />
          ) : null
        ) : null}
      </div>
    </MotionConfig>
  );
}

export type { ChartColor, ChartDatum, ChartSeries } from "@/components/joinery/chart-tooltip/chart-tooltip";
