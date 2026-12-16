"use client";

import { useState, type ReactNode } from "react";
import {
  ArrowRightLeft,
  Bot,
  CircleDot,
  CreditCard,
  FilePlus,
  FileText,
  LifeBuoy,
  LogIn,
  Mail,
  MessageSquare,
  Pencil,
  Receipt,
  RotateCcw,
  Sparkles,
  Trash2,
  UserPlus,
  Wrench,
} from "lucide-react";
import { MotionConfig, motion } from "motion/react";
import { cn } from "@/lib/utils";
import { AppLogo } from "@/components/joinery/app-logo/app-logo";
import { Avatar } from "@/components/joinery/avatar/avatar";
import { Badge } from "@/components/joinery/badge/badge";
import { northwindTimeline, timelineNow, type TimelineActor, type TimelineEvent, type TimelineIcon } from "./timeline-data";

export * from "./timeline-data";

// Motion: events arrive staggered on mount (fade and a 4 px rise, 40 ms apart, capped at 8), the
// same entrance as the Activity feed, and the rail under each icon draws down to the next event
// as it lands. Reduced motion shows them at once.
const ARRIVE = "animate-in fade-in-0 slide-in-from-bottom-1 duration-300 fill-mode-backwards motion-reduce:animate-none";
const stagger = (i: number) => ({ animationDelay: `${Math.min(i, 8) * 40}ms` });

const icons: Record<TimelineIcon, ReactNode> = {
  comment: <MessageSquare />,
  edit: <Pencil />,
  create: <FilePlus />,
  delete: <Trash2 />,
  status: <CircleDot />,
  email: <Mail />,
  payment: <CreditCard />,
  refund: <RotateCcw />,
  invite: <UserPlus />,
  plan: <ArrowRightLeft />,
  "sign-in": <LogIn />,
  agent: <Sparkles />,
  file: <FileText />,
};

const agentIcons = { billing: <Receipt />, ops: <Wrench />, support: <LifeBuoy />, assistant: <Sparkles /> };

export type TimelineProps = {
  events?: TimelineEvent[];
  /** "icon": the event icon in a circle, the face inline before the name. "actor": the face on the left, like the Activity feed. */
  lead?: "icon" | "actor";
  /** Group events under Today, Yesterday, Nov 24... */
  groupByDay?: boolean;
  /** "relative": 2h ago. "clock": 09:47. Default: clock when grouped by day, relative otherwise. */
  timeFormat?: "relative" | "clock";
  /** Reference time for relative labels and day groups. Defaults to the time of the first render. */
  now?: string | Date;
  /** Newest first (default) or oldest first */
  order?: "newest" | "oldest";
  className?: string;
};

const MIN = 60_000;
const HOUR = 60 * MIN;
const DAY = 24 * HOUR;
const startOfDay = (d: Date) => new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime();
const short = (d: Date) => d.toLocaleDateString("en-US", { month: "short", day: "numeric" });

/** "Just now", "12m ago", "3h ago", "Yesterday", "3d ago", "Nov 10" */
export function relativeTime(at: string | Date, now: string | Date = new Date()) {
  const d = new Date(at);
  const n = new Date(now);
  const diff = n.getTime() - d.getTime();
  if (diff < MIN) return "Just now";
  if (diff < HOUR) return `${Math.floor(diff / MIN)}m ago`;
  const days = Math.round((startOfDay(n) - startOfDay(d)) / DAY);
  if (days === 0) return `${Math.floor(diff / HOUR)}h ago`;
  if (days === 1) return "Yesterday";
  if (days < 7) return `${days}d ago`;
  return short(d);
}

/** "Today", "Yesterday", or "Nov 24" */
export function dayLabel(at: string | Date, now: string | Date = new Date()) {
  const d = new Date(at);
  const days = Math.round((startOfDay(new Date(now)) - startOfDay(d)) / DAY);
  return days === 0 ? "Today" : days === 1 ? "Yesterday" : short(d);
}

const clock = (at: string) => new Date(at).toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit" });

/** The face of who did it: an Avatar for a person, a square face for an agent, a logo tile for an app */
export function TimelineFace({ actor, size = "sm" }: { actor: TimelineActor; size?: "xs" | "sm" }) {
  if (actor.kind === "app") return <AppLogo app={actor.name} size={size === "xs" ? 16 : 20} />;
  if (actor.kind === "agent") return <Avatar name={actor.name} size={size} shape="square" icon={actor.agent ? agentIcons[actor.agent] : <Bot />} />;
  return <Avatar name={actor.name} src={actor.src} size={size} />;
}

function Event({ e, lead, timeLabel, last, index }: { e: TimelineEvent; lead: "icon" | "actor"; timeLabel: string; last: boolean; index: number }) {
  return (
    <li className={cn("flex gap-3", ARRIVE)} style={stagger(index)}>
      <div className="flex w-6 shrink-0 flex-col items-center">
        <span className="flex size-6 items-center justify-center">
          {lead === "actor" ? (
            <TimelineFace actor={e.actor} />
          ) : (
            <span aria-hidden className="flex size-6 items-center justify-center rounded-full bg-subtle text-muted-foreground [&_svg]:size-3.5">
              {icons[e.icon ?? "status"]}
            </span>
          )}
        </span>
        {!last && (
          <motion.span
            aria-hidden
            className="mt-1 w-px flex-1 origin-top bg-border"
            initial={{ scaleY: 0 }}
            animate={{ scaleY: 1 }}
            transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1], delay: Math.min(index, 8) * 0.04 + 0.12 }}
          />
        )}
      </div>
      <div className={cn("flex min-w-0 flex-1 flex-col pt-0.5", last ? "pb-1" : "pb-3.5")}>
        <div className="flex min-h-5 items-start gap-2">
          <p className="text-body min-w-0 flex-1 text-muted-foreground">
            {lead === "icon" ? (
              <span className="mr-1.5 inline-flex translate-y-0.5 align-top">
                <TimelineFace actor={e.actor} size="xs" />
              </span>
            ) : null}
            <span className="font-medium text-ink">{e.actor.name}</span> {e.action}
            {e.target ? <span className="text-ink"> {e.target}</span> : null}
          </p>
          {e.badge ? <Badge tone={e.badge.tone}>{e.badge.text}</Badge> : null}
          <time dateTime={e.at} title={new Date(e.at).toLocaleString("en-US")} suppressHydrationWarning className="text-small mt-0.5 min-w-9 shrink-0 text-right text-muted-foreground tabular-nums">
            {timeLabel}
          </time>
        </div>
        {e.sub ? <p className="text-small text-muted-foreground">{e.sub}</p> : null}
        {e.body ? <p className="text-body mt-1.5 rounded-md bg-subtle px-2.5 py-2 text-ink">{e.body}</p> : null}
      </div>
    </li>
  );
}

/** A vertical list of events: an icon, who did it, what and when, with optional comments and day groups. */
export function Timeline({ events = northwindTimeline, lead = "icon", groupByDay = false, timeFormat, now: nowProp, order = "newest", className }: TimelineProps) {
  // Read once: a fixed reference keeps the labels stable between renders
  const [firstRender] = useState(() => new Date());
  const now = nowProp ?? (events === northwindTimeline ? timelineNow : firstRender);
  const format = timeFormat ?? (groupByDay ? "clock" : "relative");
  const sorted = [...events].sort((a, b) => (order === "newest" ? 1 : -1) * (new Date(b.at).getTime() - new Date(a.at).getTime()));
  const label = (e: TimelineEvent) => e.time ?? (format === "clock" ? clock(e.at) : relativeTime(e.at, now));

  if (!groupByDay) {
    return (
      <MotionConfig reducedMotion="user">
        <ol className={cn("flex flex-col", className)}>
          {sorted.map((e, i) => (
            <Event key={e.id} e={e} lead={lead} timeLabel={label(e)} last={i === sorted.length - 1} index={i} />
          ))}
        </ol>
      </MotionConfig>
    );
  }

  const groups: { day: string; list: TimelineEvent[] }[] = [];
  for (const e of sorted) {
    const day = dayLabel(e.at, now);
    const g = groups.at(-1);
    if (g && g.day === day) g.list.push(e);
    else groups.push({ day, list: [e] });
  }
  let n = 0;
  return (
    <MotionConfig reducedMotion="user">
      <div className={cn("flex flex-col gap-2", className)}>
        {groups.map((g) => (
          <section key={g.day} aria-label={g.day} className="flex flex-col gap-2">
            <h3 className={cn("text-small text-muted-foreground", ARRIVE)} style={stagger(n)}>
              {g.day}
            </h3>
            <ol className="flex flex-col">
              {g.list.map((e, i) => (
                <Event key={e.id} e={e} lead={lead} timeLabel={label(e)} last={i === g.list.length - 1} index={++n} />
              ))}
            </ol>
          </section>
        ))}
      </div>
    </MotionConfig>
  );
}
