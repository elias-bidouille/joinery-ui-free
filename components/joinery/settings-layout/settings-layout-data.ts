import { createElement, type ReactNode } from "react";
import { Bell, CreditCard, Lock, Plug, Settings, Shield, Sparkle, TriangleAlert, User, Users } from "lucide-react";

const icon = (Icon: typeof Bell) => createElement(Icon);

export type SettingsSectionId =
  | "profile"
  | "account"
  | "general"
  | "members"
  | "billing"
  | "notifications"
  | "security"
  | "integrations"
  | "agents"
  | "danger-zone";

/** One item of the section nav */
export type SettingsNavItem = {
  id: SettingsSectionId | (string & {});
  label: string;
  icon: ReactNode;
  /** Small muted count on the right, e.g. Members 64 */
  count?: number;
  href?: string;
};

/** A group of the section nav. A group without label sits after a gap (Danger zone). */
export type SettingsNavGroup = {
  label?: string;
  items: SettingsNavItem[];
};

export const defaultSettingsNav: SettingsNavGroup[] = [
  {
    label: "Your account",
    items: [
      { id: "profile", label: "Profile", icon: icon(User) },
      { id: "account", label: "Account", icon: icon(Lock) },
    ],
  },
  {
    label: "Workspace",
    items: [
      { id: "general", label: "General", icon: icon(Settings) },
      { id: "members", label: "Members", icon: icon(Users), count: 64 },
      { id: "billing", label: "Billing", icon: icon(CreditCard) },
      { id: "notifications", label: "Notifications", icon: icon(Bell) },
      { id: "security", label: "Security", icon: icon(Shield) },
      { id: "integrations", label: "Integrations", icon: icon(Plug), count: 6 },
      { id: "agents", label: "Agents", icon: icon(Sparkle), count: 4 },
    ],
  },
  { items: [{ id: "danger-zone", label: "Danger zone", icon: icon(TriangleAlert) }] },
];

export const defaultSettingsCopy = {
  title: "Settings",
  description: "Your account and the Northwind workspace, shared by 64 members",
  searchPlaceholder: "Search settings",
  savedLabel: "Changes saved",
};

/* ---------------------------------------------------------------------------------------------
 * General section
 * -------------------------------------------------------------------------------------------*/

export type GeneralSettingsValues = {
  name: string;
  slug: string;
  timezone: string;
  language: string;
  weekStart: "monday" | "sunday";
};

export const defaultGeneralValues: GeneralSettingsValues = {
  name: "Northwind",
  slug: "northwind",
  timezone: "america-new-york",
  language: "en-us",
  weekStart: "monday",
};

export const timezoneOptions = [
  { value: "america-los-angeles", label: "(GMT-08:00) Pacific Time, Los Angeles" },
  { value: "america-denver", label: "(GMT-07:00) Mountain Time, Denver" },
  { value: "america-chicago", label: "(GMT-06:00) Central Time, Chicago" },
  { value: "america-new-york", label: "(GMT-05:00) Eastern Time, New York" },
  { value: "europe-london", label: "(GMT+00:00) London" },
  { value: "europe-paris", label: "(GMT+01:00) Paris, Berlin" },
];

export const languageOptions = [
  { value: "en-us", label: "English (United States)" },
  { value: "en-gb", label: "English (United Kingdom)" },
  { value: "fr-fr", label: "French (France)" },
  { value: "de-de", label: "German (Germany)" },
  { value: "es-es", label: "Spanish (Spain)" },
];

export const generalFieldLabels: Record<keyof GeneralSettingsValues, string> = {
  name: "Workspace name",
  slug: "Workspace URL",
  timezone: "timezone",
  language: "language",
  weekStart: "week start",
};

export const defaultGeneralMeta = {
  lastChanged: "Last changed by Tomas Reyes, Oct 28",
  workspaceId: "wsp_7Q2N4K",
  domain: ".harbor.app",
};

/* ---------------------------------------------------------------------------------------------
 * Notifications section
 * -------------------------------------------------------------------------------------------*/

export type NotificationChannel = "email" | "slack" | "inApp";

export type NotificationEvent = {
  id: string;
  label: string;
  description: string;
  channels: Record<NotificationChannel, boolean>;
  /** Shows the escalation line under the row (agent approvals) */
  escalation?: { afterMinutes: number; badge?: string };
};

export type NotificationGroup = { label: string; events: NotificationEvent[] };

const on = (email: boolean, slack: boolean, inApp: boolean) => ({ email, slack, inApp });

export const defaultNotificationGroups: NotificationGroup[] = [
  {
    label: "Billing",
    events: [
      { id: "payment-failed", label: "Payment failed", description: "A charge fails in Stripe", channels: on(true, true, true) },
      { id: "refund-issued", label: "Refund issued", description: "Someone on the team refunds a payment", channels: on(false, true, true) },
      { id: "invoice-overdue", label: "Invoice overdue", description: "7 days past the due date", channels: on(true, false, true) },
    ],
  },
  {
    label: "Members",
    events: [
      { id: "member-joined", label: "New member joined", description: "Someone accepts an invite", channels: on(false, true, true) },
      { id: "seats-full", label: "Seats almost full", description: "At 75 of 80 seats", channels: on(true, false, true) },
    ],
  },
  {
    label: "Agents",
    events: [
      {
        id: "agent-approval",
        label: "Agent needs your approval",
        description: "Billing agent and Ops agent ask you first",
        channels: on(false, true, true),
        escalation: { afterMinutes: 30, badge: "Recommended for agents" },
      },
      { id: "agent-failed", label: "Agent run failed", description: "A run stops with an error", channels: on(true, true, true) },
      { id: "agent-summary", label: "Weekly agent summary", description: "Fridays at 9:00, spend and decisions", channels: on(true, false, false) },
    ],
  },
];

export const escalationOptions = [
  { value: "15", label: "15 minutes" },
  { value: "30", label: "30 minutes" },
  { value: "60", label: "1 hour" },
  { value: "240", label: "4 hours" },
];

export const defaultNotificationsCopy = {
  title: "Notifications",
  description: "Where Northwind reaches you, Elena. Each member sets their own.",
  quietHours: {
    title: "Quiet hours",
    description: "No notifications from 20:00 to 8:00 Eastern Time. Agent approvals still reach you in-app.",
  },
};
