"use client";

import type { ComponentProps, ReactNode } from "react";
import { MotionConfig, motion, type Transition } from "motion/react";
import { CircleAlert, CircleCheck, Info, TriangleAlert } from "lucide-react";
import { cn } from "@/lib/utils";

export type AlertTone = "neutral" | "info" | "success" | "warning" | "danger";

export type AlertProps = Omit<ComponentProps<"div">, "title"> & {
  tone?: AlertTone;
  /** One line on the tray, next to the icon */
  title: ReactNode;
  /** Detail in the white card under the title */
  description?: ReactNode;
  /** Replaces the tone icon */
  icon?: ReactNode;
  /** Right side of the title row, e.g. a small button */
  action?: ReactNode;
};

const tones: Record<AlertTone, { icon: ReactNode; color: string }> = {
  neutral: { icon: <Info />, color: "text-muted-foreground" },
  info: { icon: <Info />, color: "text-info" },
  success: { icon: <CircleCheck />, color: "text-success" },
  warning: { icon: <TriangleAlert />, color: "text-warning" },
  danger: { icon: <CircleAlert />, color: "text-danger" },
};

// Motion: the alert arrives on a spring, a few px from above with a blur that clears; the tone
// icon pops in just after it. Warning and danger icons give one small wobble to draw the eye,
// once, never a loop. Inside an AnimatePresence the alert leaves by collapsing its height, so
// what sits under it closes the gap instead of jumping. Reduced motion keeps fades only.
const POP: Transition = { type: "spring", stiffness: 520, damping: 32, mass: 0.6 };
const ICON: Transition = { type: "spring", stiffness: 560, damping: 22, mass: 0.6, delay: 0.08 };
const NUDGE: Transition = { duration: 0.5, ease: "easeInOut", delay: 0.42 };
const COLLAPSE: Transition = { type: "spring", stiffness: 520, damping: 42 };

export function Alert({ tone = "neutral", title, description, icon, action, className, ...props }: AlertProps) {
  const t = tones[tone];
  const urgent = tone === "warning" || tone === "danger";
  return (
    <MotionConfig reducedMotion="user">
      <motion.div
        role={urgent ? "alert" : "status"}
        data-tone={tone}
        initial={{ opacity: 0, y: -6, scale: 0.98, filter: "blur(4px)" }}
        animate={{ opacity: 1, y: 0, scale: 1, filter: "blur(0px)" }}
        exit={{
          opacity: 0,
          height: 0,
          paddingTop: 0,
          paddingBottom: 0,
          marginTop: 0,
          marginBottom: 0,
          scale: 0.98,
          filter: "blur(2px)",
          transition: { ...COLLAPSE, opacity: { duration: 0.14 }, filter: { duration: 0.14 } },
        }}
        transition={POP}
        className={cn("w-full max-w-[480px] overflow-hidden rounded-xl bg-tray p-1 shadow-card", className)}
        {...(props as ComponentProps<typeof motion.div>)}
      >
        <div className={cn("flex min-h-7 items-center gap-2 px-2.5", description ? "pt-1.5 pb-2" : "py-1.5")}>
          <motion.span
            className={cn("shrink-0 [&_svg]:size-4", t.color)}
            initial={{ opacity: 0, scale: 0.5 }}
            animate={{ opacity: 1, scale: 1, rotate: urgent ? [0, -12, 9, -5, 2, 0] : 0 }}
            transition={{ opacity: { duration: 0.15, delay: 0.08 }, scale: ICON, rotate: NUDGE }}
          >
            {icon ?? t.icon}
          </motion.span>
          <p className="min-w-0 flex-1 text-body font-medium text-ink">{title}</p>
          {action}
        </div>
        {description && <div className="rounded-lg bg-surface px-3 py-2.5 text-body text-muted-foreground shadow-card">{description}</div>}
      </motion.div>
    </MotionConfig>
  );
}
