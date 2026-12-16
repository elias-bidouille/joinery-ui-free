"use client";

import { useEffect, useState, useSyncExternalStore, type ComponentProps, type ReactNode } from "react";
import { Tooltip as TooltipPrimitive } from "radix-ui";
import { MotionConfig, motion, type Transition } from "motion/react";
import { cn } from "@/lib/utils";
import { Kbd } from "@/components/joinery/kbd/kbd";

export type TooltipProps = {
  /** The tooltip text */
  content: ReactNode;
  /** Optional keyboard shortcut shown after the text, e.g. "⌘K" */
  shortcut?: string;
  /** The trigger. Must be a single focusable element (a Button, a link). */
  children: ReactNode;
  side?: "top" | "right" | "bottom" | "left";
  align?: "start" | "center" | "end";
  sideOffset?: number;
  /** Delay before opening, in ms */
  delayDuration?: number;
  open?: boolean;
  defaultOpen?: boolean;
  onOpenChange?: (open: boolean) => void;
  className?: string;
};

// Motion: a tooltip is quick and small. The first one waits for its delay, then pops 4 px out of
// its trigger with a blur that clears. While one is showing (and for 400 ms after it hides) the
// page is "warm": the next tooltip opens at once and only fades and slides a hair, so moving along
// a toolbar reads as one label travelling. Closing is a quick CSS fade. Reduced motion: fades only.
const POP: Transition = { type: "spring", stiffness: 700, damping: 38, mass: 0.5 };
const WARM_FOR = 400;

type Side = "top" | "right" | "bottom" | "left";
const away: Record<Side, { x?: number; y?: number }> = { top: { y: 4 }, bottom: { y: -4 }, left: { x: 4 }, right: { x: -4 } };

const EXIT =
  "data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=closed]:zoom-out-[0.97] data-[state=closed]:duration-75 motion-reduce:data-[state=closed]:animate-none";

/* One warm flag for the whole page, shared by every Tooltip */
let showing = 0;
let warm = false;
let cool: ReturnType<typeof setTimeout> | undefined;
const listeners = new Set<() => void>();
const emit = () => listeners.forEach((l) => l());
const warmth = {
  subscribe(l: () => void) {
    listeners.add(l);
    return () => listeners.delete(l);
  },
  get: () => warm,
  getServer: () => false,
  shown() {
    showing += 1;
    clearTimeout(cool);
    if (!warm) {
      warm = true;
      emit();
    }
  },
  hidden() {
    showing = Math.max(0, showing - 1);
    if (showing > 0) return;
    clearTimeout(cool);
    cool = setTimeout(() => {
      warm = false;
      emit();
    }, WARM_FOR);
  },
};

export const TooltipProvider = TooltipPrimitive.Provider;

/**
 * Dark in both themes: the content sits in a `light` token scope, so `bg-primary`
 * stays the near-black primary and `text-on-primary` stays white in dark mode too.
 */
/** The bubble itself. It mounts on each open, so it knows whether the page was already warm. */
function TooltipBubble({ side, className, ...props }: ComponentProps<typeof motion.div> & { side: Side }) {
  // Read once, when this tooltip opens: did another one just show?
  const [instant] = useState(() => warmth.get());
  useEffect(() => {
    warmth.shown();
    return () => warmth.hidden();
  }, []);
  return (
    <motion.div
      initial={instant ? { opacity: 0, ...away[side] } : { opacity: 0, scale: 0.9, ...away[side], filter: "blur(3px)" }}
      animate={{ opacity: 1, scale: 1, x: 0, y: 0, filter: "blur(0px)" }}
      transition={instant ? { ...POP, opacity: { duration: 0.08 } } : POP}
      className={className}
      {...props}
    />
  );
}

export function TooltipContent({ className, sideOffset = 6, side = "top", children, ...props }: ComponentProps<typeof TooltipPrimitive.Content>) {
  return (
    <MotionConfig reducedMotion="user">
      <TooltipPrimitive.Portal>
        <TooltipPrimitive.Content sideOffset={sideOffset} side={side} asChild {...props}>
          <TooltipBubble
            side={side}
            className={
              "text-small " +
              cn(
                "light z-50 flex max-w-[280px] origin-(--radix-tooltip-content-transform-origin) items-center gap-1.5 rounded-md bg-primary px-2 py-1 text-on-primary shadow-popover will-change-transform",
                EXIT,
                className,
              )
            }
          >
            {children}
          </TooltipBubble>
        </TooltipPrimitive.Content>
      </TooltipPrimitive.Portal>
    </MotionConfig>
  );
}

export function Tooltip({
  content,
  shortcut,
  children,
  side = "top",
  align = "center",
  sideOffset = 6,
  delayDuration = 300,
  open,
  defaultOpen,
  onOpenChange,
  className,
}: TooltipProps) {
  // When another tooltip just showed, skip the delay: the label follows the pointer along a toolbar
  const isWarm = useSyncExternalStore(warmth.subscribe, warmth.get, warmth.getServer);
  return (
    <TooltipPrimitive.Provider delayDuration={isWarm ? 0 : delayDuration}>
      <TooltipPrimitive.Root open={open} defaultOpen={defaultOpen} onOpenChange={onOpenChange}>
        <TooltipPrimitive.Trigger asChild>{children}</TooltipPrimitive.Trigger>
        <TooltipContent side={side} align={align} sideOffset={sideOffset} className={className}>
          <span>{content}</span>
          {shortcut && <Kbd className="-mr-1 border-on-primary/15 bg-on-primary/10 text-on-primary/70 shadow-none data-held:bg-on-primary/25 data-held:text-on-primary">{shortcut}</Kbd>}
        </TooltipContent>
      </TooltipPrimitive.Root>
    </TooltipPrimitive.Provider>
  );
}
