"use client";

import { useId, useState } from "react";
import { AnimatePresence, MotionConfig, motion, type Transition } from "motion/react";
import { ChevronDown, Eye, Hand, Lock, Pencil } from "lucide-react";
import { cn } from "@/lib/utils";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuTrigger,
} from "@/components/joinery/dropdown-menu/dropdown-menu";
import { Switch } from "@/components/joinery/switch/switch";
import { AppLogo } from "@/components/joinery/app-logo/app-logo";

export type ConnectionAccess = "read" | "write";

export type ConnectionScope = {
  label: string;
  /** A write scope gets a pencil, a read scope an eye */
  write?: boolean;
};

export type ConnectionAccessRowProps = {
  /** App name */
  app?: string;
  /** Line under the app name */
  meta?: string;
  /** Access on mount */
  defaultAccess?: ConnectionAccess;
  /** Ask before each write, on mount (only with Can edit) */
  defaultAskBeforeWrite?: boolean;
  /** Scopes shown with Can view */
  readScopes?: ConnectionScope[];
  /** Scopes shown with Can edit */
  writeScopes?: ConnectionScope[];
  /** Foot line with Can view */
  readNote?: string;
  /** Switch label with Can edit */
  askLabel?: string;
  /** Muted detail next to the switch label */
  askDetail?: string;
  onAccessChange?: (access: ConnectionAccess) => void;
  onAskBeforeWriteChange?: (ask: boolean) => void;
  className?: string;
};

export const defaultConnectionAccessData = {
  app: "Stripe",
  meta: "Connected by Priya Nair on Oct 2",
  readScopes: [{ label: "Reads customers" }, { label: "Reads invoices" }, { label: "Reads payments" }] as ConnectionScope[],
  writeScopes: [{ label: "Writes invoices", write: true }, { label: "Writes refunds", write: true }, { label: "Reads customers" }] as ConnectionScope[],
  readNote: "Billing agent never writes to Stripe",
  askLabel: "Ask before each write",
  askDetail: "3 writes waited for you this week",
};

const EASE = "ease-[cubic-bezier(0.22,1,0.36,1)]";

// Motion: changing the access level rolls the trigger label vertically (up to Can edit, down to
// Can view). The scope chips reflow on a spring: a scope both levels share glides to its new
// place, the ones that leave shrink away and the new ones pop in one after another. The foot
// swaps between the lock note and the confirmation switch with a soft blur, and the switch detail
// follows the switch. Reduced motion keeps fades only.
const POP: Transition = { type: "spring", stiffness: 520, damping: 32, mass: 0.6 };
const SETTLE: Transition = { type: "spring", stiffness: 460, damping: 38 };
const GLIDE: Transition = { type: "spring", stiffness: 700, damping: 46, mass: 0.5 };

const levels: Record<ConnectionAccess, { label: string; icon: typeof Eye }> = {
  read: { label: "Can view", icon: Eye },
  write: { label: "Can edit", icon: Pencil },
};

export function ConnectionAccessRow({
  app = defaultConnectionAccessData.app,
  meta = defaultConnectionAccessData.meta,
  defaultAccess = "write",
  defaultAskBeforeWrite = true,
  readScopes = defaultConnectionAccessData.readScopes,
  writeScopes = defaultConnectionAccessData.writeScopes,
  readNote = defaultConnectionAccessData.readNote,
  askLabel = defaultConnectionAccessData.askLabel,
  askDetail = defaultConnectionAccessData.askDetail,
  onAccessChange,
  onAskBeforeWriteChange,
  className,
}: ConnectionAccessRowProps) {
  const [access, setAccess] = useState<ConnectionAccess>(defaultAccess);
  const [ask, setAsk] = useState(defaultAskBeforeWrite);
  const switchId = useId();
  const scopes = access === "write" ? writeScopes : readScopes;
  const Level = levels[access].icon;

  // Can edit sits above Can view: going up rolls the label up, going down rolls it down
  const dir = access === "write" ? 1 : -1;

  return (
    <MotionConfig reducedMotion="user">
      <div className={cn("flex w-full max-w-[480px] flex-col rounded-xl bg-tray px-1 pt-1", className)}>
        <div className="flex flex-col gap-2 rounded-lg bg-surface pt-2.5 pr-1.5 pb-3 pl-2.5 shadow-card">
          <div className="flex h-9 items-center gap-2.5">
            <AppLogo app={app} size={28} />
            <div className="flex min-w-0 flex-1 flex-col">
              <p className="truncate text-body font-medium text-ink">{app}</p>
              <p className="truncate text-small text-muted-foreground">{meta}</p>
            </div>
            <DropdownMenu modal={false}>
              <DropdownMenuTrigger
                aria-label={`${app} access`}
                className={
                  "text-body " +
                  cn(
                    "group relative inline-flex h-7 shrink-0 items-center gap-1.5 overflow-hidden rounded-md pr-1.5 pl-2 text-ink outline-none hover:bg-subtle focus-visible:ring-2 focus-visible:ring-focus data-[state=open]:bg-subtle",
                    "transition-[background-color,scale] duration-150 active:scale-[0.97] motion-reduce:transition-none",
                    EASE,
                  )
                }
              >
                <AnimatePresence mode="popLayout" initial={false} custom={dir}>
                  <motion.span
                    key={access}
                    custom={dir}
                    className="flex items-center gap-1.5"
                    variants={{
                      enter: (d: number) => ({ opacity: 0, y: d * 10, filter: "blur(3px)" }),
                      rest: { opacity: 1, y: 0, filter: "blur(0px)" },
                      leave: (d: number) => ({ opacity: 0, y: d * -10, filter: "blur(3px)", transition: { duration: 0.14 } }),
                    }}
                    initial="enter"
                    animate="rest"
                    exit="leave"
                    transition={SETTLE}
                  >
                    <Level aria-hidden className="size-3 text-muted-foreground" />
                    {levels[access].label}
                  </motion.span>
                </AnimatePresence>
                <ChevronDown
                  aria-hidden
                  className={cn("ml-1.5 size-3 text-muted-foreground transition-[rotate] duration-200 group-data-[state=open]:rotate-180 motion-reduce:transition-none", EASE)}
                />
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="min-w-40">
                <DropdownMenuRadioGroup
                  value={access}
                  onValueChange={(v) => {
                    setAccess(v as ConnectionAccess);
                    onAccessChange?.(v as ConnectionAccess);
                  }}
                >
                  <DropdownMenuRadioItem value="read" icon={<Eye />}>
                    Can view
                  </DropdownMenuRadioItem>
                  <DropdownMenuRadioItem value="write" icon={<Pencil />}>
                    Can edit
                  </DropdownMenuRadioItem>
                </DropdownMenuRadioGroup>
              </DropdownMenuContent>
            </DropdownMenu>
          </div>
          {scopes.length > 0 && (
            // chips keyed by label: a scope both levels share glides, the others leave and arrive
            <ul aria-label="Scopes" className="relative flex flex-wrap gap-1.5 pl-[38px]">
              <AnimatePresence mode="popLayout" initial={false}>
                {scopes.map((s, i) => (
                  <motion.li
                    key={s.label}
                    layout="position"
                    initial={{ opacity: 0, scale: 0.9, filter: "blur(3px)" }}
                    animate={{ opacity: 1, scale: 1, filter: "blur(0px)" }}
                    exit={{ opacity: 0, scale: 0.9, filter: "blur(3px)", transition: { duration: 0.14 } }}
                    transition={{ layout: GLIDE, default: { ...POP, delay: 0.04 + Math.min(i, 8) * 0.04 } }}
                    className="inline-flex h-5 items-center gap-1 rounded-full bg-subtle pr-[7px] pl-1.5 text-small text-muted-foreground"
                  >
                    {s.write ? <Pencil aria-hidden className="size-[11px]" /> : <Eye aria-hidden className="size-[11px]" />}
                    {s.label}
                  </motion.li>
                ))}
              </AnimatePresence>
            </ul>
          )}
        </div>
        <div className="relative h-9 overflow-hidden">
          <AnimatePresence mode="popLayout" initial={false} custom={dir}>
            <motion.div
              key={access}
              custom={dir}
              className="flex h-9 items-center gap-2 pr-2.5 pl-3"
              variants={{
                enter: (d: number) => ({ opacity: 0, y: d * 8, filter: "blur(3px)" }),
                rest: { opacity: 1, y: 0, filter: "blur(0px)" },
                leave: (d: number) => ({ opacity: 0, y: d * -8, filter: "blur(3px)", transition: { duration: 0.14 } }),
              }}
              initial="enter"
              animate="rest"
              exit="leave"
              transition={SETTLE}
            >
              {access === "read" ? (
                <>
                  <motion.span initial={{ scale: 0.5, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} transition={{ ...POP, delay: 0.06 }} className="flex">
                    <Lock aria-hidden className="size-3.5 text-muted-foreground" />
                  </motion.span>
                  <p className="text-small text-muted-foreground">{readNote}</p>
                </>
              ) : (
                <>
                  <Hand aria-hidden className="size-3.5 text-muted-foreground" />
                  <label htmlFor={switchId} className="shrink-0 cursor-pointer text-body font-medium text-ink">
                    {askLabel}
                  </label>
                  <span className="relative min-w-0 flex-1">
                    <AnimatePresence mode="popLayout" initial={false}>
                      <motion.p
                        key={String(ask)}
                        className="truncate text-small text-muted-foreground"
                        initial={{ opacity: 0, x: ask ? -4 : 4, filter: "blur(2px)" }}
                        animate={{ opacity: 1, x: 0, filter: "blur(0px)" }}
                        exit={{ opacity: 0, filter: "blur(2px)", transition: { duration: 0.1 } }}
                        transition={SETTLE}
                      >
                        {ask ? askDetail : "Writes go through without asking"}
                      </motion.p>
                    </AnimatePresence>
                  </span>
                  <Switch
                    id={switchId}
                    checked={ask}
                    onCheckedChange={(v) => {
                      setAsk(v);
                      onAskBeforeWriteChange?.(v);
                    }}
                  />
                </>
              )}
            </motion.div>
          </AnimatePresence>
        </div>
      </div>
    </MotionConfig>
  );
}
