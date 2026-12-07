"use client";

import type { ComponentProps, ReactNode, Ref } from "react";
import { Dialog as DialogPrimitive } from "radix-ui";
import { MotionConfig, motion, type Transition, type Variants } from "motion/react";
import { X } from "lucide-react";
import { cn } from "@/lib/utils";
import { Button } from "@/components/joinery/button/button";

export const Dialog = DialogPrimitive.Root;
export const DialogTrigger = DialogPrimitive.Trigger;
export const DialogClose = DialogPrimitive.Close;

// Motion: the dialog springs open out of its trigger (it grows from the button you pressed, with a
// blur that clears), the scrim fades in, then head, card and footer settle in 40 ms apart.
// Closing is a quick CSS fade so Radix can unmount right after. Reduced motion keeps fades only.
const POP: Transition = { type: "spring", stiffness: 480, damping: 34, mass: 0.7 };
const SETTLE: Transition = { type: "spring", stiffness: 460, damping: 38 };

const tray: Variants = {
  closed: { opacity: 0, scale: 0.94, y: 8, filter: "blur(6px)" },
  open: { opacity: 1, scale: 1, y: 0, filter: "blur(0px)", transition: { ...POP, staggerChildren: 0.04, delayChildren: 0.05 } },
};
const part: Variants = {
  closed: { opacity: 0, y: 6 },
  open: { opacity: 1, y: 0, transition: SETTLE },
};

type Slots = {
  /** Title on the tray, above the card */
  title?: ReactNode;
  /** Muted text under the title */
  description?: ReactNode;
  /** Row on the tray under the card: actions on the right, the primary last */
  footer?: ReactNode;
  /** Shows the close button in the head (default true) */
  showClose?: boolean;
};

function Shell({
  head,
  close,
  footer,
  children,
  className,
  ref,
}: {
  head: ReactNode;
  close: ReactNode;
  footer?: ReactNode;
  children?: ReactNode;
  className?: string;
  ref?: Ref<HTMLDivElement>;
}) {
  return (
    <motion.div
      ref={ref}
      variants={tray}
      initial="closed"
      animate="open"
      className={cn("flex w-full max-w-120 flex-col rounded-xl bg-tray p-1 shadow-popover", className)}
    >
      <motion.div variants={part} className="flex items-start gap-3 pt-2.5 pr-1.5 pb-2.5 pl-3.5">
        <div className="flex min-w-0 flex-1 flex-col gap-1">{head}</div>
        {close}
      </motion.div>
      {children ? (
        <motion.div variants={part} className="rounded-lg bg-surface p-4 text-body text-ink shadow-card">
          {children}
        </motion.div>
      ) : null}
      {footer ? (
        <motion.div variants={part} className="flex items-center justify-end gap-2 px-1 pt-2 pb-1">
          {footer}
        </motion.div>
      ) : null}
    </motion.div>
  );
}

/**
 * Puts the transform origin of the dialog on the control that opened it (still focused when the
 * dialog mounts, before Radix moves focus inside), so it grows out of that button. Else the centre.
 */
function originFromTrigger(el: HTMLDivElement | null) {
  // a callback ref: the portal attaches the tray a render after the dialog opens
  const trigger = el && document.activeElement;
  if (!el || !trigger || trigger === document.body || el.contains(trigger)) return;
  const t = trigger.getBoundingClientRect();
  // the tray is centred in the viewport: its untransformed box, from its layout size
  const left = (window.innerWidth - el.offsetWidth) / 2;
  const top = (window.innerHeight - el.offsetHeight) / 2;
  el.style.transformOrigin = `${t.left + t.width / 2 - left}px ${t.top + t.height / 2 - top}px`;
}

const titleClass = "text-title text-ink";
const descriptionClass = "text-body text-muted-foreground";

function CloseIcon(props: ComponentProps<typeof Button>) {
  return <Button variant="ghost" iconOnly aria-label="Close" icon={<X />} {...props} />;
}

export type DialogPanelProps = Slots & {
  children?: ReactNode;
  className?: string;
  /** Called by the close button of the static panel */
  onClose?: () => void;
};

/** The dialog look without the modal behaviour, for previews and inline use. */
export function DialogPanel({ title, description, footer, showClose = true, onClose, children, className }: DialogPanelProps) {
  return (
    <MotionConfig reducedMotion="user">
      <Shell
        className={className}
        footer={footer}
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
    </MotionConfig>
  );
}

export type DialogContentProps = Omit<ComponentProps<typeof DialogPrimitive.Content>, "title"> & Slots;

/** Modal tray and card over a scrim. Focus is trapped, Escape and the close button dismiss it. */
export function DialogContent({ title, description, footer, showClose = true, children, className, ...props }: DialogContentProps) {
  return (
    <DialogPrimitive.Portal>
      <MotionConfig reducedMotion="user">
        <DialogPrimitive.Overlay asChild>
          <motion.div
            className="fixed inset-0 z-50 bg-scrim data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=closed]:duration-150 motion-reduce:animate-none"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ duration: 0.22, ease: "easeOut" }}
          />
        </DialogPrimitive.Overlay>
        <DialogPrimitive.Content
          {...(description ? {} : { "aria-describedby": undefined })}
          className={cn(
            "fixed top-1/2 left-1/2 z-50 w-[calc(100%-2rem)] max-w-120 -translate-x-1/2 -translate-y-1/2 outline-none",
            "data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=closed]:zoom-out-[0.97] data-[state=closed]:duration-150 motion-reduce:animate-none",
          )}
          {...props}
        >
          <Shell
            ref={originFromTrigger}
            className={className}
            footer={footer}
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
                  <DialogPrimitive.Title className="sr-only">Dialog</DialogPrimitive.Title>
                )}
                {description ? <DialogPrimitive.Description className={descriptionClass}>{description}</DialogPrimitive.Description> : null}
              </>
            }
          >
            {children}
          </Shell>
        </DialogPrimitive.Content>
      </MotionConfig>
    </DialogPrimitive.Portal>
  );
}
