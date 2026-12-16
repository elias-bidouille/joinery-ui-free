"use client";

import { useId, useState, type ComponentProps } from "react";
import { Select as SelectPrimitive } from "radix-ui";
import { AnimatePresence, LayoutGroup, MotionConfig, motion, type Transition, type Variants } from "motion/react";
import { ChevronDown } from "lucide-react";
import { cn } from "@/lib/utils";
import { controlClassName } from "@/components/joinery/input/input";

// Motion: the list springs out of the trigger (scale, lift and a blur that clears), rows cascade
// 25 ms apart, the highlight glides from row to row and the selected check draws itself. The
// chevron turns on a spring, and a new value rolls into the trigger from the side of the list it
// came from. Reduced motion keeps fades only.
const POP: Transition = { type: "spring", stiffness: 560, damping: 34, mass: 0.6 };
const GLIDE: Transition = { type: "spring", stiffness: 700, damping: 46, mass: 0.5 };
const SETTLE: Transition = { type: "spring", stiffness: 520, damping: 38 };
const TURN: Transition = { type: "spring", stiffness: 520, damping: 30, mass: 0.6 };

const list: Variants = {
  closed: { opacity: 0, scale: 0.95, y: -4, filter: "blur(4px)" },
  open: { opacity: 1, scale: 1, y: 0, filter: "blur(0px)", transition: { ...POP, staggerChildren: 0.025, delayChildren: 0.03 } },
};
// Disabled rows rest at half opacity (Motion's inline opacity would override data-disabled:opacity-50)
const row: Variants = {
  closed: { opacity: 0, y: -3 },
  open: (disabled?: boolean) => ({ opacity: disabled ? 0.5 : 1, y: 0, transition: { type: "spring", stiffness: 500, damping: 36 } }),
};
// Value roll in the trigger: dir 1 = the new option sits lower in the list, so it rises in
const roll: Variants = {
  enter: (dir: number) => ({ opacity: 0, y: dir * 8, filter: "blur(2px)" }),
  rest: { opacity: 1, y: 0, filter: "blur(0px)", transition: SETTLE },
  exit: (dir: number) => ({ opacity: 0, y: dir * -8, filter: "blur(2px)", transition: { duration: 0.14, ease: "easeOut" } }),
};

/** A check drawn stroke by stroke when the row is the selected one */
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

/** One option row: tracks Radix's highlight (it focuses the highlighted row) to place the glide. */
function SelectRow({ option, glideId }: { option: SelectOption; glideId: string }) {
  const [on, setOn] = useState(false);
  return (
    <SelectPrimitive.Item asChild value={option.value} disabled={option.disabled}>
      <motion.div
        variants={row}
        custom={option.disabled}
        onFocus={() => setOn(true)}
        onBlur={() => setOn(false)}
        className={"text-body " + cn(selectItemClassName, "isolate data-highlighted:bg-transparent")}
      >
        {on ? <motion.span layoutId={glideId} transition={GLIDE} aria-hidden className="absolute inset-0 -z-10 rounded-sm bg-subtle" /> : null}
        <SelectPrimitive.ItemText>{option.label}</SelectPrimitive.ItemText>
        <SelectPrimitive.ItemIndicator className="ml-auto flex size-4">
          <DrawnCheck />
        </SelectPrimitive.ItemIndicator>
      </motion.div>
    </SelectPrimitive.Item>
  );
}

export type SelectOption = {
  value: string;
  label: string;
  disabled?: boolean;
};

export type SelectProps = Omit<ComponentProps<typeof SelectPrimitive.Root>, "children"> & {
  /** The choices, in order */
  options: SelectOption[];
  /** Text shown while nothing is selected */
  placeholder?: string;
  /** Error look: red edge. Also set by aria-invalid (Field does it). */
  invalid?: boolean;
  /** Height: 28 or 32 px */
  size?: "sm" | "md";
  /** Id of the trigger, so a Field label points at it */
  id?: string;
  "aria-invalid"?: boolean;
  "aria-describedby"?: string;
  "aria-label"?: string;
  /** Class of the trigger */
  className?: string;
};

/** Shared panel look of the open list (also used by static previews). */
export const selectContentClassName =
  "z-50 flex flex-col gap-px overflow-hidden rounded-lg bg-overlay p-1 shadow-popover outline-none";

/** Shared row look of an option. Pair with data-highlighted / data-state=checked. */
export const selectItemClassName =
  "shrink-0 relative flex h-8 cursor-default select-none items-center gap-2 whitespace-nowrap rounded-sm px-2.5 text-muted-foreground outline-none transition-colors duration-150 ease-out " +
  "data-highlighted:bg-subtle data-highlighted:text-ink data-[state=checked]:font-medium data-[state=checked]:text-ink " +
  "data-disabled:pointer-events-none data-disabled:opacity-50";

export function Select({
  options,
  placeholder = "Select an option",
  invalid,
  size = "md",
  id,
  disabled,
  className,
  "aria-invalid": ariaInvalid,
  "aria-describedby": ariaDescribedBy,
  "aria-label": ariaLabel,
  ...props
}: SelectProps) {
  const isInvalid = invalid ?? ariaInvalid === true;
  // Track the value ourselves so the trigger shows its label on first render
  // (Radix only fills Select.Value once the list has mounted).
  const { value, defaultValue, onValueChange, open, defaultOpen, onOpenChange, ...rootProps } = props;
  const [inner, setInner] = useState(defaultValue);
  const [innerOpen, setInnerOpen] = useState(defaultOpen ?? false);
  const isOpen = open ?? innerOpen;
  const current = value ?? inner;
  const index = options.findIndex((o) => o.value === current);
  const label = options[index]?.label;
  // Which way the value rolls: compare with the index shown before this change
  const [shown, setShown] = useState(index);
  const [dir, setDir] = useState(1);
  if (shown !== index) {
    setShown(index);
    setDir(index > shown ? 1 : -1);
  }
  const glideId = useId();
  return (
    <MotionConfig reducedMotion="user">
      <SelectPrimitive.Root
        disabled={disabled}
        value={value}
        defaultValue={defaultValue}
        onValueChange={(v) => {
          setInner(v);
          onValueChange?.(v);
        }}
        open={open}
        defaultOpen={defaultOpen}
        onOpenChange={(o) => {
          setInnerOpen(o);
          onOpenChange?.(o);
        }}
        {...rootProps}
      >
        <SelectPrimitive.Trigger
          id={id}
          data-slot="select"
          data-invalid={isInvalid}
          aria-invalid={isInvalid || undefined}
          aria-describedby={ariaDescribedBy}
          aria-label={ariaLabel}
          className={
            "text-body " +
            cn(
              controlClassName,
              "group/trigger flex w-full items-center justify-between gap-1.5 px-2.5 text-left data-placeholder:text-placeholder disabled:cursor-not-allowed disabled:bg-subtle disabled:text-muted-foreground disabled:shadow-none",
              size === "sm" ? "h-7" : "h-8",
              className,
            )
          }
        >
          <span className="relative min-w-0 flex-1 truncate">
            <SelectPrimitive.Value placeholder={placeholder}>
              <AnimatePresence initial={false} mode="popLayout" custom={dir}>
                <motion.span key={current} custom={dir} variants={roll} initial="enter" animate="rest" exit="exit" className="block truncate">
                  {label}
                </motion.span>
              </AnimatePresence>
            </SelectPrimitive.Value>
          </span>
          <SelectPrimitive.Icon asChild>
            <motion.span animate={{ rotate: isOpen ? 180 : 0 }} transition={TURN} className="flex shrink-0">
              <ChevronDown className="size-4 text-muted-foreground" />
            </motion.span>
          </SelectPrimitive.Icon>
        </SelectPrimitive.Trigger>
        <SelectPrimitive.Portal>
          <SelectPrimitive.Content position="popper" sideOffset={4} asChild>
            <motion.div
              variants={list}
              initial="closed"
              animate="open"
              className={cn(
                selectContentClassName,
                "max-h-(--radix-select-content-available-height) w-max min-w-(--radix-select-trigger-width) origin-(--radix-select-content-transform-origin) will-change-transform",
              )}
            >
              <SelectPrimitive.Viewport className="flex flex-col gap-px">
                <LayoutGroup id={glideId}>
                  {options.map((o) => (
                    <SelectRow key={o.value} option={o} glideId={`${glideId}-glide`} />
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
