"use client";

import { createContext, useContext, useId, useState, type ComponentProps, type ReactNode } from "react";
import { ContextMenu as ContextMenuPrimitive } from "radix-ui";
import { LayoutGroup, MotionConfig, motion, type Transition, type Variants } from "motion/react";
import { ChevronRight } from "lucide-react";
import { cn } from "@/lib/utils";
import { Kbd } from "@/components/joinery/kbd/kbd";

export const ContextMenu = ContextMenuPrimitive.Root;
export const ContextMenuTrigger = ContextMenuPrimitive.Trigger;
export const ContextMenuGroup = ContextMenuPrimitive.Group;
export const ContextMenuRadioGroup = ContextMenuPrimitive.RadioGroup;
export const ContextMenuSub = ContextMenuPrimitive.Sub;

// Motion: the same as Dropdown menu. The list springs out of the pointer (scale, lift and a blur
// that clears), rows cascade in 25 ms apart, the highlight glides from row to row, checks draw
// themselves. A submenu springs out sideways. Closing is a quick CSS fade so Radix can unmount right
// after. Reduced motion keeps fades only.
const POP: Transition = { type: "spring", stiffness: 560, damping: 34, mass: 0.6 };
const GLIDE: Transition = { type: "spring", stiffness: 700, damping: 46, mass: 0.5 };

const list: Variants = {
  closed: { opacity: 0, scale: 0.94, y: -4, filter: "blur(4px)" },
  open: { opacity: 1, scale: 1, y: 0, x: 0, filter: "blur(0px)", transition: { ...POP, staggerChildren: 0.025, delayChildren: 0.03 } },
};
const sideways: Variants = {
  closed: { opacity: 0, scale: 0.96, x: -4, filter: "blur(4px)" },
  open: list.open,
};
const row: Variants = {
  closed: { opacity: 0, y: -3 },
  open: { opacity: 1, y: 0, transition: { type: "spring", stiffness: 500, damping: 36 } },
};

const EXIT = "data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=closed]:zoom-out-[0.97] data-[state=closed]:duration-100";

/** Shared panel look of the menu and its submenus, the same as Dropdown menu. */
export const contextMenuContentClassName = "z-50 flex min-w-54 flex-col gap-px rounded-lg bg-overlay p-1 shadow-popover outline-none will-change-transform";

// Each open list gets its own id, so the gliding highlight never jumps between two lists
const MenuId = createContext("menu");

function Inner({ id, children }: { id: string; children: ReactNode }) {
  return (
    <MotionConfig reducedMotion="user">
      <MenuId value={id}>
        <LayoutGroup id={id}>{children}</LayoutGroup>
      </MenuId>
    </MotionConfig>
  );
}

export type ContextMenuContentProps = ComponentProps<typeof ContextMenuPrimitive.Content>;

/** The floating list at the pointer: single edge, 10 px radius, popover shadow, 4 px padding. */
export function ContextMenuContent({ className, children, ...props }: ContextMenuContentProps) {
  const id = useId();
  return (
    <ContextMenuPrimitive.Portal>
      <ContextMenuPrimitive.Content data-slot="context-menu" asChild {...props}>
        <motion.div
          variants={list}
          initial="closed"
          animate="open"
          className={cn(contextMenuContentClassName, "origin-(--radix-context-menu-content-transform-origin)", EXIT, className)}
        >
          <Inner id={id}>{children}</Inner>
        </motion.div>
      </ContextMenuPrimitive.Content>
    </ContextMenuPrimitive.Portal>
  );
}

export function ContextMenuSubContent({ className, children, sideOffset = 6, ...props }: ComponentProps<typeof ContextMenuPrimitive.SubContent>) {
  const id = useId();
  return (
    <ContextMenuPrimitive.Portal>
      <ContextMenuPrimitive.SubContent sideOffset={sideOffset} alignOffset={-4} asChild {...props}>
        <motion.div
          variants={sideways}
          initial="closed"
          animate="open"
          className={cn(contextMenuContentClassName, "min-w-44 origin-(--radix-context-menu-content-transform-origin)", EXIT, className)}
        >
          <Inner id={id}>{children}</Inner>
        </motion.div>
      </ContextMenuPrimitive.SubContent>
    </ContextMenuPrimitive.Portal>
  );
}

/** The soft fill under the highlighted row; one per list, it slides to the row you point at. */
function Glide({ on, danger }: { on: boolean; danger?: boolean }) {
  const id = useContext(MenuId);
  return on ? (
    <motion.span layoutId={`${id}-glide`} transition={GLIDE} aria-hidden className={cn("absolute inset-0 -z-10 rounded-sm", danger ? "bg-danger-soft" : "bg-subtle")} />
  ) : null;
}

/** Tracks Radix's highlight (it moves focus to the highlighted row) to place the glide. */
function useHighlight() {
  const [on, setOn] = useState(false);
  return { on, bind: { onFocus: () => setOn(true), onBlur: () => setOn(false) } };
}

function DrawnCheck() {
  return (
    <svg viewBox="0 0 16 16" fill="none" className="text-ink!" aria-hidden>
      <motion.path
        d="M3.5 8.5l3 3 6-7"
        stroke="currentColor"
        strokeWidth={1.6}
        strokeLinecap="round"
        strokeLinejoin="round"
        initial={{ pathLength: 0 }}
        animate={{ pathLength: 1 }}
        transition={{ type: "spring", stiffness: 300, damping: 26 }}
      />
    </svg>
  );
}

/** Small grey title at the top of the list or of a group. */
export function ContextMenuLabel({ className, ...props }: ComponentProps<typeof ContextMenuPrimitive.Label>) {
  return (
    <ContextMenuPrimitive.Label asChild {...props}>
      <motion.div variants={row} className={"text-small font-medium " + cn("px-2.5 pt-1.5 pb-1 text-placeholder", className)}>
        {props.children}
      </motion.div>
    </ContextMenuPrimitive.Label>
  );
}

export function ContextMenuSeparator({ className, ...props }: ComponentProps<typeof ContextMenuPrimitive.Separator>) {
  return (
    <ContextMenuPrimitive.Separator asChild {...props}>
      <motion.div variants={row} className={cn("my-[3px] h-px bg-border", className)} />
    </ContextMenuPrimitive.Separator>
  );
}

/** Shared row look, the same as Dropdown menu rows. */
export const contextMenuItemClassName =
  "group relative isolate flex h-8 cursor-default select-none items-center gap-2 rounded-sm px-2.5 text-muted-foreground outline-none transition-colors duration-150 " +
  "data-highlighted:text-ink data-[state=open]:text-ink data-disabled:pointer-events-none data-disabled:opacity-50 " +
  "[&_svg]:size-4 [&_svg]:shrink-0 [&_svg]:text-muted-foreground [&_svg]:transition-colors [&_svg]:duration-150 data-highlighted:[&_svg]:text-ink";

const dangerClass = "text-danger data-highlighted:text-danger [&_svg]:text-danger data-highlighted:[&_svg]:text-danger";

function Shortcut({ shortcut }: { shortcut?: string }) {
  return shortcut ? <Kbd className="ml-auto">{shortcut}</Kbd> : null;
}

export type ContextMenuItemProps = ComponentProps<typeof ContextMenuPrimitive.Item> & {
  /** Leading icon (lucide) */
  icon?: ReactNode;
  /** Keyboard shortcut on the right, in a Kbd, e.g. "⌘D" */
  shortcut?: string;
  /** Danger rows are red: delete, remove, revoke */
  tone?: "default" | "danger";
};

export function ContextMenuItem({ icon, shortcut, tone = "default", className, children, ...props }: ContextMenuItemProps) {
  const hl = useHighlight();
  return (
    <ContextMenuPrimitive.Item asChild {...props}>
      <motion.div variants={row} {...hl.bind} className={"text-body " + cn(contextMenuItemClassName, tone === "danger" && dangerClass, className)}>
        <Glide on={hl.on} danger={tone === "danger"} />
        {icon}
        <span className="min-w-0 flex-1 truncate">{children}</span>
        <Shortcut shortcut={shortcut} />
      </motion.div>
    </ContextMenuPrimitive.Item>
  );
}

export type ContextMenuSubTriggerProps = ComponentProps<typeof ContextMenuPrimitive.SubTrigger> & {
  /** Leading icon (lucide) */
  icon?: ReactNode;
};

/** A row that opens a submenu, with a chevron on the right. Right arrow opens it, left closes it. */
export function ContextMenuSubTrigger({ icon, className, children, ...props }: ContextMenuSubTriggerProps) {
  const hl = useHighlight();
  return (
    <ContextMenuPrimitive.SubTrigger asChild {...props}>
      <motion.div variants={row} {...hl.bind} className={"text-body " + cn(contextMenuItemClassName, "data-[state=open]:[&_svg]:text-ink", className)}>
        <Glide on={hl.on} />
        {icon}
        <span className="min-w-0 flex-1 truncate">{children}</span>
        <ChevronRight className="ml-auto" />
      </motion.div>
    </ContextMenuPrimitive.SubTrigger>
  );
}

export type ContextMenuCheckboxItemProps = ComponentProps<typeof ContextMenuPrimitive.CheckboxItem> & {
  /** Leading icon (lucide) */
  icon?: ReactNode;
};

/** A row that stays checked: ink medium label and a check on the right. */
export function ContextMenuCheckboxItem({ icon, className, children, ...props }: ContextMenuCheckboxItemProps) {
  const hl = useHighlight();
  return (
    <ContextMenuPrimitive.CheckboxItem asChild {...props}>
      <motion.div variants={row} {...hl.bind} className={"text-body " + cn(contextMenuItemClassName, "data-[state=checked]:font-medium data-[state=checked]:text-ink", className)}>
        <Glide on={hl.on} />
        {icon}
        <span className="min-w-0 flex-1 truncate">{children}</span>
        <ContextMenuPrimitive.ItemIndicator className="ml-auto flex size-4">
          <DrawnCheck />
        </ContextMenuPrimitive.ItemIndicator>
      </motion.div>
    </ContextMenuPrimitive.CheckboxItem>
  );
}

export type ContextMenuRadioItemProps = ComponentProps<typeof ContextMenuPrimitive.RadioItem> & {
  /** Leading icon (lucide) */
  icon?: ReactNode;
};

/** One choice among a ContextMenuRadioGroup, checked like ContextMenuCheckboxItem. */
export function ContextMenuRadioItem({ icon, className, children, ...props }: ContextMenuRadioItemProps) {
  const hl = useHighlight();
  return (
    <ContextMenuPrimitive.RadioItem asChild {...props}>
      <motion.div variants={row} {...hl.bind} className={"text-body " + cn(contextMenuItemClassName, "data-[state=checked]:font-medium data-[state=checked]:text-ink", className)}>
        <Glide on={hl.on} />
        {icon}
        <span className="min-w-0 flex-1 truncate">{children}</span>
        <ContextMenuPrimitive.ItemIndicator className="ml-auto flex size-4">
          <DrawnCheck />
        </ContextMenuPrimitive.ItemIndicator>
      </motion.div>
    </ContextMenuPrimitive.RadioItem>
  );
}
