import type { BadgeTone } from "@/components/joinery/badge/badge";
import type { BreakdownRange } from "@/components/joinery/compact-breakdown/compact-breakdown";
import { defaultKpiSeries, type KpiSeries } from "@/components/joinery/kpi-chart/kpi-chart";
import { defaultUsagePeriods, type UsagePeriod } from "@/components/joinery/usage-meter/usage-meter";
import type { SetupGroup } from "@/components/joinery/setup-guide/setup-guide";
import type { AppShellAgentKind } from "@/components/joinery/app-shell/app-shell";

/** One card of the KPI row */
export type DashboardKpi = {
  id: string;
  label: string;
  value: string;
  /** Pill before the caption: "+9.1%", "-2.1%", "74%" */
  change?: string;
  changeTone?: BadgeTone;
  /** Muted text after the pill */
  caption: string;
};

/** One line of Recent activity: "Elena Marsh changed the billing email" */
export type DashboardActivity = {
  id: string;
  name: string;
  action: string;
  time: string;
  avatarSrc?: string;
};

/** A suggested agent of a new workspace */
export type DashboardAgentTemplate = {
  id: string;
  agent: AppShellAgentKind;
  name: string;
  description: string;
};

export type DashboardOverviewData = {
  greeting: string;
  description: string;
  /** Range of the date picker; the compare range is the previous period */
  range: { from: Date; to: Date };
  /** Anchor of the date picker presets */
  today: Date;
  exportLabel: string;
  kpis: DashboardKpi[];
  revenue: {
    title: string;
    period: string;
    value: string;
    change: string;
    labels: string[];
    series: KpiSeries[];
  };
  channels: { title: string; caption: string; ranges: BreakdownRange[] };
  usage: { title: string; subtitle: string; limit: number; periods: UsagePeriod[] };
  activity: { title: string; items: DashboardActivity[]; footer: string; viewAllLabel: string };
};

export const defaultDashboardOverviewData: DashboardOverviewData = {
  greeting: "Good morning, Elena",
  description: "How Northwind did over the last 7 days.",
  range: { from: new Date(2026, 10, 7), to: new Date(2026, 10, 13) },
  today: new Date(2026, 10, 13),
  exportLabel: "Export",
  kpis: [
    { id: "revenue", label: "Revenue", value: "$94.5k", change: "+9.1%", changeTone: "success", caption: "vs previous 7 days" },
    { id: "orders", label: "Orders", value: "1,284", change: "-2.1%", changeTone: "danger", caption: "vs previous 7 days" },
    { id: "members", label: "Active members", value: "51 of 64", change: "+3", changeTone: "success", caption: "since last week" },
    { id: "credits", label: "Credits used", value: "7,420", change: "74%", changeTone: "neutral", caption: "of 10,000, resets Dec 1" },
  ],
  revenue: {
    title: "Revenue",
    period: "Last 7 days",
    value: "$94.5k",
    change: "+$7.9k",
    labels: ["Nov 7", "Nov 8", "Nov 9", "Nov 10", "Nov 11", "Nov 12", "Nov 13"],
    series: defaultKpiSeries,
  },
  channels: {
    title: "First orders by channel",
    caption: "Revenue from new customers",
    ranges: [
      {
        value: "7d",
        label: "7d",
        change: "+12.4%",
        parts: [
          { name: "Direct", amount: 4820 },
          { name: "Organic search", amount: 3910 },
          { name: "Referrals", amount: 2240 },
          { name: "Social", amount: 1680 },
          { name: "Email", amount: 940 },
        ],
      },
      {
        value: "30d",
        label: "30d",
        change: "+8.1%",
        parts: [
          { name: "Direct", amount: 19240 },
          { name: "Organic search", amount: 17880 },
          { name: "Referrals", amount: 8460 },
          { name: "Social", amount: 6120 },
          { name: "Email", amount: 4310 },
        ],
      },
      {
        value: "90d",
        label: "90d",
        change: "-2.3%",
        parts: [
          { name: "Organic search", amount: 55120 },
          { name: "Direct", amount: 54380 },
          { name: "Referrals", amount: 24900 },
          { name: "Social", amount: 19650 },
          { name: "Email", amount: 13020 },
        ],
      },
    ],
  },
  usage: { title: "Northwind", subtitle: "Team plan, resets Dec 1", limit: 10000, periods: defaultUsagePeriods },
  activity: {
    title: "Recent activity",
    viewAllLabel: "View all",
    footer: "7 of 128 events since Oct 27",
    items: [
      { id: "a1", name: "Elena Marsh", action: "changed the billing email", time: "2 min ago" },
      { id: "a2", name: "Amara Okafor", action: "exported the revenue report", time: "Yesterday" },
      { id: "a3", name: "Tomas Reyes", action: "invited Sara Kim as Member", time: "Nov 11" },
      { id: "a4", name: "Lucas Ferrand", action: "scheduled the Weekly report", time: "3 days ago" },
      { id: "a5", name: "Mei Tanaka", action: "connected the calendar integration", time: "Nov 9" },
      { id: "a6", name: "Elena Marsh", action: "upgraded Northwind to the Team plan", time: "Nov 3" },
      { id: "a7", name: "Tomas Reyes", action: "paused the Ops agent", time: "Oct 29" },
    ],
  },
};

/** The empty state: Northwind Labs on the day it was created */
export type DashboardEmptyData = {
  workspace: { name: string; plan: string };
  greeting: string;
  description: string;
  inviteLabel: string;
  kpis: DashboardKpi[];
  revenue: { title: string; period: string; emptyTitle: string; emptyDescription: string; actionLabel: string; footer: string };
  agents: { title: string; actionLabel: string; items: DashboardAgentTemplate[]; footer: string };
  setup: SetupGroup[];
  activity: { title: string; items: DashboardActivity[]; footer: string; viewAllLabel: string };
  credits: { used: number; total: number; note: string };
};

export const defaultDashboardEmptyData: DashboardEmptyData = {
  workspace: { name: "Northwind Labs", plan: "Free plan, 3 members" },
  greeting: "Welcome to Northwind Labs, Elena",
  description: "A fresh workspace. Connect Stripe and this page fills in with your numbers.",
  inviteLabel: "Invite teammates",
  kpis: [
    { id: "revenue", label: "Revenue", value: "$0", caption: "Connect Stripe to see revenue" },
    { id: "orders", label: "Orders", value: "0", caption: "Connect Stripe to see orders" },
    { id: "members", label: "Active members", value: "3 of 3", caption: "Joined today" },
    { id: "credits", label: "Credits used", value: "0", caption: "of 1,000, resets Dec 13" },
  ],
  revenue: {
    title: "Revenue",
    period: "Last 7 days",
    emptyTitle: "No revenue yet",
    emptyDescription: "Payments, orders and first orders by channel show up here.",
    actionLabel: "Connect Stripe",
    footer: "Stripe brings up to 18 months of history",
  },
  agents: {
    title: "Suggested agents",
    actionLabel: "Templates",
    footer: "Every agent starts in Ask first mode",
    items: [
      { id: "billing", agent: "billing", name: "Billing agent", description: "Retries failed payments once Stripe is connected" },
      { id: "support", agent: "support", name: "Support agent", description: "Triages Intercom conversations as they come in" },
      { id: "ops", agent: "ops", name: "Ops agent", description: "Keeps seats tidy as members join" },
    ],
  },
  setup: [
    {
      id: "workspace",
      title: "Set up Northwind Labs",
      tasks: [
        { id: "name", label: "Name the workspace", done: true },
        { id: "verify", label: "Verify your email", done: true },
        { id: "stripe", label: "Connect Stripe" },
        { id: "invite", label: "Invite your teammates" },
      ],
    },
    { id: "agents", title: "Create your first agent", tasks: [{ id: "template", label: "Start from a template" }] },
    { id: "plan", title: "Pick a plan", tasks: [{ id: "plan", label: "Compare Free and Team" }] },
  ],
  activity: {
    title: "Recent activity",
    viewAllLabel: "View all",
    footer: "3 events since Northwind Labs was created",
    items: [
      { id: "e1", name: "Priya Nair", action: "joined from your invite", time: "Today" },
      { id: "e2", name: "Tomas Reyes", action: "joined from your invite", time: "Today" },
      { id: "e3", name: "Elena Marsh", action: "created Northwind Labs", time: "Today" },
    ],
  },
  credits: { used: 0, total: 1000, note: "0 of 1,000, resets Dec 13" },
};
