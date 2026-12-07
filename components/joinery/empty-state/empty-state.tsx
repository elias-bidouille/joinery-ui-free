"use client";

import type { ComponentProps, ReactNode } from "react";
import { MotionConfig, motion, type Transition, type Variants } from "motion/react";
import { FileText } from "lucide-react";
import { cn } from "@/lib/utils";

export type EmptyStateProps = Omit<ComponentProps<"div">, "title"> & {
  title: ReactNode;
  description?: ReactNode;
  /** Icon in the tile. Pass null to hide the tile. */
  icon?: ReactNode | null;
  /** Usually a small secondary Button */
  action?: ReactNode;
  /** In a tray and card (default), or bare to sit inside your own container */
  framed?: boolean;
};

// Motion: the tile drops in on a spring and settles with a hint of weight, its icon tilting back
// to level a beat later; then the text rises out of a soft blur and the action arrives last, so
// the eye lands on it. Reduced motion keeps fades only.
const SETTLE: Transition = { type: "spring", stiffness: 420, damping: 22, mass: 0.7 };
const RISE: Transition = { type: "spring", stiffness: 460, damping: 36 };

const stage: Variants = { hidden: {}, shown: { transition: { staggerChildren: 0.07 } } };
const tile: Variants = {
  hidden: { opacity: 0, scale: 0.8, y: -6, filter: "blur(4px)" },
  shown: { opacity: 1, scale: 1, y: 0, filter: "blur(0px)", transition: SETTLE },
};
const glyph: Variants = {
  hidden: { rotate: -14, scale: 0.85 },
  shown: { rotate: 0, scale: 1, transition: { ...SETTLE, delay: 0.06 } },
};
const rise: Variants = {
  hidden: { opacity: 0, y: 6, filter: "blur(3px)" },
  shown: { opacity: 1, y: 0, filter: "blur(0px)", transition: RISE },
};

export function EmptyState({ title, description, icon = <FileText />, action, framed = true, className, ...props }: EmptyStateProps) {
  const content = (
    <MotionConfig reducedMotion="user">
      <motion.div variants={stage} initial="hidden" animate="shown" className="flex flex-col items-center gap-4 px-6 py-11 text-center">
        {icon !== null && (
          <motion.span variants={tile} className="grid size-[42px] place-items-center rounded-lg bg-subtle text-muted-foreground [&_svg]:size-[18px]">
            <motion.span variants={glyph} className="grid place-items-center">
              {icon}
            </motion.span>
          </motion.span>
        )}
        <motion.div variants={rise} className="flex flex-col items-center gap-1">
          <p className="text-body font-medium text-ink">{title}</p>
          {description && <p className="max-w-[420px] text-body text-muted-foreground">{description}</p>}
        </motion.div>
        {action ? <motion.div variants={rise}>{action}</motion.div> : null}
      </motion.div>
    </MotionConfig>
  );

  if (!framed) {
    return (
      <div className={cn("w-full", className)} {...props}>
        {content}
      </div>
    );
  }

  return (
    <div className={cn("w-full max-w-[480px] rounded-xl bg-tray p-1", className)} {...props}>
      <div className="rounded-lg bg-surface shadow-card">{content}</div>
    </div>
  );
}
