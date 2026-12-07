"use client";

import type { ComponentProps, ReactNode } from "react";
import { Dialog as DialogPrimitive } from "radix-ui";
import { MotionConfig, motion, type Transition, type Variants } from "motion/react";
import { X } from "lucide-react";
import { cn } from "@/lib/utils";
import { Button } from "@/components/joinery/button/button";

export const Sheet = DialogPrimitive.Root;
export const SheetTrigger = DialogPrimitive.Trigger;
export const SheetClose = DialogPrimitive.Close;

export type SheetSide = "right" | "left";

// Motion: the panel glides in from its edge on a spring (no bounce, it is a big surface), the scrim
// fades in, then head, body and footer settle 40 ms apart. Closing slides it back out to its edge
// in CSS so Radix can unmount right after. Reduced motion keeps fades only.
const GLIDE: Transition = { type: "spring", stiffness: 420, damping: 42, mass: 0.8 };
const SETTLE: Transition = { type: "spring", stiffness: 460, damping: 38 };

const panel: Variants = {
  closed: (side: SheetSide) => ({ opacity: 0, x: side === "right" ? 48 : -48 }),
  open: { opacity: 1, x: 0, transition: { ...GLIDE, opacity: { duration: 0.16 }, staggerChildren: 0.04, delayChildren: 0.06 } },
};
const part: Variants = {
  closed: { opacity: 0, y: 6 },
  open: { opacity: 1, y: 0, transition: SETTLE },
};

const EXIT: Record<SheetSide, string> = {
  right: "data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=closed]:slide-out-to-right-12 data-[state=closed]:duration-200",
  left: "data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=closed]:slide-out-to-left-12 data-[state=closed]:duration-200",
};

type Slots = {
  /** Title on the tray, above the body */
  title?: ReactNode;
  /** Muted text under the title */
  description?: ReactNode;
  /** Row on the tray under the body: actions on the right, the primary last */
  footer?: ReactNode;
  /** Controls in the head, left of the close button (a menu, an open-full-page link) */
  actions?: ReactNode;
  /** Shows the close button in the head (default true) */
  showClose?: boolean;
  /** Class of the white body card (it scrolls) */
  bodyClassName?: string;
};

function Shell({
  head,
  close,
  actions,
  footer,
  children,
  bodyClassName,
}: {
  head: ReactNode;
  close: ReactNode;
  actions?: ReactNode;
  footer?: ReactNode;
  children?: ReactNode;
  bodyClassName?: string;
}) {
  return (
    <>
      <motion.div variants={part} className="flex shrink-0 items-start gap-3 pt-2.5 pr-1.5 pb-2.5 pl-3.5">
        <div className="flex min-w-0 flex-1 flex-col gap-1">{head}</div>
        {actions ? <div className="flex shrink-0 items-center gap-1">{actions}</div> : null}
        {close}
      </motion.div>
      <motion.div variants={part} className={cn("min-h-0 flex-1 overflow-y-auto rounded-lg bg-surface p-4 text-body text-ink shadow-card", bodyClassName)}>
        {children}
      </motion.div>
      {footer ? (
        <motion.div variants={part} className="flex shrink-0 items-center justify-end gap-2 px-1 pt-2 pb-1">
          {footer}
        </motion.div>
      ) : null}
    </>
  );
}

const trayClass = "flex flex-col rounded-xl bg-tray p-1 shadow-popover";
const titleClass = "text-title text-ink";
const descriptionClass = "text-body text-muted-foreground";

function CloseIcon(props: ComponentProps<typeof Button>) {
  return <Button variant="ghost" iconOnly aria-label="Close" icon={<X />} {...props} />;
}

export type SheetPanelProps = Slots & {
  side?: SheetSide;
  children?: ReactNode;
  className?: string;
  /** Called by the close button of the static panel */
  onClose?: () => void;
};

/** The sheet look without the modal behaviour, for previews and split layouts. Give it a height. */
export function SheetPanel({ side = "right", title, description, footer, actions, showClose = true, onClose, bodyClassName, children, className }: SheetPanelProps) {
  return (
    <MotionConfig reducedMotion="user">
      <motion.div custom={side} variants={panel} initial="closed" animate="open" className={cn(trayClass, "h-140 w-100", className)}>
        <Shell
          bodyClassName={bodyClassName}
          footer={footer}
          actions={actions}
          close={showClose ? <CloseIcon onClick={onClose} /> : null}
          head={
            <>
              {title ? <p className={titleClass}>{title}</p> : null}
              {description ? <p className={descriptionClass}>{description}</p> : null}
            </>
          }
        >
          {children}
        </Shell>
      </motion.div>
    </MotionConfig>
  );
}

export type SheetContentProps = Omit<ComponentProps<typeof DialogPrimitive.Content>, "title"> &
  Slots & {
    /** The edge it slides from */
    side?: SheetSide;
  };

/**
 * A full-height panel 8 px from the edge of the viewport, over a scrim. Focus is trapped, Escape,
 * the scrim and the close button dismiss it. The body scrolls, head and footer stay put.
 */
export function SheetContent({
  side = "right",
  title,
  description,
  footer,
  actions,
  showClose = true,
  bodyClassName,
  children,
  className,
  ...props
}: SheetContentProps) {
  return (
    <DialogPrimitive.Portal>
      <MotionConfig reducedMotion="user">
        <DialogPrimitive.Overlay asChild>
          <motion.div
            className="fixed inset-0 z-50 bg-scrim data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=closed]:duration-200 motion-reduce:animate-none"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ duration: 0.22, ease: "easeOut" }}
          />
        </DialogPrimitive.Overlay>
        <DialogPrimitive.Content
          {...(description ? {} : { "aria-describedby": undefined })}
          asChild
          {...props}
        >
          <motion.div
            custom={side}
            variants={panel}
            initial="closed"
            animate="open"
            className={cn(
              trayClass,
              "fixed inset-y-2 z-50 w-[calc(100%-1rem)] max-w-100 outline-none will-change-transform motion-reduce:animate-none",
              side === "right" ? "right-2" : "left-2",
              EXIT[side],
              className,
            )}
          >
            <Shell
              bodyClassName={bodyClassName}
              footer={footer}
              actions={actions}
              close={
                showClose ? (
                  <DialogPrimitive.Close asChild>
                    <CloseIcon />
                  </DialogPrimitive.Close>
                ) : null
              }
              head={
                <>
                  {title ? (
                    <DialogPrimitive.Title className={titleClass}>{title}</DialogPrimitive.Title>
                  ) : (
                    <DialogPrimitive.Title className="sr-only">Panel</DialogPrimitive.Title>
                  )}
                  {description ? <DialogPrimitive.Description className={descriptionClass}>{description}</DialogPrimitive.Description> : null}
                </>
              }
            >
              {children}
            </Shell>
          </motion.div>
        </DialogPrimitive.Content>
      </MotionConfig>
    </DialogPrimitive.Portal>
  );
}
