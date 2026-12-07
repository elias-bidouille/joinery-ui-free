import { createElement, type ReactNode } from "react";
import { BookUser, Calendar, ChartColumn, CreditCard, House, Inbox, Settings, Sparkles, Users } from "lucide-react";

const icon = (Icon: typeof House) => createElement(Icon);

/** One destination of the sidebar. `id` is what `active` and `onNavigate` use. */
export type SidebarNavItem = {
  id: string;
  label: string;
  /** Lucide icon, 16 px grey */
  icon: ReactNode;
  /** Small muted number on the right (unread, pending) */
  count?: number;
  /** Rendered as a link when set */
  href?: string;
};

/** Agent faces: the glyph shown on the soft 20 px tile */
export type SidebarAgentKind = "billing" | "ops" | "support" | "assistant";

/** What the agent is doing now, shown as a 12 px icon on the right of its row */
export type SidebarAgentStatus = "scheduled" | "running" | "paused" | "idle";

export type SidebarAgent = {
  id: string;
  name: string;
  agent: SidebarAgentKind;
  status: SidebarAgentStatus;
  href?: string;
};

export type SidebarWorkspace = {
  id: string;
  name: string;
  /** "Team plan, 64 members" under the name in the switcher */
  plan: string;
  /** "Team, 64 members" in the workspace menu (falls back to plan) */
  meta?: string;
  /** Logo tile. Northwind gets the brand mark; others fall back to their initial. */
  logo?: ReactNode;
  /** Shortcut hint in the workspace menu, e.g. "⌘2" */
  shortcut?: string;
};

export type SidebarCredits = {
  label: string;
  used: number;
  total: number;
  /** Muted line under the bar */
  note: string;
  actionLabel?: string;
};

export type SidebarUser = {
  name: string;
  email: string;
  avatarSrc?: string;
};

/** Everything the sidebar shows. Every field has a Northwind default. */
export type SidebarData = {
  /** The current workspace, at the top of the sidebar */
  workspace: SidebarWorkspace;
  /** Every workspace of the account, listed in the workspace menu (current one checked) */
  workspaces: SidebarWorkspace[];
  /** Main destinations, under the search field */
  nav: SidebarNavItem[];
  /** Label of the agents group */
  agentsLabel: string;
  agents: SidebarAgent[];
  /** Label of the second group */
  workspaceLabel: string;
  workspaceNav: SidebarNavItem[];
  /** Credits card above the user row. null hides it. */
  credits: SidebarCredits | null;
  user: SidebarUser;
};

export const defaultSidebarWorkspace: SidebarWorkspace = {
  id: "northwind",
  name: "Northwind",
  plan: "Team plan, 64 members",
  meta: "Team, 64 members",
};

export const defaultSidebarData: SidebarData = {
  workspace: defaultSidebarWorkspace,
  workspaces: [
    defaultSidebarWorkspace,
    { id: "northwind-labs", name: "Northwind Labs", plan: "Free plan, 3 members", meta: "Free, 3 members", shortcut: "⌘2" },
    { id: "marsh-studio", name: "Marsh Studio", plan: "Pro plan, 12 members", meta: "Pro, 12 members", shortcut: "⌘3" },
  ],
  nav: [
    { id: "home", label: "Home", icon: icon(House) },
    { id: "inbox", label: "Inbox", icon: icon(Inbox), count: 4 },
    { id: "agents", label: "Agents", icon: icon(Sparkles), count: 2 },
    { id: "schedules", label: "Schedules", icon: icon(Calendar) },
    { id: "reports", label: "Reports", icon: icon(ChartColumn) },
    { id: "customers", label: "Customers", icon: icon(BookUser) },
  ],
  agentsLabel: "Agents",
  agents: [
    { id: "billing-agent", name: "Billing agent", agent: "billing", status: "scheduled" },
    { id: "ops-agent", name: "Ops agent", agent: "ops", status: "scheduled" },
    { id: "support-agent", name: "Support agent", agent: "support", status: "running" },
    { id: "northwind-assistant", name: "Northwind Assistant", agent: "assistant", status: "paused" },
  ],
  workspaceLabel: "Workspace",
  workspaceNav: [
    { id: "members", label: "Members", icon: icon(Users) },
    { id: "billing", label: "Billing", icon: icon(CreditCard) },
    { id: "settings", label: "Settings", icon: icon(Settings) },
  ],
  credits: { label: "Credits", used: 7420, total: 10000, note: "7,420 of 10,000, resets Dec 1", actionLabel: "Upgrade plan" },
  user: { name: "Elena Marsh", email: "elena@northwind.io" },
};
