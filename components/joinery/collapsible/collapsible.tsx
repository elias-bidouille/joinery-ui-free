"use client";

import { createContext, useContext, useState, type ComponentProps, type ReactNode } from "react";
import { Collapsible as CollapsiblePrimitive } from "radix-ui";
import { MotionConfig, motion, type Transition, type Variants } from "motion/react";
import { ChevronRight } from "lucide-react";
import { cn } from "@/lib/utils";

// Motion: the same as Filter menu's groups. The content opens on a height spring while its children
// cascade in 30 ms apart, the chevron turns a quarter on a spring, and closing folds the height
// back with a quick fade. Reduced motion keeps the height change and the fades.
const SETTLE: Transition = { type: "spring", stiffness: 460, damping: 38 };
const TURN: Transition = { type: "spring", stiffness: 520, damping: 30, mass: 0.6 };

const panel: Variants = {
  closed: { height: 0, opacity: 0, transition: { ...SETTLE, opacity: { duration: 0.12 } } },
  open: { height: "auto", opacity: 1, transition: { ...SETTLE, staggerChildren: 0.03, delayChildren: 0.02 } },
};

/** Wrap each direct child of CollapsibleContent in this to have it cascade in. */
export const collapsibleItem: Variants = {
  closed: { opacity: 0, y: -4 },
  open: { opacity: 1, y: 0, transition: { type: "spring", stiffness: 500, damping: 36 } },
};

const Open = createContext(false);

export type CollapsibleProps = ComponentProps<typeof CollapsiblePrimitive.Root>;

/** One block of content under its trigger. Built on Radix Collapsible. */
export function Collapsible({ open, defaultOpen = false, onOpenChange, className, ...props }: CollapsibleProps) {
  const [inner, setInner] = useState(defaultOpen);
  const isOpen = open ?? inner;
  return (
    <MotionConfig reducedMotion="user">
      <Open value={isOpen}>
        <CollapsiblePrimitive.Root
          data-slot="collapsible"
          open={open}
          defaultOpen={defaultOpen}
          onOpenChange={(o) => {
            setInner(o);
            onOpenChange?.(o);
          }}
          className={cn("flex flex-col", className)}
          {...props}
        />
      </Open>
    </MotionConfig>
  );
}

export type CollapsibleTriggerProps = Omit<ComponentProps<typeof CollapsiblePrimitive.Trigger>, "asChild"> & {
  /** Muted text on the right, e.g. a summary of what is inside */
  hint?: ReactNode;
};

/** The trigger row: a turning chevron, the label in ink and an optional hint on the right. */
export function CollapsibleTrigger({ hint, className, children, ...props }: CollapsibleTriggerProps) {
  const open = useContext(Open);
  return (
    <CollapsiblePrimitive.Trigger
      className={
        "text-body font-medium " +
        cn(
          "flex h-8 w-full items-center gap-1.5 rounded-md pr-1.5 pl-1 text-left text-ink outline-none transition-[background-color,scale] duration-150",
          "hover:bg-subtle focus-visible:bg-subtle focus-visible:ring-2 focus-visible:ring-focus active:scale-[0.99] motion-reduce:transition-none disabled:pointer-events-none disabled:opacity-50",
          className,
        )
      }
      {...props}
    >
      <motion.span aria-hidden initial={false} animate={{ rotate: open ? 90 : 0 }} transition={TURN} className="flex">
        <ChevronRight className="size-3.5 text-muted-foreground" />
      </motion.span>
      <span className="min-w-0 flex-1 truncate">{children}</span>
      {hint ? <span className="shrink-0 text-small font-normal text-muted-foreground">{hint}</span> : null}
    </CollapsiblePrimitive.Trigger>
  );
}

/** The content. Stays mounted so its height can spring; closed content is inert. */
export function CollapsibleContent({ className, children, ...props }: Omit<ComponentProps<typeof CollapsiblePrimitive.Content>, "forceMount">) {
  const open = useContext(Open);
  return (
    <CollapsiblePrimitive.Content forceMount asChild {...props}>
      <motion.div initial={false} animate={open ? "open" : "closed"} variants={panel} inert={!open} className="overflow-hidden">
        <div className={cn("pt-2", className)}>{children}</div>
      </motion.div>
    </CollapsiblePrimitive.Content>
  );
}
