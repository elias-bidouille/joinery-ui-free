"use client";

import type { ComponentProps, ReactNode } from "react";
import { Slot } from "radix-ui";
import { AnimatePresence, MotionConfig, motion, type Transition } from "motion/react";
import { cn } from "@/lib/utils";
import { Spinner } from "@/components/joinery/spinner/spinner";

export type ButtonVariant = "primary" | "secondary" | "ghost" | "destructive";
export type ButtonSize = "sm" | "md" | "lg";

export type ButtonProps = ComponentProps<"button"> & {
  /** Visual weight. Primary is the one accent of a view. */
  variant?: ButtonVariant;
  /** Height: 24, 28 or 32 px */
  size?: ButtonSize;
  /** Leading icon (lucide, sized by the button) */
  icon?: ReactNode;
  /** Trailing icon, e.g. a chevron */
  trailingIcon?: ReactNode;
  /** Square button that shows only the icon. Pass aria-label. */
  iconOnly?: boolean;
  /** Shows a spinner in place of the leading icon and disables the button */
  loading?: boolean;
  /** Render the child element (a link) with the button styles */
  asChild?: boolean;
};

const EASE = "ease-[cubic-bezier(0.22,1,0.36,1)]";

// Motion: the press stays in CSS (it sinks to 97 %, icon-only 94 %). When loading starts, the
// spinner takes the icon's place: the icon blurs and shrinks out while the spinner pops in on a
// spring, and back when it ends. A button with no icon opens a slot for the spinner (its width
// grows from 0) so the label slides over instead of jumping. Reduced motion keeps fades only.
const POP: Transition = { type: "spring", stiffness: 560, damping: 32, mass: 0.6 };
const SETTLE: Transition = { type: "spring", stiffness: 520, damping: 40 };
const QUICK: Transition = { duration: 0.12, ease: "easeOut" };

// The flex gap of each size: an empty lead slot pulls it back so the label stays put
const GAP: Record<ButtonSize, number> = { sm: 4, md: 6, lg: 6 };

/** Icon and spinner trade places: the outgoing one shrinks out while the new one pops in. */
function Swap({ loading, children }: { loading: boolean; children: ReactNode }) {
  return (
    <AnimatePresence initial={false} mode="popLayout">
      <motion.span
        key={loading ? "spinner" : "icon"}
        initial={{ opacity: 0, scale: 0.5, filter: "blur(2px)" }}
        animate={{ opacity: 1, scale: 1, filter: "blur(0px)" }}
        exit={{ opacity: 0, scale: 0.5, filter: "blur(2px)", transition: QUICK }}
        transition={POP}
        className="inline-flex"
      >
        {children}
      </motion.span>
    </AnimatePresence>
  );
}

/** Leading icon slot: crossfades icon and spinner, and opens or closes when there is only a spinner. */
function Lead({ icon, loading, size }: { icon: ReactNode; loading: boolean; size: ButtonSize }) {
  const content = loading ? <Spinner size={size === "sm" ? "sm" : "md"} label="Loading" /> : icon;
  return (
    <AnimatePresence initial={false}>
      {content ? (
        <motion.span
          key="lead"
          initial={{ width: 0, marginInlineEnd: -GAP[size], opacity: 0 }}
          animate={{ width: "auto", marginInlineEnd: 0, opacity: 1 }}
          exit={{ width: 0, marginInlineEnd: -GAP[size], opacity: 0, transition: { ...SETTLE, opacity: QUICK } }}
          transition={SETTLE}
          className="relative inline-flex shrink-0 items-center justify-center"
        >
          <Swap loading={loading}>{content}</Swap>
        </motion.span>
      ) : null}
    </AnimatePresence>
  );
}

// The hover layer sits under the label (isolate + -z-10), so the label colour stays exact.
// Press: the button sinks to 97 % (icon-only 94 %) and springs back on release.
const base =
  `relative isolate inline-flex shrink-0 items-center justify-center whitespace-nowrap rounded-md font-medium select-none outline-none transition-[color,box-shadow,scale] duration-150 ${EASE} active:scale-[0.97] active:duration-[120ms] motion-reduce:transition-none motion-reduce:active:scale-100 ` +
  "before:pointer-events-none before:absolute before:inset-0 before:-z-10 before:rounded-[inherit] before:transition-colors before:duration-150 before:ease-out " +
  "focus-visible:ring-2 focus-visible:ring-focus disabled:pointer-events-none disabled:opacity-50 aria-disabled:pointer-events-none aria-disabled:opacity-50";

const variants: Record<ButtonVariant, string> = {
  primary:
    "bg-linear-to-b from-primary-top to-primary-bottom text-on-primary shadow-[inset_0_1px_0_var(--primary-edge),var(--shadow-primary)] hover:before:bg-on-primary/7 " +
    // Dark: half a light pill reads as a flat grey block, so a disabled primary (not a loading one) turns into a ghost of itself
    "dark:disabled:not-aria-busy:bg-none dark:disabled:not-aria-busy:bg-primary/10 dark:disabled:not-aria-busy:text-ink/40 dark:disabled:not-aria-busy:opacity-100 dark:disabled:not-aria-busy:shadow-[inset_0_0_0_1px_color-mix(in_oklab,var(--ink)_12%,transparent)] " +
    "dark:aria-disabled:not-aria-busy:bg-none dark:aria-disabled:not-aria-busy:bg-primary/10 dark:aria-disabled:not-aria-busy:text-ink/40 dark:aria-disabled:not-aria-busy:opacity-100 dark:aria-disabled:not-aria-busy:shadow-[inset_0_0_0_1px_color-mix(in_oklab,var(--ink)_12%,transparent)]",
  secondary: "bg-surface text-ink shadow-card hover:before:bg-subtle",
  ghost: "text-ink hover:before:bg-subtle",
  destructive: "bg-danger-soft text-danger hover:before:bg-danger-soft",
};

const sizes: Record<ButtonSize, { text: string; icon: string; square: string }> = {
  sm: { text: "h-6 gap-1 px-2 [&_svg]:size-3.5", icon: "[&_svg]:size-3.5", square: "size-6" },
  md: { text: "h-7 gap-1.5 px-2.5 [&_svg]:size-4", icon: "[&_svg]:size-4", square: "size-7" },
  lg: { text: "h-8 gap-1.5 px-3 [&_svg]:size-4", icon: "[&_svg]:size-4", square: "size-8" },
};

export function Button({
  variant = "secondary",
  size = "md",
  icon,
  trailingIcon,
  iconOnly = false,
  loading = false,
  asChild = false,
  disabled,
  className,
  children,
  type,
  ...props
}: ButtonProps) {
  const Comp = asChild ? Slot.Root : "button";
  const s = sizes[size];
  const lead = loading ? <Spinner size={size === "sm" ? "sm" : "md"} label="Loading" /> : icon;

  return (
    <MotionConfig reducedMotion="user">
      <Comp
        type={asChild ? undefined : (type ?? "button")}
        disabled={asChild ? undefined : disabled || loading}
        aria-disabled={asChild && (disabled || loading) ? true : undefined}
        aria-busy={loading || undefined}
        data-variant={variant}
        data-size={size}
        // font size sits outside cn: cn would merge text-body away against text-ink
        className={(size === "sm" ? "text-small " : "text-body ") + cn(
          base,
          variants[variant],
          iconOnly ? cn(s.square, s.icon, "active:scale-[0.94]") : s.text,
          iconOnly && (variant === "ghost" || variant === "secondary") && "[&_svg]:text-muted-foreground [&_svg]:transition-colors [&_svg]:duration-150 hover:[&_svg]:text-ink",
          "[&_svg]:shrink-0",
          className,
        )}
        {...props}
      >
        {iconOnly ? (
          loading || !asChild ? <Swap loading={loading}>{loading ? lead : (icon ?? children)}</Swap> : <Slot.Slottable>{children}</Slot.Slottable>
        ) : (
          // An array, not a fragment: Radix Slot only finds Slottable among direct children
          [
            <Lead key="lead" icon={icon} loading={loading} size={size} />,
            <Slot.Slottable key="label">{children}</Slot.Slottable>,
            trailingIcon ? <span key="trail" className="contents">{trailingIcon}</span> : null,
          ]
        )}
      </Comp>
    </MotionConfig>
  );
}
