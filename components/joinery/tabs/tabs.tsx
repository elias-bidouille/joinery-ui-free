"use client";

import { createContext, useContext, useId, useState, type ComponentProps, type ReactNode } from "react";
import { Tabs as TabsPrimitive } from "radix-ui";
import { LayoutGroup, MotionConfig, motion, type Transition } from "motion/react";
import { cn } from "@/lib/utils";
import { Badge } from "@/components/joinery/badge/badge";

// Motion: the same as Segmented control's underline. The active line is one shared layout element
// that glides to the tab you press or arrow to, on a spring; labels crossfade their colour and a new
// panel rises in with a soft blur (only after the first switch, so the first paint is still).
// Reduced motion keeps fades only.
const GLIDE: Transition = { type: "spring", stiffness: 700, damping: 46, mass: 0.5 };
const SETTLE: Transition = { type: "spring", stiffness: 420, damping: 36 };

type TabsState = { value?: string; switched: boolean };
const TabsContext = createContext<TabsState>({ switched: false });

export type TabsProps = Omit<ComponentProps<typeof TabsPrimitive.Root>, "orientation">;

/** Radix Tabs with a sliding active line. Compose TabsList, TabsTrigger and TabsContent inside. */
export function Tabs({ defaultValue, value, onValueChange, className, children, ...props }: TabsProps) {
  const [inner, setInner] = useState(defaultValue);
  const [switched, setSwitched] = useState(false);
  const groupId = useId();
  return (
    <MotionConfig reducedMotion="user">
      <TabsPrimitive.Root
        data-slot="tabs"
        value={value}
        defaultValue={defaultValue}
        onValueChange={(v) => {
          setInner(v);
          setSwitched(true);
          onValueChange?.(v);
        }}
        className={cn("flex flex-col gap-4", className)}
        {...props}
      >
        <TabsContext value={{ value: value ?? inner, switched }}>
          <LayoutGroup id={groupId}>{children}</LayoutGroup>
        </TabsContext>
      </TabsPrimitive.Root>
    </MotionConfig>
  );
}

export type TabsListProps = ComponentProps<typeof TabsPrimitive.List> & {
  /** Hide the hairline under the list, e.g. when the tabs sit on a tray above a card */
  bare?: boolean;
};

/** The row of tabs: 16 px apart over a hairline. */
export function TabsList({ bare = false, className, ...props }: TabsListProps) {
  return <TabsPrimitive.List className={cn("relative flex items-center gap-4", !bare && "border-b border-border", className)} {...props} />;
}

export type TabsTriggerProps = ComponentProps<typeof TabsPrimitive.Trigger> & {
  /** Leading icon (lucide), grey */
  icon?: ReactNode;
  /** A count in a neutral Badge after the label */
  count?: ReactNode;
};

const triggerClass =
  "relative -mb-px inline-flex h-9 shrink-0 items-center justify-center gap-1.5 rounded-sm px-0.5 text-muted-foreground outline-none transition-colors duration-150 hover:text-ink " +
  "focus-visible:ring-2 focus-visible:ring-focus data-[state=active]:text-ink disabled:pointer-events-none disabled:opacity-50 " +
  "[&_svg]:size-4 [&_svg]:shrink-0 [&_svg]:text-muted-foreground";

export function TabsTrigger({ value, icon, count, className, children, ...props }: TabsTriggerProps) {
  const { value: current } = useContext(TabsContext);
  return (
    <TabsPrimitive.Trigger value={value} className={"text-body font-medium " + cn(triggerClass, className)} {...props}>
      {value === current ? (
        <motion.span layoutId="tabs-line" transition={GLIDE} aria-hidden className="pointer-events-none absolute inset-x-0 bottom-0 h-0.5 rounded-full bg-primary" />
      ) : null}
      {icon}
      {children}
      {count !== undefined && count !== null ? <Badge className="tabular-nums">{count}</Badge> : null}
    </TabsPrimitive.Trigger>
  );
}

/** The panel shown for one tab value. */
export function TabsContent({ className, children, ...props }: ComponentProps<typeof TabsPrimitive.Content>) {
  const { switched } = useContext(TabsContext);
  return (
    <TabsPrimitive.Content className={cn("rounded-md outline-none focus-visible:ring-2 focus-visible:ring-focus", className)} {...props}>
      <motion.div initial={switched ? { opacity: 0, y: 4, filter: "blur(2px)" } : false} animate={{ opacity: 1, y: 0, filter: "blur(0px)" }} transition={SETTLE}>
        {children}
      </motion.div>
    </TabsPrimitive.Content>
  );
}
