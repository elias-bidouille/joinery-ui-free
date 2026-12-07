"use client";

import { useId, useState, type ComponentProps, type ReactNode } from "react";
import { Switch as SwitchPrimitive } from "radix-ui";
import { MotionConfig, motion, type Transition } from "motion/react";
import { cn } from "@/lib/utils";

// Motion: the thumb travels on a spring with a hint of overshoot. While pressed it stretches
// 4 px towards the side it will go to, like iOS, then snaps across on release. Track and thumb
// colours crossfade in CSS. Disabled switches never stretch. Reduced motion keeps it instant.
const TRAVEL: Transition = { type: "spring", stiffness: 640, damping: 34, mass: 0.6 };

// Track 32 px, 2 px padding, thumb 16 px: 12 px of travel. Pressed, the thumb is 20 px wide.
const THUMB = 16;
const STRETCH = 4;
const TRAVEL_X = 12;

export type SwitchProps = ComponentProps<typeof SwitchPrimitive.Root> & {
  /** Label on the right. Without it, pass aria-label. */
  label?: ReactNode;
  /** Muted line under the label */
  description?: ReactNode;
};

export function Switch({
  label,
  description,
  id,
  className,
  disabled,
  checked,
  defaultChecked,
  onCheckedChange,
  onPointerDown,
  onPointerUp,
  onPointerLeave,
  onPointerCancel,
  ...props
}: SwitchProps) {
  const autoId = useId();
  const [inner, setInner] = useState(defaultChecked ?? false);
  const [pressed, setPressed] = useState(false);
  const on = checked ?? inner;
  const stretch = pressed && !disabled ? STRETCH : 0;
  const switchId = id ?? `switch-${autoId}`;
  const descId = description ? `${switchId}-description` : undefined;
  const control = (
    <SwitchPrimitive.Root
      id={switchId}
      disabled={disabled}
      aria-describedby={descId}
      data-slot="switch"
      checked={checked}
      defaultChecked={defaultChecked}
      onCheckedChange={(c) => {
        setInner(c);
        onCheckedChange?.(c);
      }}
      onPointerDown={(e) => {
        if (e.button === 0) setPressed(true);
        onPointerDown?.(e);
      }}
      onPointerUp={(e) => {
        setPressed(false);
        onPointerUp?.(e);
      }}
      onPointerLeave={(e) => {
        setPressed(false);
        onPointerLeave?.(e);
      }}
      onPointerCancel={(e) => {
        setPressed(false);
        onPointerCancel?.(e);
      }}
      className={cn(
        "group inline-flex h-5 w-8 shrink-0 items-center rounded-full bg-border-strong px-0.5 outline-none transition-colors duration-200 ease-out",
        "focus-visible:ring-2 focus-visible:ring-focus data-[state=checked]:bg-primary disabled:cursor-not-allowed",
        label ? null : className,
      )}
      {...props}
    >
      <SwitchPrimitive.Thumb asChild>
        <motion.span
          initial={false}
          animate={{ x: on ? TRAVEL_X - stretch : 0, width: THUMB + stretch }}
          transition={TRAVEL}
          className="block h-4 rounded-full bg-surface shadow-xs transition-colors duration-200 ease-out data-[state=checked]:bg-on-primary"
        />
      </SwitchPrimitive.Thumb>
    </SwitchPrimitive.Root>
  );
  if (!label) return <MotionConfig reducedMotion="user">{control}</MotionConfig>;
  return (
    <MotionConfig reducedMotion="user">
      <div className={cn("flex items-start gap-3", disabled && "opacity-50", className)}>
        <span className="flex h-5 items-center">{control}</span>
        <div className="flex flex-col">
          <label htmlFor={switchId} className={"text-body text-ink " + (disabled ? "cursor-not-allowed" : "cursor-pointer")}>
            {label}
          </label>
          {description ? (
            <p id={descId} className="text-body text-muted-foreground">
              {description}
            </p>
          ) : null}
        </div>
      </div>
    </MotionConfig>
  );
}
