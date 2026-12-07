"use client";

import { createContext, useContext, useId, useState, type ComponentProps, type ReactNode } from "react";
import { Tabs as TabsPrimitive } from "radix-ui";
import { LayoutGroup, MotionConfig, motion, type Transition } from "motion/react";
import { cn } from "@/lib/utils";

export type SegmentedItem = {
  value: string;
  label: ReactNode;
  /** Leading icon (lucide) */
  icon?: ReactNode;
  disabled?: boolean;
};

export type SegmentedControlProps = Omit<ComponentProps<typeof TabsPrimitive.Root>, "orientation"> & {
  /** The segments, in order */
  items: SegmentedItem[];
  /** "tray": a white pill on a soft track. "underline": a line under the active label, for page sections. */
  variant?: "tray" | "underline";
  /** Accessible name of the list */
  "aria-label"?: string;
  /** Class of the list */
  listClassName?: string;
};

// Motion: the active pill (or line) is one shared layout element that glides to the segment you
// press or arrow to, on a spring. Pressing a tray segment squashes it a little, labels crossfade
// their colour, and a new panel rises in with a soft blur. Reduced motion keeps fades only.
const GLIDE: Transition = { type: "spring", stiffness: 700, damping: 46, mass: 0.5 };
const PRESS: Transition = { type: "spring", stiffness: 600, damping: 30, mass: 0.5 };
const SETTLE: Transition = { type: "spring", stiffness: 420, damping: 36 };

const listClass = {
  tray: "relative isolate inline-flex items-center gap-0.5 rounded-lg bg-subtle p-0.5",
  underline: "relative flex items-center gap-4 border-b border-border",
};

const indicatorClass = {
  tray: "inset-0 -z-10 rounded-md bg-surface shadow-card",
  underline: "inset-x-0 bottom-0 h-0.5 rounded-full bg-primary",
};

const triggerClass = {
  tray:
    "relative inline-flex h-6 items-center justify-center gap-1.5 rounded-md px-2.5 text-muted-foreground outline-none transition-colors duration-150 ease-out hover:text-ink " +
    "focus-visible:ring-2 focus-visible:ring-focus data-[state=active]:text-ink",
  underline:
    "relative -mb-px inline-flex h-9 items-center justify-center gap-1.5 px-0.5 text-muted-foreground outline-none transition-colors duration-150 hover:text-ink " +
    "focus-visible:ring-2 focus-visible:ring-focus data-[state=active]:text-ink",
};

// Panels only animate once the user has switched, so the first paint is still
const Switched = createContext(false);

/**
 * Switch between a few views. Built on Radix Tabs: arrow keys move between segments.
 * Pass SegmentedContent children to render the panels.
 */
export function SegmentedControl({
  items,
  variant = "tray",
  className,
  listClassName,
  children,
  "aria-label": ariaLabel,
  defaultValue,
  value,
  onValueChange,
  ...props
}: SegmentedControlProps) {
  const groupId = useId();
  const [inner, setInner] = useState(value === undefined ? (defaultValue ?? items[0]?.value) : undefined);
  const [switched, setSwitched] = useState(false);
  const current = value ?? inner;

  return (
    <MotionConfig reducedMotion="user">
      <TabsPrimitive.Root
        data-slot="segmented-control"
        value={value}
        defaultValue={value === undefined ? (defaultValue ?? items[0]?.value) : undefined}
        onValueChange={(v) => {
          setInner(v);
          setSwitched(true);
          onValueChange?.(v);
        }}
        className={cn("flex flex-col gap-4", variant === "tray" && "items-start", className)}
        {...props}
      >
        <TabsPrimitive.List aria-label={ariaLabel} className={cn(listClass[variant], listClassName)}>
          <LayoutGroup id={groupId}>
            {items.map((item) => (
              <TabsPrimitive.Trigger key={item.value} value={item.value} disabled={item.disabled} asChild>
                <motion.button
                  type="button"
                  whileTap={variant === "tray" ? { scale: 0.95 } : undefined}
                  transition={PRESS}
                  className={"text-body font-medium " + cn(triggerClass[variant], "disabled:pointer-events-none disabled:opacity-50 [&_svg]:size-4")}
                >
                  {item.value === current ? (
                    <motion.span layoutId="indicator" transition={GLIDE} aria-hidden className={cn("pointer-events-none absolute", indicatorClass[variant])} />
                  ) : null}
                  {item.icon}
                  {item.label}
                </motion.button>
              </TabsPrimitive.Trigger>
            ))}
          </LayoutGroup>
        </TabsPrimitive.List>
        <Switched value={switched}>{children}</Switched>
      </TabsPrimitive.Root>
    </MotionConfig>
  );
}

/** The panel shown for one segment value. */
export function SegmentedContent({ className, children, ...props }: ComponentProps<typeof TabsPrimitive.Content>) {
  const switched = useContext(Switched);
  return (
    <TabsPrimitive.Content className={cn("outline-none", className)} {...props}>
      <motion.div initial={switched ? { opacity: 0, y: 4, filter: "blur(2px)" } : false} animate={{ opacity: 1, y: 0, filter: "blur(0px)" }} transition={SETTLE}>
        {children}
      </motion.div>
    </TabsPrimitive.Content>
  );
}
