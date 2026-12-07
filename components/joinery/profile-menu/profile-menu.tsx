"use client";

import { useId, useState, type ReactNode } from "react";
import { DropdownMenu as DropdownMenuPrimitive } from "radix-ui";
import { LayoutGroup, MotionConfig, motion, type Transition, type Variants } from "motion/react";
import { ArrowRight, BookOpen, LayoutGrid, LogOut, Settings, User } from "lucide-react";
import { cn } from "@/lib/utils";
import { Avatar } from "@/components/joinery/avatar/avatar";
import { Badge } from "@/components/joinery/badge/badge";

export type ProfileMenuItem = {
  id: string;
  label: string;
  /** Leading icon (lucide) */
  icon?: ReactNode;
  /** Small info pill on the right, e.g. "New" */
  badge?: string;
  href?: string;
};

export type ProfileSetup = {
  label: string;
  done: number;
  total: number;
  /** The next step, shown after "Next:" */
  next?: string;
};

export type ProfileMenuProps = {
  name?: string;
  email?: string;
  /** Photo URL; initials when missing */
  avatarSrc?: string;
  items?: ProfileMenuItem[];
  logoutLabel?: string;
  /** Setup progress on the tray. Pass null to hide it. */
  setup?: ProfileSetup | null;
  defaultOpen?: boolean;
  open?: boolean;
  onOpenChange?: (open: boolean) => void;
  onSelect?: (item: ProfileMenuItem) => void;
  onLogout?: () => void;
  /** The next setup step was clicked */
  onSetupNext?: () => void;
  align?: "start" | "center" | "end";
  side?: "top" | "right" | "bottom" | "left";
  /** Flip or shift the menu to stay in the viewport. Default true; false keeps it on its side. */
  avoidCollisions?: boolean;
  className?: string;
};

export const defaultProfileMenuData = {
  name: "Elena Marsh",
  email: "elena@northwind.io",
  items: [
    { id: "profile", label: "Profile", icon: <User /> },
    { id: "settings", label: "Settings", icon: <Settings /> },
    { id: "docs", label: "Docs", icon: <BookOpen /> },
    { id: "apps", label: "Apps", icon: <LayoutGrid />, badge: "New" },
  ] as ProfileMenuItem[],
  setup: { label: "Profile setup", done: 3, total: 5, next: "Add a profile photo" } as ProfileSetup,
};

// Motion, same family as DropdownMenu: the tray springs out of the avatar (scale, lift, a blur that
// clears), the rows cascade 25 ms apart, one soft highlight glides from row to row, and the setup bar
// fills on a spring once the menu has landed. Closing is a quick CSS fade so Radix can unmount.
// Reduced motion keeps fades only.
const EASE = "ease-[cubic-bezier(0.22,1,0.36,1)]";
const POP: Transition = { type: "spring", stiffness: 540, damping: 34, mass: 0.65 };
const GLIDE: Transition = { type: "spring", stiffness: 700, damping: 46, mass: 0.5 };
const FILL: Transition = { type: "spring", stiffness: 110, damping: 22, mass: 1, delay: 0.18 };

type Side = "top" | "right" | "bottom" | "left";
const lift: Record<Side, { x?: number; y?: number }> = { bottom: { y: -6 }, top: { y: 6 }, left: { x: 6 }, right: { x: -6 } };

const tray: Variants = {
  closed: (side: Side) => ({ opacity: 0, scale: 0.95, ...lift[side], filter: "blur(5px)" }),
  open: { opacity: 1, scale: 1, x: 0, y: 0, filter: "blur(0px)", transition: { ...POP, staggerChildren: 0.025, delayChildren: 0.03 } },
};
const row: Variants = {
  closed: { opacity: 0, y: -3 },
  open: { opacity: 1, y: 0, transition: { type: "spring", stiffness: 500, damping: 36 } },
};
const card: Variants = { closed: {}, open: { transition: { staggerChildren: 0.025 } } };

const EXIT = "data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=closed]:zoom-out-[0.97] data-[state=closed]:duration-100";

const itemClass =
  "text-body relative isolate flex h-[30px] cursor-default items-center gap-2.5 rounded-md px-2 text-ink outline-none select-none " +
  "[&_svg]:size-4 [&_svg]:shrink-0 [&_svg]:text-muted-foreground";

/** The soft fill under the highlighted row; one per menu, it slides to the row you point at. */
function Glide({ id }: { id: string }) {
  return <motion.span layoutId={id} transition={GLIDE} aria-hidden className="absolute inset-0 -z-10 rounded-md bg-subtle" />;
}

/** One menu row. Radix focuses the highlighted row, so focus places the glide. */
function ProfileRow({ glideId, href, onSelect, children }: { glideId: string; href?: string; onSelect?: () => void; children: ReactNode }) {
  const [on, setOn] = useState(false);
  const bind = { variants: row, onFocus: () => setOn(true), onBlur: () => setOn(false), className: itemClass };
  return (
    <DropdownMenuPrimitive.Item asChild onSelect={onSelect}>
      {href ? (
        <motion.a href={href} {...bind}>
          {on && <Glide id={glideId} />}
          {children}
        </motion.a>
      ) : (
        <motion.div {...bind}>
          {on && <Glide id={glideId} />}
          {children}
        </motion.div>
      )}
    </DropdownMenuPrimitive.Item>
  );
}

/** The setup bar fills from 0 on a spring each time the menu opens (the content mounts on open). */
function SetupBar({ pct }: { pct: number }) {
  return (
    <motion.div
      initial={{ scaleX: 0 }}
      animate={{ scaleX: pct / 100 }}
      transition={FILL}
      className="h-full w-full origin-left rounded-full bg-info"
    />
  );
}

/** Account menu behind the avatar: who is signed in, the account links, and setup progress on the tray. */
export function ProfileMenu({
  name = defaultProfileMenuData.name,
  email = defaultProfileMenuData.email,
  avatarSrc,
  items = defaultProfileMenuData.items,
  logoutLabel = "Log out",
  setup = defaultProfileMenuData.setup,
  defaultOpen,
  open,
  onOpenChange,
  onSelect,
  onLogout,
  onSetupNext,
  align = "start",
  side = "bottom",
  avoidCollisions = true,
  className,
}: ProfileMenuProps) {
  const glideId = useId();
  const pct = setup ? Math.round((Math.min(setup.done, setup.total) / setup.total) * 100) : 0;

  return (
    <DropdownMenuPrimitive.Root defaultOpen={defaultOpen} open={open} onOpenChange={onOpenChange} modal={false}>
      <DropdownMenuPrimitive.Trigger
        aria-label={`Account menu for ${name}`}
        className={cn(
          "rounded-full outline-none transition-[box-shadow,scale] duration-150 active:scale-[0.94] motion-reduce:transition-none",
          "focus-visible:ring-2 focus-visible:ring-focus data-[state=open]:ring-2 data-[state=open]:ring-border",
          EASE,
        )}
      >
        <Avatar name={name} src={avatarSrc} size="lg" />
      </DropdownMenuPrimitive.Trigger>
      <MotionConfig reducedMotion="user">
        <DropdownMenuPrimitive.Portal>
          <DropdownMenuPrimitive.Content align={align} side={side} sideOffset={8} avoidCollisions={avoidCollisions} asChild>
            <motion.div
              custom={side}
              variants={tray}
              initial="closed"
              animate="open"
              className={cn(
                "z-50 flex w-[264px] origin-(--radix-dropdown-menu-content-transform-origin) flex-col rounded-xl bg-tray p-1 shadow-popover outline-none will-change-transform",
                EXIT,
                className,
              )}
            >
              <LayoutGroup id={glideId}>
                <motion.div variants={card} className="flex flex-col gap-px rounded-lg bg-surface p-1.5 shadow-card">
                  <DropdownMenuPrimitive.Label asChild>
                    <motion.div variants={row} className="flex items-center gap-2.5 px-2 pt-1 pb-2.5">
                      <Avatar name={name} src={avatarSrc} size="lg" className="size-10 text-[14px]!" />
                      <span className="flex min-w-0 flex-col">
                        <span className="truncate text-body font-medium text-ink">{name}</span>
                        <span className="truncate text-small text-muted-foreground">{email}</span>
                      </span>
                    </motion.div>
                  </DropdownMenuPrimitive.Label>
                  {items.map((item) => (
                    <ProfileRow key={item.id} glideId={`${glideId}-glide`} href={item.href} onSelect={() => onSelect?.(item)}>
                      {item.icon}
                      <span className="min-w-0 flex-1 truncate">{item.label}</span>
                      {item.badge && <Badge tone="info">{item.badge}</Badge>}
                    </ProfileRow>
                  ))}
                  <DropdownMenuPrimitive.Separator asChild>
                    <motion.div variants={row} className="my-1 h-px bg-border" />
                  </DropdownMenuPrimitive.Separator>
                  <ProfileRow glideId={`${glideId}-glide`} onSelect={onLogout}>
                    <LogOut />
                    <span className="min-w-0 flex-1 truncate">{logoutLabel}</span>
                  </ProfileRow>
                </motion.div>
                {setup && (
                  <motion.div variants={row} className="flex flex-col gap-1.5 px-3 pt-2.5 pb-2">
                    <div className="flex items-center justify-between text-small">
                      <span className="font-medium text-ink">{setup.label}</span>
                      <span className="text-muted-foreground tabular-nums">
                        {setup.done} of {setup.total}
                      </span>
                    </div>
                    <div
                      role="progressbar"
                      aria-label={setup.label}
                      aria-valuemin={0}
                      aria-valuemax={setup.total}
                      aria-valuenow={setup.done}
                      className="h-1 overflow-hidden rounded-full bg-border"
                    >
                      <SetupBar pct={pct} />
                    </div>
                    {setup.next && (
                      <DropdownMenuPrimitive.Item
                        onSelect={onSetupNext}
                        className="group/next -mx-1 flex h-6 w-fit cursor-default items-center gap-1 rounded-sm px-1 text-small outline-none transition-colors duration-150 data-highlighted:bg-subtle"
                      >
                        <span className="text-muted-foreground">Next:</span>
                        <span className="text-ink">{setup.next}</span>
                        <ArrowRight
                          aria-hidden
                          className={cn("size-3 text-ink transition-transform duration-200 group-data-highlighted/next:translate-x-0.5 motion-reduce:transition-none", EASE)}
                        />
                      </DropdownMenuPrimitive.Item>
                    )}
                  </motion.div>
                )}
              </LayoutGroup>
            </motion.div>
          </DropdownMenuPrimitive.Content>
        </DropdownMenuPrimitive.Portal>
      </MotionConfig>
    </DropdownMenuPrimitive.Root>
  );
}
