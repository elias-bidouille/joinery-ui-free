"use client";

import { createContext, useContext, useId, useState, type ComponentProps, type ReactNode } from "react";
import { DropdownMenu as DropdownMenuPrimitive } from "radix-ui";
import { LayoutGroup, MotionConfig, motion, type Transition, type Variants } from "motion/react";
import { cn } from "@/lib/utils";

export const DropdownMenu = DropdownMenuPrimitive.Root;
export const DropdownMenuTrigger = DropdownMenuPrimitive.Trigger;
export const DropdownMenuGroup = DropdownMenuPrimitive.Group;
export const DropdownMenuRadioGroup = DropdownMenuPrimitive.RadioGroup;

// Motion: the list springs out of its trigger (scale, lift and a blur that clears), rows
// cascade in 25 ms apart, the highlight glides from row to row, checks draw themselves.
// Closing is a quick CSS fade so Radix can unmount right after. Reduced motion keeps fades only.
const POP: Transition = { type: "spring", stiffness: 560, damping: 34, mass: 0.6 };
const GLIDE: Transition = { type: "spring", stiffness: 700, damping: 46, mass: 0.5 };

const list: Variants = {
  closed: { opacity: 0, scale: 0.94, y: -4, filter: "blur(4px)" },
  open: { opacity: 1, scale: 1, y: 0, filter: "blur(0px)", transition: { ...POP, staggerChildren: 0.025, delayChildren: 0.03 } },
};
const row: Variants = {
  closed: { opacity: 0, y: -3 },
  open: { opacity: 1, y: 0, transition: { type: "spring", stiffness: 500, damping: 36 } },
};

const EXIT = "data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=closed]:zoom-out-[0.97] data-[state=closed]:duration-100";

// Each open list gets its own id, so the gliding highlight never jumps between two menus
const MenuId = createContext("menu");

export type DropdownMenuContentProps = ComponentProps<typeof DropdownMenuPrimitive.Content>;

/** The floating list: single edge, 10 px radius, popover shadow, 4 px padding. */
export function DropdownMenuContent({ className, sideOffset = 6, align = "start", children, ...props }: DropdownMenuContentProps) {
  const id = useId();
  return (
    <DropdownMenuPrimitive.Portal>
      <DropdownMenuPrimitive.Content data-slot="dropdown-menu" sideOffset={sideOffset} align={align} asChild {...props}>
        <motion.div
          variants={list}
          initial="closed"
          animate="open"
          className={cn(
            "z-50 flex min-w-54 origin-(--radix-dropdown-menu-content-transform-origin) flex-col gap-px rounded-lg bg-overlay p-1 shadow-popover outline-none will-change-transform",
            EXIT,
            className,
          )}
        >
          <MotionConfig reducedMotion="user">
            <MenuId value={id}>
              <LayoutGroup id={id}>{children}</LayoutGroup>
            </MenuId>
          </MotionConfig>
        </motion.div>
      </DropdownMenuPrimitive.Content>
    </DropdownMenuPrimitive.Portal>
  );
}

/** The soft fill under the highlighted row; one per list, it slides to the row you point at. */
function Glide({ on, danger }: { on: boolean; danger?: boolean }) {
  const id = useContext(MenuId);
  return on ? (
    <motion.span
      layoutId={`${id}-glide`}
      transition={GLIDE}
      aria-hidden
      className={cn("absolute inset-0 -z-10 rounded-sm", danger ? "bg-danger-soft" : "bg-subtle")}
    />
  ) : null;
}

/** Tracks Radix's highlight (it moves focus to the highlighted row) to place the glide. */
function useHighlight() {
  const [on, setOn] = useState(false);
  return { on, bind: { onFocus: () => setOn(true), onBlur: () => setOn(false) } };
}

/** A check drawn stroke by stroke when the row becomes checked */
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
export function DropdownMenuLabel({ className, ...props }: ComponentProps<typeof DropdownMenuPrimitive.Label>) {
  return (
    <DropdownMenuPrimitive.Label asChild {...props}>
      <motion.div variants={row} className={"text-small font-medium " + cn("px-2.5 pt-1.5 pb-1 text-placeholder", className)}>
        {props.children}
      </motion.div>
    </DropdownMenuPrimitive.Label>
  );
}

export function DropdownMenuSeparator({ className, ...props }: ComponentProps<typeof DropdownMenuPrimitive.Separator>) {
  return (
    <DropdownMenuPrimitive.Separator asChild {...props}>
      <motion.div variants={row} className={cn("my-[3px] h-px bg-border", className)} />
    </DropdownMenuPrimitive.Separator>
  );
}

const itemClass =
  "group relative isolate flex h-8 cursor-default select-none items-center gap-2 rounded-sm px-2.5 text-muted-foreground outline-none transition-colors duration-150 " +
  "data-highlighted:text-ink data-disabled:pointer-events-none data-disabled:opacity-50 " +
  "[&_svg]:size-4 [&_svg]:shrink-0 [&_svg]:text-muted-foreground [&_svg]:transition-colors [&_svg]:duration-150 data-highlighted:[&_svg]:text-ink";

const dangerClass = "text-danger data-highlighted:text-danger [&_svg]:text-danger data-highlighted:[&_svg]:text-danger";

function Trail({ shortcut }: { shortcut?: ReactNode }) {
  return shortcut ? <span className="ml-auto pl-3 text-small text-placeholder">{shortcut}</span> : null;
}

export type DropdownMenuItemProps = ComponentProps<typeof DropdownMenuPrimitive.Item> & {
  /** Leading icon (lucide) */
  icon?: ReactNode;
  /** Keyboard shortcut on the right, e.g. "⌘P" */
  shortcut?: ReactNode;
  /** Danger rows are red: delete, leave, revoke */
  tone?: "default" | "danger";
};

export function DropdownMenuItem({ icon, shortcut, tone = "default", className, children, ...props }: DropdownMenuItemProps) {
  const hl = useHighlight();
  return (
    <DropdownMenuPrimitive.Item asChild {...props}>
      <motion.div variants={row} {...hl.bind} className={"text-body " + cn(itemClass, tone === "danger" && dangerClass, className)}>
        <Glide on={hl.on} danger={tone === "danger"} />
        {icon}
        <span className="min-w-0 flex-1 truncate">{children}</span>
        <Trail shortcut={shortcut} />
      </motion.div>
    </DropdownMenuPrimitive.Item>
  );
}

export type DropdownMenuCheckboxItemProps = ComponentProps<typeof DropdownMenuPrimitive.CheckboxItem> & {
  /** Leading icon (lucide) */
  icon?: ReactNode;
};

/** A row that stays checked: ink medium label and a check on the right. */
export function DropdownMenuCheckboxItem({ icon, className, children, ...props }: DropdownMenuCheckboxItemProps) {
  const hl = useHighlight();
  return (
    <DropdownMenuPrimitive.CheckboxItem asChild {...props}>
      <motion.div
        variants={row}
        {...hl.bind}
        className={"text-body " + cn(itemClass, "data-[state=checked]:font-medium data-[state=checked]:text-ink", className)}
      >
        <Glide on={hl.on} />
        {icon}
        <span className="min-w-0 flex-1 truncate">{children}</span>
        <DropdownMenuPrimitive.ItemIndicator className="ml-auto flex size-4">
          <DrawnCheck />
        </DropdownMenuPrimitive.ItemIndicator>
      </motion.div>
    </DropdownMenuPrimitive.CheckboxItem>
  );
}

export type DropdownMenuRadioItemProps = ComponentProps<typeof DropdownMenuPrimitive.RadioItem> & {
  /** Leading icon (lucide) */
  icon?: ReactNode;
};

/** One choice among a DropdownMenuRadioGroup, checked like DropdownMenuCheckboxItem. */
export function DropdownMenuRadioItem({ icon, className, children, ...props }: DropdownMenuRadioItemProps) {
  const hl = useHighlight();
  return (
    <DropdownMenuPrimitive.RadioItem asChild {...props}>
      <motion.div
        variants={row}
        {...hl.bind}
        className={"text-body " + cn(itemClass, "data-[state=checked]:font-medium data-[state=checked]:text-ink", className)}
      >
        <Glide on={hl.on} />
        {icon}
        <span className="min-w-0 flex-1 truncate">{children}</span>
        <DropdownMenuPrimitive.ItemIndicator className="ml-auto flex size-4">
          <DrawnCheck />
        </DropdownMenuPrimitive.ItemIndicator>
      </motion.div>
    </DropdownMenuPrimitive.RadioItem>
  );
}
