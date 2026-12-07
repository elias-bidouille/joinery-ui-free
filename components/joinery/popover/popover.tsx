"use client";

import type { ComponentProps, ReactNode } from "react";
import { Popover as PopoverPrimitive } from "radix-ui";
import { MotionConfig, motion, type Transition, type Variants } from "motion/react";
import { cn } from "@/lib/utils";

export const Popover = PopoverPrimitive.Root;
export const PopoverTrigger = PopoverPrimitive.Trigger;
export const PopoverClose = PopoverPrimitive.Close;
export const PopoverAnchor = PopoverPrimitive.Anchor;

export type PopoverPanelProps = Omit<ComponentProps<"div">, "title"> & {
  /** Heading on the tray, above the card */
  title?: ReactNode;
  /** Small muted line under the title */
  description?: ReactNode;
  /** Row on the tray under the card, usually Cancel and a primary action */
  footer?: ReactNode;
};

/** The popover look without the floating behaviour: tray, head, white card, foot. Inside PopoverContent its parts settle in one after the other. */
export function PopoverPanel({ title, description, footer, children, className, ...props }: PopoverPanelProps) {
  return (
    <div className={cn("flex w-70 flex-col rounded-xl bg-tray p-1 shadow-popover", className)} {...props}>
      {title || description ? (
        <motion.div variants={part} className="flex flex-col gap-0.5 px-2.5 pt-2 pb-2.5">
          {title ? <p className="text-body font-medium text-ink">{title}</p> : null}
          {description ? <p className="text-small text-muted-foreground">{description}</p> : null}
        </motion.div>
      ) : null}
      {children ? (
        <motion.div variants={part} className="rounded-lg bg-surface p-3 text-body text-ink shadow-card">
          {children}
        </motion.div>
      ) : null}
      {footer ? (
        <motion.div variants={part} className="flex items-center justify-end gap-2 px-0.5 pt-2 pb-0.5">
          {footer}
        </motion.div>
      ) : null}
    </div>
  );
}

// Motion: the tray springs away from its trigger (scale, a 6 px push from the side it opens on,
// a blur that clears), then the card and the foot settle in a beat after. Closing is a quick CSS
// fade so Radix can unmount right after. Reduced motion keeps fades only.
const POP: Transition = { type: "spring", stiffness: 520, damping: 34, mass: 0.65 };
const SETTLE: Transition = { type: "spring", stiffness: 480, damping: 36 };

type Side = "top" | "right" | "bottom" | "left";
const push: Record<Side, { x?: number; y?: number }> = { bottom: { y: -6 }, top: { y: 6 }, left: { x: 6 }, right: { x: -6 } };

const tray: Variants = {
  closed: (side: Side) => ({ opacity: 0, scale: 0.95, ...push[side], filter: "blur(5px)" }),
  open: { opacity: 1, scale: 1, x: 0, y: 0, filter: "blur(0px)", transition: { ...POP, delayChildren: 0.04, staggerChildren: 0.03 } },
};
const part: Variants = {
  closed: { opacity: 0, y: -3 },
  open: { opacity: 1, y: 0, transition: SETTLE },
};

const EXIT =
  "data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=closed]:zoom-out-[0.97] data-[state=closed]:duration-100 motion-reduce:data-[state=closed]:animate-none";

export type PopoverContentProps = Omit<ComponentProps<typeof PopoverPrimitive.Content>, "title"> &
  Pick<PopoverPanelProps, "title" | "description" | "footer">;

/** Floating tray and card attached to its trigger. Focus moves inside and Escape closes it. */
export function PopoverContent({
  title,
  description,
  footer,
  children,
  className,
  sideOffset = 6,
  align = "start",
  ...props
}: PopoverContentProps) {
  const pushSide: Side = props.side ?? "bottom";
  return (
    <MotionConfig reducedMotion="user">
      <PopoverPrimitive.Portal>
        <PopoverPrimitive.Content sideOffset={sideOffset} align={align} asChild {...props}>
          <motion.div
            custom={pushSide}
            variants={tray}
            initial="closed"
            animate="open"
            className={cn("z-50 origin-(--radix-popover-content-transform-origin) outline-none will-change-transform", EXIT)}
          >
            <PopoverPanel title={title} description={description} footer={footer} className={className}>
              {children}
            </PopoverPanel>
          </motion.div>
        </PopoverPrimitive.Content>
      </PopoverPrimitive.Portal>
    </MotionConfig>
  );
}
