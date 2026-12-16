"use client";

import { createContext, useContext, useState, type ComponentProps, type ReactNode } from "react";
import { Accordion as AccordionPrimitive } from "radix-ui";
import { MotionConfig, motion, type Transition, type Variants } from "motion/react";
import { ChevronDown } from "lucide-react";
import { cn } from "@/lib/utils";

// Motion: an opening section lifts onto a white card while its content grows on a height spring and
// fades up, the chevron turns on a spring. Closing folds the height back with a quicker fade, so
// the sections below slide up as one. Reduced motion keeps the height change and the fades.
const SETTLE: Transition = { type: "spring", stiffness: 460, damping: 40 };
const TURN: Transition = { type: "spring", stiffness: 520, damping: 30, mass: 0.6 };

const panel: Variants = {
  closed: { height: 0, opacity: 0, transition: { ...SETTLE, opacity: { duration: 0.12 } } },
  open: { height: "auto", opacity: 1, transition: { ...SETTLE, opacity: { duration: 0.2, delay: 0.04 } } },
};

/** Values of the open sections, and the value of the section being rendered */
const OpenValues = createContext<string[]>([]);
const ItemValue = createContext("");

export type AccordionEntry = {
  value: string;
  title: ReactNode;
  content: ReactNode;
  disabled?: boolean;
};

type Shared = {
  /** Sections to render. Leave out to compose AccordionItem children instead. */
  items?: AccordionEntry[];
  className?: string;
  children?: ReactNode;
  disabled?: boolean;
  dir?: "ltr" | "rtl";
};

export type AccordionProps = Shared &
  (
    | {
        /** "single": one section open at a time. "multiple": any number. */
        type?: "single";
        value?: string;
        defaultValue?: string;
        onValueChange?: (value: string) => void;
        /** Single only: the open section can be closed again (default true) */
        collapsible?: boolean;
      }
    | {
        type: "multiple";
        value?: string[];
        defaultValue?: string[];
        onValueChange?: (value: string[]) => void;
        collapsible?: never;
      }
  );

/** Sections on a grey tray: the open one sits on a white card. Built on Radix Accordion. */
export function Accordion(props: AccordionProps) {
  const { items, className, children, disabled, dir } = props;
  const toList = (v: string | string[] | undefined) => (v === undefined ? [] : Array.isArray(v) ? v : v ? [v] : []);
  const [inner, setInner] = useState<string[]>(toList(props.defaultValue));
  const open = props.value !== undefined ? toList(props.value) : inner;

  const body = items
    ? items.map((i) => (
        <AccordionItem key={i.value} value={i.value} disabled={i.disabled}>
          <AccordionTrigger>{i.title}</AccordionTrigger>
          <AccordionContent>{i.content}</AccordionContent>
        </AccordionItem>
      ))
    : children;

  const rootClass = cn("flex w-full flex-col gap-px rounded-xl bg-tray p-1", className);
  const shared = { "data-slot": "accordion", className: rootClass, disabled, dir };

  return (
    <MotionConfig reducedMotion="user">
      <OpenValues value={open}>
        {props.type === "multiple" ? (
          <AccordionPrimitive.Root
            {...shared}
            type="multiple"
            value={props.value}
            defaultValue={props.defaultValue}
            onValueChange={(v) => {
              setInner(v);
              props.onValueChange?.(v);
            }}
          >
            {body}
          </AccordionPrimitive.Root>
        ) : (
          <AccordionPrimitive.Root
            {...shared}
            type="single"
            collapsible={props.collapsible ?? true}
            value={props.value}
            defaultValue={props.defaultValue}
            onValueChange={(v) => {
              setInner(toList(v));
              props.onValueChange?.(v);
            }}
          >
            {body}
          </AccordionPrimitive.Root>
        )}
      </OpenValues>
    </MotionConfig>
  );
}

export function AccordionItem({ value, className, ...props }: ComponentProps<typeof AccordionPrimitive.Item>) {
  return (
    <ItemValue value={value}>
      <AccordionPrimitive.Item
        value={value}
        className={cn(
          "rounded-lg transition-[background-color,box-shadow] duration-200 ease-out data-[state=open]:bg-surface data-[state=open]:shadow-card",
          className,
        )}
        {...props}
      />
    </ItemValue>
  );
}

export type AccordionTriggerProps = ComponentProps<typeof AccordionPrimitive.Trigger> & {
  /** Leading icon (lucide), grey */
  icon?: ReactNode;
  /** Muted text before the chevron, e.g. a count or the current value */
  hint?: ReactNode;
};

export function AccordionTrigger({ icon, hint, className, children, ...props }: AccordionTriggerProps) {
  const open = useContext(OpenValues).includes(useContext(ItemValue));
  return (
    <AccordionPrimitive.Header className="flex">
      <AccordionPrimitive.Trigger
        className={
          "text-body font-medium " +
          cn(
            "flex h-10 flex-1 items-center gap-2 rounded-lg px-3 text-left text-ink outline-none transition-[background-color,scale] duration-150",
            "hover:bg-subtle data-[state=open]:hover:bg-transparent focus-visible:ring-2 focus-visible:ring-focus active:scale-[0.995] motion-reduce:transition-none",
            "disabled:pointer-events-none disabled:opacity-50 [&_svg]:size-4 [&_svg]:shrink-0 [&_svg]:text-muted-foreground",
            className,
          )
        }
        {...props}
      >
        {icon}
        <span className="min-w-0 flex-1 truncate">{children}</span>
        {hint ? <span className="shrink-0 text-body font-normal text-muted-foreground">{hint}</span> : null}
        <motion.span aria-hidden initial={false} animate={{ rotate: open ? 180 : 0 }} transition={TURN} className="flex">
          <ChevronDown />
        </motion.span>
      </AccordionPrimitive.Trigger>
    </AccordionPrimitive.Header>
  );
}

/** The section body. Stays mounted so its height can spring; closed content is inert. */
export function AccordionContent({ className, children, ...props }: Omit<ComponentProps<typeof AccordionPrimitive.Content>, "forceMount">) {
  const open = useContext(OpenValues).includes(useContext(ItemValue));
  return (
    <AccordionPrimitive.Content forceMount asChild {...props}>
      <motion.div initial={false} animate={open ? "open" : "closed"} variants={panel} inert={!open} className="overflow-hidden">
        <motion.div
          initial={false}
          animate={{ y: open ? 0 : -4 }}
          transition={SETTLE}
          className={"text-body " + cn("px-3 pb-3 text-muted-foreground", className)}
        >
          {children}
        </motion.div>
      </motion.div>
    </AccordionPrimitive.Content>
  );
}
