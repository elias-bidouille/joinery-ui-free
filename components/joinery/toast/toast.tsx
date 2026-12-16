"use client";

import { useCallback, useEffect, useLayoutEffect, useRef, useState, type ComponentProps, type ReactNode } from "react";
import { AnimatePresence, MotionConfig, motion, type Transition } from "motion/react";
import { X } from "lucide-react";
import { cn } from "@/lib/utils";
import { Badge, type BadgeTone } from "@/components/joinery/badge/badge";
import { Button } from "@/components/joinery/button/button";

export type ToastData = {
  /** Unique id, used as key and passed to onDismiss */
  id: string;
  /** Short source label in a pill on the tray, e.g. "Deploy" */
  label?: string;
  /** Pill tone */
  tone?: BadgeTone;
  title: ReactNode;
  description?: ReactNode;
  /** One secondary action under the text */
  action?: { label: string; onClick?: () => void };
};

export type ToastProps = Omit<ComponentProps<"div">, "title" | "id"> &
  Omit<ToastData, "id"> & {
    /** Shows the close button and calls back when clicked */
    onDismiss?: () => void;
  };

// Motion: a toast arrives on a spring with a blur that clears; in a stack the older toasts
// step back (12 px lower, 5 % smaller), hovering the stack fans them out, the front toast can be
// swiped away sideways and keeps flying the way it was thrown. With a duration, the front toast
// leaves on its own once its time is up; the clock holds while the stack is hovered or focused.
// Reduced motion keeps plain fades.
const SPRING: Transition = { type: "spring", stiffness: 420, damping: 34, mass: 0.8 };
const ARRIVE = { opacity: 0, y: -18, scale: 0.96, filter: "blur(4px)" };

function ToastBody({ label, tone = "neutral", title, description, action, onDismiss }: Omit<ToastProps, keyof ComponentProps<"div"> | "title"> & { title: ReactNode }) {
  return (
    <>
      {/* no label and no close button: no empty head band, the card sits right on the tray edge */}
      {label || onDismiss ? (
        <div className="flex min-h-9 items-center gap-2 pt-0.5 pr-0.5 pb-1.5 pl-2">
          <div className="flex min-w-0 flex-1">{label && <Badge tone={tone}>{label}</Badge>}</div>
          {onDismiss && <Button variant="ghost" iconOnly icon={<X />} aria-label="Dismiss" onClick={onDismiss} />}
        </div>
      ) : null}
      <div className="flex flex-col gap-3 rounded-lg bg-surface px-3.5 pt-3 pb-3.5 shadow-card">
        <div className="flex flex-col gap-0.5">
          <p className="text-title text-ink">{title}</p>
          {description && <p className="text-body text-muted-foreground">{description}</p>}
        </div>
        {action && (
          <Button className="self-start" onClick={action.onClick}>
            {action.label}
          </Button>
        )}
      </div>
    </>
  );
}

export function Toast({ label, tone = "neutral", title, description, action, onDismiss, className, ...props }: ToastProps) {
  return (
    <MotionConfig reducedMotion="user">
      <motion.div
        role="status"
        aria-live="polite"
        initial={ARRIVE}
        animate={{ opacity: 1, y: 0, scale: 1, filter: "blur(0px)" }}
        transition={SPRING}
        className={cn("w-full max-w-[380px] rounded-xl bg-tray p-1 shadow-card", className)}
        {...(props as ComponentProps<typeof motion.div>)}
      >
        <ToastBody label={label} tone={tone} title={title} description={description} action={action} onDismiss={onDismiss} />
      </motion.div>
    </MotionConfig>
  );
}

export type ToastStackProps = Omit<ComponentProps<"div">, "children"> & {
  /** Newest first. The first toast is in front, the next ones peek behind it. */
  toasts: ToastData[];
  onDismiss?: (id: string) => void;
  /** Toasts drawn, front one included */
  visible?: number;
  /** Auto-dismiss the front toast after this many ms (paused while hovered or focused). Needs onDismiss. */
  duration?: number;
};

const PEEK = 12;
/** Wall time for the auto-dismiss clock (read in effects only) */
const clock = () => Date.now();
const GAP = 8;

/** Reports its height so the stack can lay toasts out when it fans open */
function Measured({ id, onHeight, children }: { id: string; onHeight: (id: string, h: number) => void; children: ReactNode }) {
  const ref = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    // + 8: the card padding around the measured content
    const ro = new ResizeObserver(() => onHeight(id, el.offsetHeight + 8));
    ro.observe(el);
    return () => ro.disconnect();
  }, [id, onHeight]);
  return <div ref={ref}>{children}</div>;
}

/** Cards behind the front toast peek 12 px lower each and shrink 5 percent each; hover fans them out. */
export function ToastStack({ toasts, onDismiss, visible = 3, duration, className, ...props }: ToastStackProps) {
  const shown = toasts.slice(0, Math.max(1, visible));
  const [open, setOpen] = useState(false);
  // Which way each swiped toast was thrown, so it leaves in that direction
  const [flung, setFlung] = useState<Record<string, number>>({});
  const frontId = shown[0]?.id;
  // The clock of the front toast: restarts for each new front toast, holds while the stack is open
  const left = useRef(duration ?? 0);
  useEffect(() => {
    left.current = duration ?? 0;
  }, [frontId, duration]);
  useEffect(() => {
    if (!duration || !frontId || !onDismiss || open) return;
    const start = clock();
    const t = setTimeout(() => onDismiss(frontId), Math.max(0, left.current));
    return () => {
      clearTimeout(t);
      left.current -= clock() - start;
    };
  }, [frontId, duration, onDismiss, open]);
  const [heights, setHeights] = useState<Record<string, number>>({});
  const onHeight = useCallback((id: string, h: number) => setHeights((p) => (p[id] === h ? p : { ...p, [id]: h })), []);
  if (!shown.length) return null;

  const front = heights[shown[0].id] ?? 0;
  // Stack positions: collapsed, each card peeks 12 px lower; open, cards sit one under another
  const tops = shown.reduce<number[]>((acc, t, i) => [...acc, i === 0 ? 0 : acc[i - 1] + (heights[shown[i - 1].id] ?? front) + GAP], []);
  const offset = shown.length ? tops[shown.length - 1] + (heights[shown[shown.length - 1].id] ?? front) + GAP : 0;
  const place = shown.map((_, i) => ({ y: open ? tops[i] : i * PEEK, scale: open ? 1 : 1 - i * 0.05 }));
  const height = open ? offset - GAP : front + (shown.length - 1) * PEEK;

  return (
    <MotionConfig reducedMotion="user">
      <div
        // A set width: the toasts inside are absolutely placed, so the stack cannot size from them
        className={cn("w-[380px] max-w-full", className)}
        onMouseEnter={() => setOpen(true)}
        onMouseLeave={() => setOpen(false)}
        onFocus={() => setOpen(true)}
        onBlur={(e) => !e.currentTarget.contains(e.relatedTarget) && setOpen(false)}
        {...props}
      >
        <motion.div className="relative" initial={false} animate={{ height }} transition={SPRING}>
          <AnimatePresence initial={false} custom={flung}>
            {shown.map((t, i) => {
              const isFront = i === 0;
              const showContent = isFront || open;
              return (
                <motion.div
                  key={t.id}
                  layout="position"
                  aria-hidden={!showContent || undefined}
                  custom={flung}
                  variants={{
                    gone: (thrown: Record<string, number>) =>
                      thrown[t.id]
                        ? { opacity: 0, x: thrown[t.id] * 420, transition: { ...SPRING, opacity: { duration: 0.2 } } }
                        : { opacity: 0, scale: 0.94, filter: "blur(2px)", transition: { duration: 0.18 } },
                  }}
                  initial={ARRIVE}
                  animate={{ opacity: 1, y: place[i].y, scale: place[i].scale, filter: "blur(0px)" }}
                  exit="gone"
                  transition={SPRING}
                  drag={isFront && onDismiss ? "x" : false}
                  dragConstraints={{ left: 0, right: 0 }}
                  dragElastic={0.5}
                  onDragEnd={(_, info) => {
                    if (Math.abs(info.offset.x) > 80 || Math.abs(info.velocity.x) > 600) {
                      setFlung((f) => ({ ...f, [t.id]: Math.sign(info.offset.x || info.velocity.x) }));
                      onDismiss?.(t.id);
                    }
                  }}
                  style={{ zIndex: 30 - i }}
                  className="absolute inset-x-0 top-0 origin-bottom touch-pan-y"
                >
                  <motion.div
                    initial={false}
                    animate={{ height: showContent ? "auto" : front || "auto" }}
                    transition={SPRING}
                    className="overflow-hidden rounded-xl bg-tray p-1 shadow-card"
                    role={showContent ? "status" : undefined}
                    aria-live={isFront ? "polite" : undefined}
                  >
                    <Measured id={t.id} onHeight={onHeight}>
                      <motion.div initial={false} animate={{ opacity: showContent ? 1 : 0 }} transition={{ duration: 0.18 }}>
                        <ToastBody {...t} onDismiss={onDismiss && showContent ? () => onDismiss(t.id) : undefined} />
                      </motion.div>
                    </Measured>
                  </motion.div>
                </motion.div>
              );
            })}
          </AnimatePresence>
        </motion.div>
      </div>
    </MotionConfig>
  );
}

/** Small state helper: push toasts (newest first), dismiss them, cap the queue. */
export function useToasts(initial: ToastData[] = [], limit = 5) {
  const [toasts, setToasts] = useState<ToastData[]>(initial);
  const push = useCallback(
    (toast: Omit<ToastData, "id"> & { id?: string }) => {
      const id = toast.id ?? Math.random().toString(36).slice(2);
      setToasts((list) => [{ ...toast, id }, ...list].slice(0, limit));
      return id;
    },
    [limit],
  );
  const dismiss = useCallback((id: string) => setToasts((list) => list.filter((t) => t.id !== id)), []);
  const clear = useCallback(() => setToasts([]), []);
  return { toasts, push, dismiss, clear };
}
