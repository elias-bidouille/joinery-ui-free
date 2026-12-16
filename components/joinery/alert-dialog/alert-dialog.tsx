"use client";

import { useId, useState, type ComponentProps, type ReactNode } from "react";
import { AlertDialog as AlertDialogPrimitive } from "radix-ui";
import { AnimatePresence, MotionConfig, motion, type Transition } from "motion/react";
import { cn } from "@/lib/utils";
import { Button } from "@/components/joinery/button/button";
import { DialogPanel } from "@/components/joinery/dialog/dialog";
import { Field } from "@/components/joinery/field/field";
import { Input } from "@/components/joinery/input/input";

export const AlertDialog = AlertDialogPrimitive.Root;
export const AlertDialogTrigger = AlertDialogPrimitive.Trigger;

export type AlertDialogTone = "default" | "destructive";

type ConfirmProps = {
  /** The question, e.g. "Delete the Northwind workspace?" */
  title: ReactNode;
  /** What happens, in one or two short sentences */
  description?: ReactNode;
  /** "destructive": the confirm button is the soft red Button */
  tone?: AlertDialogTone;
  /** Label of the confirm button */
  confirmLabel?: ReactNode;
  /** Label of the cancel button */
  cancelLabel?: ReactNode;
  /** Called when the user confirms */
  onConfirm?: () => void;
  /** When set, the user must type this exact text before the confirm button turns on */
  confirmText?: string;
  /** Extra content in the white card, above the type-to-confirm field */
  children?: ReactNode;
  /** Class of the tray (max width 480 px) */
  className?: string;
};

// Motion: the modal is the Dialog's (it springs out of its trigger). While you type the confirm
// text, a check draws itself at the end of the field the moment it matches, and leaves as soon
// as it no longer does. Reduced motion keeps fades only.
const POP: Transition = { type: "spring", stiffness: 560, damping: 30, mass: 0.6 };
const DRAW: Transition = { type: "spring", stiffness: 300, damping: 26 };

type ConfirmInputProps = ComponentProps<typeof Input> & { matched: boolean };

/** The Input of the type-to-confirm field, with a check that draws itself once the text matches. */
function ConfirmInput({ matched, ...props }: ConfirmInputProps) {
  return (
    <div className="relative">
      <Input inputClassName="pr-6" {...props} />
      <AnimatePresence initial={false}>
        {matched ? (
          <motion.svg
            key="ok"
            viewBox="0 0 16 16"
            fill="none"
            aria-hidden
            initial={{ opacity: 0, scale: 0.6 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.6, transition: { duration: 0.12, ease: "easeOut" } }}
            transition={POP}
            className="pointer-events-none absolute top-1/2 right-2.5 -mt-2 size-4 text-success"
          >
            <motion.path
              d="M3.5 8.5l3 3 6-7"
              stroke="currentColor"
              strokeWidth={1.6}
              strokeLinecap="round"
              strokeLinejoin="round"
              initial={{ pathLength: 0 }}
              animate={{ pathLength: 1 }}
              transition={DRAW}
            />
          </motion.svg>
        ) : null}
      </AnimatePresence>
    </div>
  );
}

/** The type-to-confirm field and whether it matches. */
function useConfirmField(confirmText?: string) {
  const id = useId();
  const [typed, setTyped] = useState("");
  const ok = !confirmText || typed.trim() === confirmText;
  const field = confirmText ? (
    <Field
      id={id}
      label={`Type ${confirmText} to confirm`}
    >
      <ConfirmInput
        matched={ok}
        value={typed}
        onChange={(e) => setTyped(e.target.value)}
        autoComplete="off"
        spellCheck={false}
        placeholder={confirmText}
      />
    </Field>
  ) : null;
  return { ok, field };
}

function Body({ children, field }: { children?: ReactNode; field: ReactNode }) {
  return (
    <div className="flex flex-col gap-3">
      {children}
      {field}
    </div>
  );
}

function confirmVariant(tone: AlertDialogTone) {
  return tone === "destructive" ? "destructive" : "primary";
}

export type AlertDialogContentProps = Omit<ComponentProps<typeof AlertDialogPrimitive.Content>, "title" | "children"> & ConfirmProps;

/**
 * The confirm modal: the dialog look (tray, white card, footer on the tray) without a close button.
 * Focus lands on Cancel, Escape cancels, a click on the scrim does nothing.
 */
export function AlertDialogContent({
  title,
  description,
  tone = "default",
  confirmLabel = "Confirm",
  cancelLabel = "Cancel",
  onConfirm,
  confirmText,
  children,
  className,
  ...props
}: AlertDialogContentProps) {
  const { ok, field } = useConfirmField(confirmText);
  return (
    <AlertDialogPrimitive.Portal>
      <MotionConfig reducedMotion="user">
        <AlertDialogPrimitive.Overlay asChild>
          <motion.div
            className="fixed inset-0 z-50 bg-scrim data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=closed]:duration-150 motion-reduce:animate-none"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ duration: 0.22, ease: "easeOut" }}
          />
        </AlertDialogPrimitive.Overlay>
        <AlertDialogPrimitive.Content
          {...(description ? {} : { "aria-describedby": undefined })}
          className={cn(
            "fixed top-1/2 left-1/2 z-50 w-[calc(100%-2rem)] max-w-120 -translate-x-1/2 -translate-y-1/2 outline-none",
            "data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=closed]:zoom-out-[0.97] data-[state=closed]:duration-150 motion-reduce:animate-none",
          )}
          {...props}
        >
          <DialogPanel
            className={className}
            showClose={false}
            title={
              <AlertDialogPrimitive.Title asChild>
                <span>{title}</span>
              </AlertDialogPrimitive.Title>
            }
            description={
              description ? (
                <AlertDialogPrimitive.Description asChild>
                  <span>{description}</span>
                </AlertDialogPrimitive.Description>
              ) : undefined
            }
            footer={
              <>
                <AlertDialogPrimitive.Cancel asChild>
                  <Button variant="ghost" className="text-muted-foreground">
                    {cancelLabel}
                  </Button>
                </AlertDialogPrimitive.Cancel>
                <AlertDialogPrimitive.Action asChild>
                  <Button variant={confirmVariant(tone)} disabled={!ok} onClick={onConfirm}>
                    {confirmLabel}
                  </Button>
                </AlertDialogPrimitive.Action>
              </>
            }
          >
            {children || field ? <Body field={field}>{children}</Body> : null}
          </DialogPanel>
        </AlertDialogPrimitive.Content>
      </MotionConfig>
    </AlertDialogPrimitive.Portal>
  );
}

export type AlertDialogPanelProps = ConfirmProps & {
  /** Called by the cancel button of the static panel */
  onCancel?: () => void;
};

/** The alert dialog look without the modal behaviour, for previews and inline use. */
export function AlertDialogPanel({
  title,
  description,
  tone = "default",
  confirmLabel = "Confirm",
  cancelLabel = "Cancel",
  onConfirm,
  onCancel,
  confirmText,
  children,
  className,
}: AlertDialogPanelProps) {
  const { ok, field } = useConfirmField(confirmText);
  return (
    <DialogPanel
      className={className}
      showClose={false}
      title={title}
      description={description}
      footer={
        <>
          <Button variant="ghost" className="text-muted-foreground" onClick={onCancel}>
            {cancelLabel}
          </Button>
          <Button variant={confirmVariant(tone)} disabled={!ok} onClick={onConfirm}>
            {confirmLabel}
          </Button>
        </>
      }
    >
      {children || field ? <Body field={field}>{children}</Body> : null}
    </DialogPanel>
  );
}
