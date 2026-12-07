"use client";

import { useId, useState, type ComponentProps, type ReactNode } from "react";
import { Slider as SliderPrimitive } from "radix-ui";
import { cn } from "@/lib/utils";

// Motion: kept in CSS so dragging stays one-to-one with the pointer. The thumb grows a little while
// pressed and its edge darkens on hover; the focus ring draws in like the other controls. Reduced
// motion drops the grow.

export type SliderMark = { value: number; label: ReactNode };

export type SliderProps = Omit<ComponentProps<typeof SliderPrimitive.Root>, "children"> & {
  /** Label above the track, on the left */
  label?: ReactNode;
  /** Shows the value (or the range) above the track, on the right */
  showValue?: boolean;
  /** Formats a value for the label and the thumbs' aria-valuetext, e.g. v => `$${v}` */
  format?: (value: number) => string;
  /** Labels under the track at given values */
  marks?: SliderMark[];
  /** Accessible names of the thumbs, in order (default: the label, or "Minimum" and "Maximum") */
  thumbLabels?: string[];
};

const THUMB = 16;

/** Where a value sits along the track: Radix keeps the thumb inside the ends, so do the marks. */
function position(value: number, min: number, max: number) {
  const pct = ((value - min) / (max - min)) * 100;
  return `calc(${pct}% + ${THUMB / 2 - (pct / 100) * THUMB}px)`;
}

/** Pick a value or a range on a track, with steps, marks and the value beside the label. */
export function Slider({
  label,
  showValue = true,
  format = (v) => String(v),
  marks,
  thumbLabels,
  value,
  defaultValue,
  onValueChange,
  min = 0,
  max = 100,
  step = 1,
  disabled,
  className,
  id,
  ...props
}: SliderProps) {
  const autoId = useId();
  const labelId = `${autoId}-label`;
  const [inner, setInner] = useState(defaultValue ?? [min]);
  const values = value ?? inner;
  const range = values.length > 1;
  const text = range ? `${format(values[0])} to ${format(values[values.length - 1])}` : format(values[0]);
  const names = thumbLabels ?? (range ? ["Minimum", "Maximum"] : typeof label === "string" ? [label] : []);

  return (
    <div data-slot="slider" className={cn("flex w-full flex-col gap-2", disabled && "opacity-50", className)}>
      {label || showValue ? (
        <div className="flex items-center justify-between gap-3">
          {label ? (
            <span id={labelId} className="text-body font-medium text-ink">
              {label}
            </span>
          ) : (
            <span />
          )}
          {showValue ? <span className="text-body shrink-0 text-muted-foreground tabular-nums">{text}</span> : null}
        </div>
      ) : null}
      <SliderPrimitive.Root
        id={id}
        value={value}
        defaultValue={defaultValue}
        onValueChange={(v) => {
          setInner(v);
          onValueChange?.(v);
        }}
        min={min}
        max={max}
        step={step}
        disabled={disabled}
        aria-labelledby={label ? labelId : undefined}
        className="relative flex h-4 w-full touch-none items-center select-none data-disabled:cursor-not-allowed"
        {...props}
      >
        <SliderPrimitive.Track className="relative h-1 grow overflow-hidden rounded-full bg-border">
          <SliderPrimitive.Range className="absolute h-full rounded-full bg-primary" />
        </SliderPrimitive.Track>
        {values.map((v, i) => (
          <SliderPrimitive.Thumb
            key={i}
            aria-label={names[i]}
            aria-valuetext={format(v)}
            className={
              "block size-4 cursor-grab rounded-full border border-border-strong bg-surface shadow-card outline-none transition-[scale,box-shadow,border-color] duration-150 ease-out " +
              "hover:border-muted-foreground focus-visible:ring-2 focus-visible:ring-focus active:scale-110 active:cursor-grabbing motion-reduce:transition-none motion-reduce:active:scale-100 " +
              "data-disabled:pointer-events-none"
            }
          />
        ))}
      </SliderPrimitive.Root>
      {marks?.length ? (
        <div aria-hidden className="relative h-4">
          {marks.map((m) => (
            <span
              key={m.value}
              className={cn("text-small absolute top-0 whitespace-nowrap text-muted-foreground", m.value > min && m.value < max && "-translate-x-1/2")}
              // the end labels line up with the ends of the track, the others centre on their value
              style={m.value <= min ? { left: 0 } : m.value >= max ? { right: 0 } : { left: position(m.value, min, max) }}
            >
              {m.label}
            </span>
          ))}
        </div>
      ) : null}
    </div>
  );
}
