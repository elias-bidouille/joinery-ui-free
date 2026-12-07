"use client";

import { useId, useState, type ReactNode } from "react";
import { Select as SelectPrimitive } from "radix-ui";
import { AnimatePresence, LayoutGroup, MotionConfig, motion, type Transition, type Variants } from "motion/react";
import { ChevronDown, Clock } from "lucide-react";
import { cn } from "@/lib/utils";
import { Field } from "@/components/joinery/field/field";
import { controlClassName } from "@/components/joinery/input/input";
import { selectContentClassName, selectItemClassName } from "@/components/joinery/select/select";

// Motion: the list springs out of the field (scale, lift, a blur that clears) and its rows
// ripple outwards from the picked time, the one you land on. The hover highlight glides from row
// to row, the check draws itself, the chevron turns on a spring, and a new time rolls into the
// field: up when it is later, down when it is earlier. Reduced motion keeps fades only.
const POP: Transition = { type: "spring", stiffness: 560, damping: 34, mass: 0.6 };
const GLIDE: Transition = { type: "spring", stiffness: 700, damping: 46, mass: 0.5 };
const SETTLE: Transition = { type: "spring", stiffness: 520, damping: 38 };
const TURN: Transition = { type: "spring", stiffness: 520, damping: 30, mass: 0.6 };

const panel: Variants = {
  closed: { opacity: 0, scale: 0.95, y: -4, filter: "blur(4px)" },
  open: { opacity: 1, scale: 1, y: 0, filter: "blur(0px)", transition: POP },
};
// Rows ripple out from the picked one: the delay grows with the distance to it (capped)
const row: Variants = {
  closed: { opacity: 0, y: -3 },
  open: (distance: number) => ({ opacity: 1, y: 0, transition: { type: "spring", stiffness: 500, damping: 36, delay: 0.03 + Math.min(distance, 6) * 0.025 } }),
};
const roll: Variants = {
  enter: (dir: number) => ({ opacity: 0, y: dir * 8, filter: "blur(2px)" }),
  rest: { opacity: 1, y: 0, filter: "blur(0px)", transition: SETTLE },
  exit: (dir: number) => ({ opacity: 0, y: dir * -8, filter: "blur(2px)", transition: { duration: 0.14, ease: "easeOut" } }),
};

/** A check drawn stroke by stroke on the picked row */
function DrawnCheck() {
  return (
    <svg viewBox="0 0 16 16" fill="none" className="size-4 text-ink" aria-hidden>
      <motion.path
        d="M3.5 8.5l3 3 6-7"
        stroke="currentColor"
        strokeWidth={1.6}
        strokeLinecap="round"
        strokeLinejoin="round"
        initial={{ pathLength: 0 }}
        animate={{ pathLength: 1 }}
        transition={{ type: "spring", stiffness: 300, damping: 26, delay: 0.08 }}
      />
    </svg>
  );
}

/** One time row: Radix focuses the highlighted row, so focus places the gliding highlight. */
function TimeRow({ value, label, distance, glideId }: { value: string; label: string; distance: number; glideId: string }) {
  const [on, setOn] = useState(false);
  return (
    <SelectPrimitive.Item asChild value={value}>
      <motion.div
        variants={row}
        custom={distance}
        onFocus={() => setOn(true)}
        onBlur={() => setOn(false)}
        className={"text-body " + cn(selectItemClassName, "isolate shrink-0 tabular-nums data-highlighted:bg-transparent")}
      >
        {on ? <motion.span layoutId={glideId} transition={GLIDE} aria-hidden className="absolute inset-0 -z-10 rounded-sm bg-subtle" /> : null}
        <SelectPrimitive.ItemText>{label}</SelectPrimitive.ItemText>
        <SelectPrimitive.ItemIndicator className="ml-auto flex size-4">
          <DrawnCheck />
        </SelectPrimitive.ItemIndicator>
      </motion.div>
    </SelectPrimitive.Item>
  );
}

export type TimeFormat = "24h" | "12h";

const toMinutes = (t: string) => {
  const [h, m] = t.split(":").map(Number);
  return h * 60 + m;
};
const pad = (n: number) => String(n).padStart(2, "0");

/** "09:30" in 24 h, or "9:30 AM" in 12 h. Values are always "HH:mm". */
export function formatTime(value: string, format: TimeFormat = "24h") {
  if (format === "24h") return value;
  const total = toMinutes(value);
  const h = Math.floor(total / 60);
  return `${h % 12 || 12}:${pad(total % 60)} ${h < 12 ? "AM" : "PM"}`;
}

/** Every step from min to max, as "HH:mm" values. */
export function timeSteps(min = "00:00", max = "23:45", step = 15) {
  const out: string[] = [];
  for (let t = toMinutes(min); t <= toMinutes(max); t += step) out.push(`${pad(Math.floor(t / 60))}:${pad(t % 60)}`);
  return out;
}

type TriggerProps = {
  id?: string;
  disabled?: boolean;
  "aria-invalid"?: boolean;
  "aria-describedby"?: string;
  "aria-label"?: string;
  placeholder: string;
};

/** The Input-look trigger with a clock icon. Field passes it id and aria attributes. */
function TimeTrigger({ placeholder, label, rollKey, dir, open, ...props }: TriggerProps & { label?: string; rollKey?: string; dir: number; open: boolean }) {
  return (
    <SelectPrimitive.Trigger
      {...props}
      data-invalid={!!props["aria-invalid"]}
      data-disabled={!!props.disabled}
      className={
        "text-body " +
        cn(
          controlClassName,
          "group/trigger flex h-8 w-full items-center gap-2 pr-2 pl-2.5 text-left tabular-nums outline-none data-placeholder:text-placeholder disabled:cursor-not-allowed",
          "data-[state=open]:outline-2 data-[state=open]:outline-offset-0 data-[state=open]:outline-focus",
        )
      }
    >
      <Clock aria-hidden className="size-4 shrink-0 text-muted-foreground" />
      <span className="relative min-w-0 flex-1 truncate">
        <SelectPrimitive.Value placeholder={placeholder}>
          {label ? (
            <AnimatePresence initial={false} mode="popLayout" custom={dir}>
              <motion.span key={rollKey} custom={dir} variants={roll} initial="enter" animate="rest" exit="exit" className="block truncate">
                {label}
              </motion.span>
            </AnimatePresence>
          ) : undefined}
        </SelectPrimitive.Value>
      </span>
      <SelectPrimitive.Icon asChild>
        <motion.span animate={{ rotate: open ? 180 : 0 }} transition={TURN} className="flex shrink-0">
          <ChevronDown aria-hidden className="size-3.5 text-muted-foreground" />
        </motion.span>
      </SelectPrimitive.Icon>
    </SelectPrimitive.Trigger>
  );
}

export type TimePickerProps = {
  /** Label above the field. Pass "" with aria-label to hide it. */
  label?: ReactNode;
  /** Helper text under the field */
  hint?: ReactNode;
  /** Error message: replaces the hint and turns the field red */
  error?: ReactNode;
  /** The picked time, "HH:mm" (controlled) */
  value?: string;
  /** The picked time at first render (uncontrolled) */
  defaultValue?: string;
  /** Called with the picked time, "HH:mm" */
  onValueChange?: (value: string) => void;
  /** Minutes between two choices */
  step?: number;
  /** First choice, "HH:mm" */
  min?: string;
  /** Last choice, "HH:mm" */
  max?: string;
  /** Own list of "HH:mm" values instead of min, max and step */
  options?: string[];
  /** How times read: "09:30" or "9:30 AM" */
  format?: TimeFormat;
  /** Text shown while no time is picked */
  placeholder?: string;
  /** Opens the list at first render */
  defaultOpen?: boolean;
  disabled?: boolean;
  id?: string;
  "aria-label"?: string;
  className?: string;
};

/** A time of day picked from a list of steps, in the Input look. Typing a digit jumps to the matching time. */
export function TimePicker({
  label = "Run at",
  hint,
  error,
  value,
  defaultValue,
  onValueChange,
  step = 15,
  min = "00:00",
  max = "23:45",
  options,
  format = "24h",
  placeholder = "Pick a time",
  defaultOpen,
  disabled,
  id,
  "aria-label": ariaLabel,
  className,
}: TimePickerProps) {
  const times = options ?? timeSteps(min, max, step);
  // Track value and open state so the field shows the time at first render, rolls it on change
  // and turns the chevron (Radix keeps both to itself)
  const [inner, setInner] = useState(defaultValue);
  const [open, setOpen] = useState(defaultOpen ?? false);
  const current = value ?? inner;
  const [shown, setShown] = useState(current);
  const [dir, setDir] = useState(1);
  if (shown !== current) {
    setShown(current);
    setDir(current && shown && current < shown ? -1 : 1);
  }
  const picked = current ? times.indexOf(current) : -1;
  const glideId = useId();
  const trigger = (
    <TimeTrigger
      id={id}
      aria-label={ariaLabel}
      disabled={disabled}
      placeholder={placeholder}
      label={current ? formatTime(current, format) : undefined}
      rollKey={current}
      dir={dir}
      open={open}
    />
  );

  return (
    <MotionConfig reducedMotion="user">
      <SelectPrimitive.Root
        value={value}
        defaultValue={defaultValue}
        onValueChange={(v) => {
          setInner(v);
          onValueChange?.(v);
        }}
        defaultOpen={defaultOpen}
        onOpenChange={setOpen}
        disabled={disabled}
      >
        <div className={cn("w-60", className)}>
          {label ? (
            <Field label={label} hint={hint} error={error} disabled={disabled} id={id}>
              {trigger}
            </Field>
          ) : (
            trigger
          )}
        </div>
        <SelectPrimitive.Portal>
          <SelectPrimitive.Content position="popper" sideOffset={6} asChild>
            <motion.div
              variants={panel}
              initial="closed"
              animate="open"
              className={cn(
                selectContentClassName,
                "max-h-[min(205px,var(--radix-select-content-available-height))] w-(--radix-select-trigger-width) origin-(--radix-select-content-transform-origin) will-change-transform",
              )}
            >
              <SelectPrimitive.Viewport className="flex flex-col gap-px">
                <LayoutGroup id={glideId}>
                  {times.map((t, i) => (
                    <TimeRow key={t} value={t} label={formatTime(t, format)} distance={picked < 0 ? i : Math.abs(i - picked)} glideId={`${glideId}-glide`} />
                  ))}
                </LayoutGroup>
              </SelectPrimitive.Viewport>
            </motion.div>
          </SelectPrimitive.Content>
        </SelectPrimitive.Portal>
      </SelectPrimitive.Root>
    </MotionConfig>
  );
}
