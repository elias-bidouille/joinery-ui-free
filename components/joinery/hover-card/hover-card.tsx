"use client";

import { useSyncExternalStore, type ComponentProps, type ReactNode } from "react";
import { HoverCard as HoverCardPrimitive } from "radix-ui";
import { MotionConfig, motion, type Transition, type Variants } from "motion/react";
import { Clock, Mail } from "lucide-react";
import { cn } from "@/lib/utils";
import { Avatar } from "@/components/joinery/avatar/avatar";
import { Badge, type BadgeTone } from "@/components/joinery/badge/badge";

export const HoverCardTrigger = HoverCardPrimitive.Trigger;

export type HoverCardProps = ComponentProps<typeof HoverCardPrimitive.Root>;

/** Opens 400 ms after the pointer rests on the trigger (or on keyboard focus), closes 150 ms after it leaves. */
export function HoverCard({ openDelay = 400, closeDelay = 150, ...props }: HoverCardProps) {
  return <HoverCardPrimitive.Root openDelay={openDelay} closeDelay={closeDelay} {...props} />;
}

// Motion: the same as Popover. The tray springs away from its trigger (scale, a 6 px push from the
// side it opens on, a blur that clears), then the card and the foot settle a beat after. Closing is
// a quick CSS fade. Reduced motion keeps fades only.
const POP: Transition = { type: "spring", stiffness: 520, damping: 34, mass: 0.65 };
const SETTLE: Transition = { type: "spring", stiffness: 480, damping: 36 };

type Side = "top" | "right" | "bottom" | "left";
const push: Record<Side, { x?: number; y?: number }> = { bottom: { y: -6 }, top: { y: 6 }, left: { x: 6 }, right: { x: -6 } };

const tray: Variants = {
  closed: (side: Side) => ({ opacity: 0, scale: 0.95, ...push[side], filter: "blur(5px)" }),
  open: { opacity: 1, scale: 1, x: 0, y: 0, filter: "blur(0px)", transition: { ...POP, delayChildren: 0.04, staggerChildren: 0.03 } },
};
const part: Variants = {
  closed: { opacity: 0, y: -3 },
  open: { opacity: 1, y: 0, transition: SETTLE },
};

const EXIT =
  "data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=closed]:zoom-out-[0.97] data-[state=closed]:duration-100 motion-reduce:data-[state=closed]:animate-none";

export type HoverCardPanelProps = {
  /** Body of the white card */
  children?: ReactNode;
  /** Row on the tray under the card: a muted line or a link */
  footer?: ReactNode;
  className?: string;
};

/** The hover card look without the floating behaviour: a tray, a white card and a foot row. */
export function HoverCardPanel({ children, footer, className }: HoverCardPanelProps) {
  return (
    <div className={cn("flex w-72 flex-col rounded-xl bg-tray p-1 shadow-popover", className)}>
      <motion.div variants={part} className="rounded-lg bg-surface p-3 text-body text-ink shadow-card">
        {children}
      </motion.div>
      {footer ? (
        <motion.div variants={part} className="flex min-h-8 items-center gap-1.5 px-2.5 pt-1 text-small text-muted-foreground [&_svg]:size-3.5 [&_svg]:shrink-0">
          {footer}
        </motion.div>
      ) : null}
    </div>
  );
}

export type HoverCardContentProps = ComponentProps<typeof HoverCardPrimitive.Content> & Pick<HoverCardPanelProps, "footer">;

/** The floating preview attached to its trigger. */
export function HoverCardContent({ footer, children, className, sideOffset = 6, align = "start", ...props }: HoverCardContentProps) {
  const pushSide: Side = props.side ?? "bottom";
  return (
    <MotionConfig reducedMotion="user">
      <HoverCardPrimitive.Portal>
        <HoverCardPrimitive.Content sideOffset={sideOffset} align={align} asChild {...props}>
          <motion.div
            custom={pushSide}
            variants={tray}
            initial="closed"
            animate="open"
            className={cn("z-50 origin-(--radix-hover-card-content-transform-origin) outline-none will-change-transform", EXIT)}
          >
            <HoverCardPanel footer={footer} className={className}>
              {children}
            </HoverCardPanel>
          </motion.div>
        </HoverCardPrimitive.Content>
      </HoverCardPrimitive.Portal>
    </MotionConfig>
  );
}

/** Text that opens a hover card: ink, with a hairline underline that darkens on hover. */
export const hoverCardLinkClassName =
  "rounded-xs text-ink underline decoration-border-strong underline-offset-4 outline-none transition-colors duration-150 hover:decoration-ink focus-visible:ring-2 focus-visible:ring-focus";

/* ---------- Person preview ---------- */

export type HoverPerson = {
  name: string;
  role: string;
  email?: string;
  /** Photo URL; initials otherwise */
  avatar?: string;
  /** IANA time zone, e.g. "Europe/Lisbon", for the local time */
  timeZone?: string;
  /** City shown after the local time */
  location?: string;
  /** A Badge after the name, e.g. Admin */
  badge?: { label: string; tone?: BadgeTone };
};

// The minute, kept current on the client only (the server renders no time, so nothing mismatches)
const minute = {
  subscribe(cb: () => void) {
    const t = setInterval(cb, 15_000);
    return () => clearInterval(t);
  },
  get: () => Math.floor(Date.now() / 60_000),
  server: () => null,
};

function LocalTime({ timeZone, location }: { timeZone: string; location?: string }) {
  const now = useSyncExternalStore(minute.subscribe, minute.get, minute.server);
  if (now === null) return <span>{location}</span>;
  const time = new Intl.DateTimeFormat("en-US", { hour: "numeric", minute: "2-digit", timeZone }).format(new Date(now * 60_000));
  return (
    <span>
      {time} local time{location ? ` in ${location}` : ""}
    </span>
  );
}

/** The person preview: avatar, name, role, then email and local time on the tray. */
export function HoverCardPerson({ person }: { person: HoverPerson }) {
  return (
    <div className="flex items-center gap-2.5">
      <Avatar name={person.name} src={person.avatar} size="lg" />
      <div className="flex min-w-0 flex-1 flex-col">
        <div className="flex items-center gap-1.5">
          <p className="truncate text-body font-medium text-ink">{person.name}</p>
          {person.badge ? <Badge tone={person.badge.tone}>{person.badge.label}</Badge> : null}
        </div>
        <p className="truncate text-small text-muted-foreground">{person.role}</p>
      </div>
    </div>
  );
}

/** Foot row of a person preview: local time, else email. */
export function HoverCardPersonFooter({ person }: { person: HoverPerson }) {
  if (person.timeZone)
    return (
      <>
        <Clock aria-hidden />
        <LocalTime timeZone={person.timeZone} location={person.location} />
      </>
    );
  if (person.email)
    return (
      <>
        <Mail aria-hidden />
        <span className="truncate">{person.email}</span>
      </>
    );
  return null;
}

/* ---------- Record preview ---------- */

export type HoverRecord = {
  name: string;
  /** Muted line under the name, e.g. the domain */
  subtitle?: string;
  status?: { label: string; tone?: BadgeTone };
  /** Label and value rows */
  facts: { label: string; value: string }[];
  /** Muted line on the tray, e.g. "Updated by Jonas Weber, Nov 8" */
  note?: string;
};

/** The record preview: name and status, then a few label and value rows. */
export function HoverCardRecord({ record }: { record: HoverRecord }) {
  return (
    <div className="flex flex-col gap-2">
      <div className="flex items-start gap-2.5">
        <Avatar name={record.name} shape="square" size="lg" />
        <div className="flex min-w-0 flex-1 flex-col">
          <p className="truncate text-body font-medium text-ink">{record.name}</p>
          {record.subtitle ? <p className="truncate text-small text-muted-foreground">{record.subtitle}</p> : null}
        </div>
        {record.status ? <Badge tone={record.status.tone}>{record.status.label}</Badge> : null}
      </div>
      <dl className="flex flex-col">
        {record.facts.map((f) => (
          <div key={f.label} className="flex h-7 items-center gap-3">
            <dt className="w-24 shrink-0 text-body text-muted-foreground">{f.label}</dt>
            <dd className="min-w-0 flex-1 truncate text-body text-ink tabular-nums">{f.value}</dd>
          </div>
        ))}
      </dl>
    </div>
  );
}
