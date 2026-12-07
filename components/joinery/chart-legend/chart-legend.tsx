"use client";

import { useId, useState, type ReactNode } from "react";
import { LayoutGroup, MotionConfig, motion } from "motion/react";
import { cn } from "@/lib/utils";
import { ChartSwatch, GLIDE, POP, SETTLE, type ChartColor } from "@/components/joinery/chart-tooltip/chart-tooltip";

// Motion: an entry pressed off shrinks its swatch and greys its name, pressed on it springs
// back. In the list layout one soft highlight glides from row to row under the pointer, the
// hovered swatch grows a little. Reduced motion keeps fades only.

export type ChartLegendItem = {
  key: string;
  name: ReactNode;
  color: ChartColor;
  /** The series total, already formatted, e.g. "$34.4k" */
  value?: ReactNode;
  /** Its share of the whole, already formatted, e.g. "35%". List layout only. */
  share?: ReactNode;
  /** A comparison entry: dashed swatch */
  dashed?: boolean;
};

export type ChartLegendProps = {
  items: ChartLegendItem[];
  /** Keys of the series switched off */
  hidden?: string[];
  /** Called with the key of the entry pressed. Leave empty for a legend that only reads. */
  onToggle?: (key: string) => void;
  /** Called with the key under the pointer or focus, null when it leaves */
  onHighlight?: (key: string | null) => void;
  /** Key highlighted from the chart, e.g. the hovered donut segment */
  highlighted?: string | null;
  /** inline: a wrapping row of entries under the chart. list: one row per entry with value and share. */
  layout?: "inline" | "list";
  "aria-label"?: string;
  className?: string;
};

/**
 * Hidden series of a chart, with a toggle that keeps at least one series on.
 * `const [hidden, toggle] = useHiddenSeries(series.map((s) => s.key))`
 */
export function useHiddenSeries(keys: string[], initial: string[] = []) {
  const [hidden, setHidden] = useState<string[]>(initial);
  function toggle(key: string) {
    setHidden((list) => {
      if (list.includes(key)) return list.filter((k) => k !== key);
      return keys.filter((k) => !list.includes(k)).length > 1 ? [...list, key] : list;
    });
  }
  return [hidden.filter((k) => keys.includes(k)), toggle] as const;
}

/** The legend of the charts: series you can hide, with their colour and total. */
export function ChartLegend({ items, hidden = [], onToggle, onHighlight, highlighted = null, layout = "inline", className, ...props }: ChartLegendProps) {
  const groupId = useId();
  const [hover, setHover] = useState<string | null>(null);
  const active = hover ?? highlighted;

  function enter(key: string | null) {
    setHover(key);
    onHighlight?.(key);
  }

  if (layout === "list") {
    return (
      <MotionConfig reducedMotion="user">
        <LayoutGroup id={groupId}>
          <ul aria-label={props["aria-label"] ?? "Legend"} className={cn("flex flex-col", className)} onMouseLeave={() => enter(null)}>
            {items.map((item, i) => {
              const off = hidden.includes(item.key);
              const content = (
                <>
                  {active === item.key ? (
                    <motion.span layoutId="chart-legend-highlight" transition={GLIDE} aria-hidden className="pointer-events-none absolute inset-y-0 -inset-x-1.5 rounded-md bg-subtle" />
                  ) : null}
                  <motion.span className="relative flex" animate={{ scale: off ? 0.5 : active === item.key ? 1.25 : 1, opacity: off ? 0.35 : 1 }} transition={POP}>
                    <ChartSwatch color={item.color} dashed={item.dashed} />
                  </motion.span>
                  <span className={cn("text-body relative min-w-0 flex-1 truncate text-left transition-colors duration-150", off ? "text-placeholder" : "text-ink")}>{item.name}</span>
                  {item.value !== undefined ? (
                    <span className={cn("text-body relative font-medium tabular-nums transition-colors duration-150", off ? "text-placeholder" : "text-ink")}>{item.value}</span>
                  ) : null}
                  {item.share !== undefined ? <span className="text-small relative w-9 shrink-0 text-right text-muted-foreground tabular-nums">{item.share}</span> : null}
                </>
              );
              return (
                <motion.li
                  key={item.key}
                  initial={{ opacity: 0, y: 4 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ ...SETTLE, delay: Math.min(i, 8) * 0.04 }}
                  onMouseEnter={() => enter(item.key)}
                >
                  {onToggle ? (
                    <button
                      type="button"
                      aria-pressed={!off}
                      onClick={() => onToggle(item.key)}
                      onFocus={() => enter(item.key)}
                      onBlur={() => enter(null)}
                      className="relative flex h-7 w-full items-center gap-2.5 rounded-md outline-none focus-visible:ring-2 focus-visible:ring-focus"
                    >
                      {content}
                    </button>
                  ) : (
                    <div className="relative flex h-7 items-center gap-2.5">{content}</div>
                  )}
                </motion.li>
              );
            })}
          </ul>
        </LayoutGroup>
      </MotionConfig>
    );
  }

  return (
    <MotionConfig reducedMotion="user">
      <ul aria-label={props["aria-label"] ?? "Legend"} className={cn("flex flex-wrap items-center gap-0.5", className)}>
        {items.map((item) => {
          const off = hidden.includes(item.key);
          const content = (
            <>
              <motion.span className="flex" initial={false} animate={{ scale: off ? 0.5 : 1, opacity: off ? 0.35 : 1 }} transition={POP}>
                <ChartSwatch color={item.color} dashed={item.dashed} />
              </motion.span>
              <span>{item.name}</span>
              {item.value !== undefined ? <span className={cn("font-medium tabular-nums transition-colors duration-150", off ? "text-placeholder" : "text-ink")}>{item.value}</span> : null}
            </>
          );
          return (
            <li key={item.key}>
              {onToggle ? (
                <motion.button
                  type="button"
                  aria-pressed={!off}
                  onClick={() => onToggle(item.key)}
                  onMouseEnter={() => onHighlight?.(item.key)}
                  onMouseLeave={() => onHighlight?.(null)}
                  onFocus={() => onHighlight?.(item.key)}
                  onBlur={() => onHighlight?.(null)}
                  whileTap={{ scale: 0.95 }}
                  transition={POP}
                  className={
                    "text-small " +
                    cn(
                      "flex h-6 items-center gap-1.5 rounded-sm px-1.5 text-muted-foreground outline-none transition-colors duration-150 hover:bg-subtle hover:text-ink focus-visible:ring-2 focus-visible:ring-focus",
                      off && "text-placeholder",
                      highlighted === item.key && "bg-subtle text-ink",
                    )
                  }
                >
                  {content}
                </motion.button>
              ) : (
                <span className="text-small flex h-6 items-center gap-1.5 px-1.5 text-muted-foreground">{content}</span>
              )}
            </li>
          );
        })}
      </ul>
    </MotionConfig>
  );
}
