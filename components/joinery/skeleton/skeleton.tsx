"use client";

import { useSyncExternalStore, type ComponentProps } from "react";
import { MotionConfig, motion } from "motion/react";
import { cn } from "@/lib/utils";

// Reduced motion as a store: the server and the hydrating render both read false, then the client
// value applies, so a page never hydrates differently for people who reduce motion.
const REDUCE_QUERY = "(prefers-reduced-motion: reduce)";
function subscribeReduce(onChange: () => void) {
  const m = window.matchMedia(REDUCE_QUERY);
  m.addEventListener("change", onChange);
  return () => m.removeEventListener("change", onChange);
}
function useReducedMotionSafe() {
  return useSyncExternalStore(subscribeReduce, () => window.matchMedia(REDUCE_QUERY).matches, () => false);
}

export type SkeletonProps = ComponentProps<"div"> & {
  /** text: 12 px bar; circle: 32 px disc; block: 80 px panel. Size with className. */
  shape?: "text" | "circle" | "block";
};

const shapes = {
  text: "h-3 w-40 rounded-sm",
  circle: "size-8 rounded-full",
  block: "h-20 w-full rounded-md",
};

// Motion: a placeholder fades in (so a fast load never flashes grey), then breathes softly and
// slowly, a calmer pulse than the usual 50 % blink. Skeletons mounted together breathe in sync.
// Inside an AnimatePresence a skeleton fades out as the real content fades in. Reduced motion
// keeps it still.
const BREATHE = { duration: 1.8, repeat: Infinity, ease: "easeInOut" as const, delay: 0.3 };

export function Skeleton({ shape = "text", className, ...props }: SkeletonProps) {
  const reduce = useReducedMotionSafe();
  return (
    <MotionConfig reducedMotion="user">
      <motion.div
        aria-hidden
        animate={{ opacity: reduce ? 1 : [1, 0.62, 1] }}
        exit={{ opacity: 0, transition: { duration: 0.18 } }}
        transition={reduce ? { duration: 0 } : { opacity: BREATHE }}
        // the arrival fade is CSS, the breathing starts once it is over
        className={cn("shrink-0 animate-in bg-border fade-in-0 duration-300 motion-reduce:animate-none", shapes[shape], className)}
        {...(props as ComponentProps<typeof motion.div>)}
      />
    </MotionConfig>
  );
}
