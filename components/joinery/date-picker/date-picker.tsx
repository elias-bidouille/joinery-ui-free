"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import { Popover as PopoverPrimitive } from "radix-ui";
import { AnimatePresence, MotionConfig, motion, type Transition } from "motion/react";
import { CalendarDays, ChevronDown } from "lucide-react";
import { cn } from "@/lib/utils";
import { Field } from "@/components/joinery/field/field";
import { controlClassName } from "@/components/joinery/input/input";
import { Calendar } from "./calendar";

export { Calendar, CalendarMonth, CalendarNavButton } from "./calendar";
export type { CalendarProps, CalendarMonthProps, CalendarRange } from "./calendar";

// Motion: the month springs out of the field (scale, lift, a blur that clears). Picking a day lets
// the ink pill land on it before the calendar closes, and the field's text rolls to the new date.
// Closing is a quick CSS fade so Radix can unmount. Reduced motion keeps fades only.
const POP: Transition = { type: "spring", stiffness: 520, damping: 34, mass: 0.65 };
const ROLL: Transition = { type: "spring", stiffness: 520, damping: 38 };
/** Time the pill takes to land on the picked day before the calendar closes, in ms */
const LAND = 170;
const EXIT = "data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=closed]:zoom-out-[0.97] data-[state=closed]:duration-100";

const defaultFormat = new Intl.DateTimeFormat("en-US", { month: "short", day: "numeric", year: "numeric" });

export type DatePickerProps = {
  /** Label above the field. Pass "" with aria-label to hide it. */
  label?: ReactNode;
  /** Helper text under the field */
  hint?: ReactNode;
  /** Error message: replaces the hint and turns the field red */
  error?: ReactNode;
  /** The picked day (controlled) */
  value?: Date | null;
  /** The picked day at first render (uncontrolled) */
  defaultValue?: Date | null;
  /** Called with the picked day */
  onValueChange?: (date: Date) => void;
  /** Text shown while no day is picked */
  placeholder?: string;
  /** Today, shown in the info colour in the calendar. Defaults to the real today. */
  today?: Date;
  /** Days that cannot be picked */
  isDateDisabled?: (date: Date) => boolean;
  /** How the picked day reads in the field. Default "Nov 18, 2026". */
  formatDate?: (date: Date) => string;
  /** Opens the calendar at first render */
  defaultOpen?: boolean;
  disabled?: boolean;
  id?: string;
  "aria-label"?: string;
  className?: string;
};

type TriggerProps = {
  id?: string;
  disabled?: boolean;
  "aria-invalid"?: boolean;
  "aria-describedby"?: string;
  "aria-label"?: string;
  text: string;
  empty: boolean;
};

/** The Input-look button that opens the calendar. Field passes it id, aria-invalid and aria-describedby. */
function DatePickerTrigger({ text, empty, ...props }: TriggerProps) {
  return (
    <PopoverPrimitive.Trigger
      {...props}
      data-invalid={!!props["aria-invalid"]}
      data-disabled={!!props.disabled}
      className={
        "text-body " +
        cn(
          controlClassName,
          "group/trigger flex h-8 w-full items-center gap-2 pr-2 pl-2.5 text-left outline-none disabled:cursor-not-allowed",
          "data-[state=open]:outline-2 data-[state=open]:outline-focus",
        )
      }
    >
      <CalendarDays aria-hidden className="size-4 shrink-0 text-muted-foreground" />
      <span className={cn("relative min-w-0 flex-1 truncate", empty && "text-placeholder")}>
        <AnimatePresence initial={false} mode="popLayout">
          <motion.span
            key={text}
            initial={{ opacity: 0, y: 6, filter: "blur(2px)" }}
            animate={{ opacity: 1, y: 0, filter: "blur(0px)" }}
            exit={{ opacity: 0, y: -6, filter: "blur(2px)", transition: { duration: 0.14, ease: "easeOut" } }}
            transition={ROLL}
            className="block truncate"
          >
            {text}
          </motion.span>
        </AnimatePresence>
      </span>
      <ChevronDown aria-hidden className="size-4 shrink-0 text-muted-foreground transition-transform duration-200 ease-[cubic-bezier(0.22,1,0.36,1)] group-data-[state=open]/trigger:rotate-180 motion-reduce:transition-none" />
    </PopoverPrimitive.Trigger>
  );
}

/** One day: a field in the Input look that opens a month calendar under it. */
export function DatePicker({
  label = "Due date",
  hint,
  error,
  value,
  defaultValue = null,
  onValueChange,
  placeholder = "Pick a date",
  today,
  isDateDisabled,
  formatDate = (d) => defaultFormat.format(d),
  defaultOpen = false,
  disabled,
  id,
  "aria-label": ariaLabel,
  className,
}: DatePickerProps) {
  const [own, setOwn] = useState<Date | null>(defaultValue);
  const [open, setOpen] = useState(defaultOpen);
  const selected = value === undefined ? own : value;
  const closing = useRef<ReturnType<typeof setTimeout>>(undefined);
  useEffect(() => () => clearTimeout(closing.current), []);

  const trigger = (
    <DatePickerTrigger id={id} aria-label={ariaLabel} disabled={disabled} text={selected ? formatDate(selected) : placeholder} empty={!selected} />
  );

  return (
    <MotionConfig reducedMotion="user">
      <PopoverPrimitive.Root
        open={open}
        onOpenChange={(o) => {
          clearTimeout(closing.current);
          setOpen(o);
        }}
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
        <PopoverPrimitive.Portal>
          <PopoverPrimitive.Content
            align="start"
            sideOffset={6}
            onOpenAutoFocus={(e) => {
              // focus the picked day (or today) rather than the previous month button
              e.preventDefault();
              (e.currentTarget as HTMLElement).querySelector<HTMLElement>('[role="grid"] [tabindex="0"]')?.focus();
            }}
            asChild
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.95, y: -6, filter: "blur(5px)" }}
              animate={{ opacity: 1, scale: 1, y: 0, filter: "blur(0px)" }}
              transition={POP}
              className={cn("z-50 origin-(--radix-popover-content-transform-origin) outline-none will-change-transform", EXIT)}
            >
              <Calendar
                value={selected}
                today={today}
                isDateDisabled={isDateDisabled}
                className="shadow-popover"
                onValueChange={(d) => {
                  setOwn(d);
                  onValueChange?.(d);
                  clearTimeout(closing.current);
                  closing.current = setTimeout(() => setOpen(false), LAND);
                }}
              />
            </motion.div>
          </PopoverPrimitive.Content>
        </PopoverPrimitive.Portal>
      </PopoverPrimitive.Root>
    </MotionConfig>
  );
}
