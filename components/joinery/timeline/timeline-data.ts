import type { BadgeTone } from "@/components/joinery/badge/badge";

/** The small icon in the circle on the left */
export type TimelineIcon =
  | "comment"
  | "edit"
  | "create"
  | "delete"
  | "status"
  | "email"
  | "payment"
  | "refund"
  | "invite"
  | "plan"
  | "sign-in"
  | "agent"
  | "file";

/** Who did it. An agent shows a square face with its icon, an app its logo tile. */
export type TimelineActor =
  | { kind?: "person"; name: string; src?: string }
  | { kind: "agent"; name: string; agent?: "billing" | "ops" | "support" | "assistant" }
  | { kind: "app"; name: string };

export type TimelineEvent = {
  id: string;
  /** ISO date and time. Drives the relative time and the day groups. */
  at: string;
  actor: TimelineActor;
  /** What happened, after the name: "changed the plan to" */
  action: string;
  /** The object, in ink after the action: "Team, 80 seats" */
  target?: string;
  icon?: TimelineIcon;
  /** A comment or a note, shown in a soft box under the line */
  body?: string;
  /** Muted line under the event */
  sub?: string;
  /** A status pill on the right */
  badge?: { text: string; tone?: BadgeTone };
  /** Overrides the computed time label */
  time?: string;
};

/** Fixed "now" for the demo data, so the relative times read the same everywhere */
export const timelineNow = "2026-11-27T16:00:00";

export const northwindTimeline: TimelineEvent[] = [
  {
    id: "e1",
    at: "2026-11-27T15:42:00",
    actor: { name: "Elena Marsh" },
    action: "commented on",
    target: "Acme renewal",
    icon: "comment",
    body: "Acme asked to keep the 2025 seat price if they renew for two years. I said yes for 50 seats.",
  },
  {
    id: "e2",
    at: "2026-11-27T14:10:00",
    actor: { kind: "agent", name: "Billing agent", agent: "billing" },
    action: "refunded",
    target: "$120.00 to Acme Corp",
    icon: "refund",
    sub: "Within the $500 refund policy, no approval needed",
    badge: { text: "Done", tone: "success" },
  },
  {
    id: "e3",
    at: "2026-11-27T09:47:00",
    actor: { name: "Tomas Reyes" },
    action: "changed the plan to",
    target: "Business, 50 seats",
    icon: "plan",
  },
  {
    id: "e4",
    at: "2026-11-26T17:05:00",
    actor: { kind: "app", name: "Stripe" },
    action: "paid invoice",
    target: "INV-2040, $1,240.00",
    icon: "payment",
  },
  {
    id: "e5",
    at: "2026-11-26T11:20:00",
    actor: { name: "Elena Marsh" },
    action: "invited",
    target: "sam@acmecorp.com",
    icon: "invite",
    badge: { text: "Pending", tone: "warning" },
  },
  {
    id: "e6",
    at: "2026-11-24T10:02:00",
    actor: { kind: "agent", name: "Support agent", agent: "support" },
    action: "replied by email to",
    target: "Sam Patel",
    icon: "email",
    sub: "Answered the question about seat pricing",
  },
  {
    id: "e7",
    at: "2026-11-24T09:15:00",
    actor: { name: "Tomas Reyes" },
    action: "created the customer",
    target: "Acme Corp",
    icon: "create",
  },
];
