"use client";

import { createContext, useContext, useId, useState, type ComponentProps, type ReactNode } from "react";
import { ToggleGroup as ToggleGroupPrimitive } from "radix-ui";
import { AnimatePresence, LayoutGroup, MotionConfig, motion, type Transition } from "motion/react";
import { cn } from "@/lib/utils";

export type ToggleGroupVariant = "buttons" | "tray";
export type ToggleGroupSize = "sm" | "md" | "lg";

export type ToggleItem = {
  value: string;
  label: ReactNode;
  /** Leading icon (lucide) */
  icon?: ReactNode;
  disabled?: boolean;
  /** Accessible name when the label is only an icon */
  "aria-label"?: string;
};

type RootProps = ComponentProps<typeof ToggleGroupPrimitive.Root>;

export type ToggleGroupProps = RootProps & {
  /** The toggles, in order. Or pass ToggleGroupItem children. */
  items?: ToggleItem[];
  /** "buttons": separate outlined toggles. "tray": white pills on a soft track. */
  variant?: ToggleGroupVariant;
  /** Height: 24, 28 or 32 px for buttons; the tray adds 4 px around 20, 24 or 28 px items */
  size?: ToggleGroupSize;
};

// Motion: on a single-choice tray the white pill is one shared element that glides to the item
// you press or arrow to. On a multiple tray each pill pops in and out on its own. Every toggle
// squashes a little while pressed and springs back; labels crossfade their colour in CSS.
// Reduced motion keeps fades only.
const GLIDE: Transition = { type: "spring", stiffness: 700, damping: 46, mass: 0.5 };
const POP: Transition = { type: "spring", stiffness: 520, damping: 32, mass: 0.6 };
const PRESS: Transition = { type: "spring", stiffness: 600, damping: 30, mass: 0.5 };

type Ctx = { variant: ToggleGroupVariant; size: ToggleGroupSize; single: boolean; values: string[]; pillId: string };
const Ctx = createContext<Ctx>({ variant: "buttons", size: "md", single: false, values: [], pillId: "" });

const rootClass: Record<ToggleGroupVariant, string> = {
  buttons: "inline-flex flex-wrap items-center gap-2",
  tray: "relative isolate inline-flex items-center gap-0.5 rounded-lg bg-subtle p-0.5",
};

const list = (v: string | string[] | undefined) => (v === undefined || v === "" ? [] : Array.isArray(v) ? v : [v]);

// Text sizes stay out of `cn`: tailwind-merge would drop text-body next to text-ink.
const textClass: Record<ToggleGroupSize, string> = { sm: "text-small", md: "text-body", lg: "text-body" };
const boxClass: Record<ToggleGroupVariant, Record<ToggleGroupSize, string>> = {
  buttons: { sm: "h-6 gap-1 px-2", md: "h-7 gap-1.5 px-2.5", lg: "h-8 gap-1.5 px-3" },
  tray: { sm: "h-5 gap-1 px-2", md: "h-6 gap-1.5 px-2.5", lg: "h-7 gap-1.5 px-3" },
};

const variantClass: Record<ToggleGroupVariant, string> = {
  buttons: "border border-border data-[state=on]:bg-border data-[state=on]:text-ink hover:bg-subtle",
  // The white pill is drawn by a motion layer under the label
  tray: "relative data-[state=on]:text-ink",
};

/** A row of toggles, single (one value or none) or multiple (any set of values). */
export function ToggleGroup(props: ToggleGroupProps) {
  const { items, variant = "buttons", size = "md", className, children, ...rest } = props;
  const pillId = useId();
  const single = rest.type === "single";
  // Track the value so items know whether they are on (Radix keeps it to itself)
  const [inner, setInner] = useState<string | string[] | undefined>(rest.defaultValue);
  const values = list(rest.value ?? inner);
  const onValueChange = (v: string & string[]) => {
    setInner(v);
    (rest.onValueChange as ((v: string | string[]) => void) | undefined)?.(v);
  };
  return (
    <MotionConfig reducedMotion="user">
      <Ctx.Provider value={{ variant, size, single, values, pillId }}>
        <ToggleGroupPrimitive.Root
          data-slot="toggle-group"
          className={cn(rootClass[variant], className)}
          {...(rest as RootProps)}
          onValueChange={onValueChange}
        >
          <LayoutGroup id={pillId}>
            {items
              ? items.map((item) => (
                  <ToggleGroupItem key={item.value} value={item.value} disabled={item.disabled} aria-label={item["aria-label"]}>
                    {item.icon}
                    {item.label}
                  </ToggleGroupItem>
                ))
              : children}
          </LayoutGroup>
        </ToggleGroupPrimitive.Root>
      </Ctx.Provider>
    </MotionConfig>
  );
}

export type ToggleGroupItemProps = ComponentProps<typeof ToggleGroupPrimitive.Item>;

export function ToggleGroupItem({ className, children, ...props }: ToggleGroupItemProps) {
  const { variant, size, single, values } = useContext(Ctx);
  const on = values.includes(props.value);
  const tray = variant === "tray";
  const pill = "pointer-events-none absolute inset-0 -z-10 rounded-md bg-surface shadow-card";
  return (
    <ToggleGroupPrimitive.Item asChild {...props}>
      <motion.button
        type="button"
        whileTap={{ scale: tray ? 0.95 : 0.97 }}
        transition={PRESS}
        className={
          `${textClass[size]} font-medium ` +
          cn(
            "inline-flex items-center justify-center rounded-md text-muted-foreground outline-none transition-[color,background-color,box-shadow] duration-150 ease-out hover:text-ink motion-reduce:transition-none",
            "focus-visible:ring-2 focus-visible:ring-focus disabled:pointer-events-none disabled:opacity-50 [&_svg]:size-4 [&_svg]:shrink-0",
            boxClass[variant][size],
            variantClass[variant],
            className,
          )
        }
      >
        {tray && single && on ? <motion.span layoutId="pill" transition={GLIDE} aria-hidden className={pill} /> : null}
        {tray && !single ? (
          <AnimatePresence initial={false}>
            {on ? (
              <motion.span
                key="pill"
                initial={{ opacity: 0, scale: 0.9 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.9, transition: { duration: 0.12, ease: "easeOut" } }}
                transition={POP}
                aria-hidden
                className={pill}
              />
            ) : null}
          </AnimatePresence>
        ) : null}
        {children}
      </motion.button>
    </ToggleGroupPrimitive.Item>
  );
}
