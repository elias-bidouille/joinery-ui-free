"use client";

import { createContext, useContext, useId, useState, type ComponentProps, type ReactNode } from "react";
import { Tabs as TabsPrimitive } from "radix-ui";
import { LayoutGroup, MotionConfig, motion, type Transition } from "motion/react";
import { cn } from "@/lib/utils";
import { Badge } from "@/components/joinery/badge/badge";

// Motion: the same as Segmented control's underline. The active line is one shared layout element
// that glides to the tab you press or arrow to, on a spring; labels and icons crossfade their colour
// and a new panel slides in from the side of the tab you picked (from the right when it sits to the
// right of the old one) with a soft blur, only after the first switch, so the first paint is still.
// Reduced motion keeps fades only.
const GLIDE: Transition = { type: "spring", stiffness: 700, damping: 46, mass: 0.5 };
const SETTLE: Transition = { type: "spring", stiffness: 420, damping: 36 };

type TabsState = { value?: string; switched: boolean; dir: number; groupId?: string };
const TabsContext = createContext<TabsState>({ switched: false, dir: 1 });

export type TabsProps = Omit<ComponentProps<typeof TabsPrimitive.Root>, "orientation">;

/** Radix Tabs with a sliding active line. Compose TabsList, TabsTrigger and TabsContent inside. */
export function Tabs({ defaultValue, value, onValueChange, className, children, ...props }: TabsProps) {
  const [inner, setInner] = useState(defaultValue);
  const [switched, setSwitched] = useState(false);
  // Which way the new panel slides in: from the right when the tab is to the right of the old one
  const [dir, setDir] = useState(1);
  const groupId = useId();
  return (
    <MotionConfig reducedMotion="user">
      <TabsPrimitive.Root
        data-slot="tabs"
        value={value}
        defaultValue={defaultValue}
        onValueChange={(v) => {
          const tabs = [...document.querySelectorAll<HTMLElement>(`[data-tabs-group="${groupId}"]`)].map((t) => t.dataset.value);
          const from = tabs.indexOf(value ?? inner);
          const to = tabs.indexOf(v);
          if (from !== -1 && to !== -1) setDir(to >= from ? 1 : -1);
          setInner(v);
          setSwitched(true);
          onValueChange?.(v);
        }}
        className={cn("flex flex-col gap-4", className)}
        {...props}
      >
        <TabsContext value={{ value: value ?? inner, switched, dir, groupId }}>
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
  "[&_svg]:size-4 [&_svg]:shrink-0 [&_svg]:text-muted-foreground [&_svg]:transition-colors [&_svg]:duration-150 hover:[&_svg]:text-ink data-[state=active]:[&_svg]:text-ink";

export function TabsTrigger({ value, icon, count, className, children, ...props }: TabsTriggerProps) {
  const { value: current, groupId } = useContext(TabsContext);
  return (
    <TabsPrimitive.Trigger value={value} data-value={value} data-tabs-group={groupId} className={"text-body font-medium " + cn(triggerClass, className)} {...props}>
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
  const { switched, dir } = useContext(TabsContext);
  return (
    <TabsPrimitive.Content className={cn("rounded-md outline-none focus-visible:ring-2 focus-visible:ring-focus", className)} {...props}>
      <motion.div initial={switched ? { opacity: 0, x: dir * 12, filter: "blur(2px)" } : false} animate={{ opacity: 1, x: 0, filter: "blur(0px)" }} transition={SETTLE}>
        {children}
      </motion.div>
    </TabsPrimitive.Content>
  );
}
