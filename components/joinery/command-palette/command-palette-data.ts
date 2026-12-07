import { createElement } from "react";
import {
  BookUser,
  Building2,
  CalendarPlus,
  ChartColumn,
  CreditCard,
  FileText,
  House,
  Inbox,
  Moon,
  Receipt,
  Settings,
  Sparkles,
  UserPlus,
  Users,
} from "lucide-react";
import type { CommandItem } from "@/components/joinery/command-menu/command-menu";
import type { BadgeTone } from "@/components/joinery/badge/badge";

const icon = (Icon: typeof House) => createElement(Icon);

export type CommandPaletteScope = "pages" | "people" | "records" | "actions";

/**
 * One row of the palette: a Command menu item plus what a global search needs. People show an
 * avatar, records a status badge, and every row may carry a muted line and a key sequence.
 */
export type CommandPaletteItem = Omit<CommandItem, "shortcut"> & {
  /** Muted text after the label: a role, a customer, a section */
  meta?: string;
  /** Keys shown on the right, one keycap each: ["G", "H"] */
  keys?: string[];
  /** Shows an avatar with this name in place of the icon */
  person?: string;
  /** Status of a record, in a Badge */
  badge?: { label: string; tone?: BadgeTone };
  href?: string;
};

export type CommandPaletteGroup = { scope: CommandPaletteScope; label: string; items: CommandPaletteItem[] };

export type CommandPaletteData = {
  placeholder: string;
  /** Labels of the scope switch, All first */
  scopes: { value: CommandPaletteScope | "all"; label: string }[];
  /** Shown above the groups while the query is empty */
  recentLabel: string;
  /** Ids of recent items, most recent first */
  recent: string[];
  groups: CommandPaletteGroup[];
  empty: { title: string; description: string; clearLabel: string; askLabel: string };
  hints: { navigate: string; open: string; scope: string; close: string };
};

export const defaultCommandPaletteData: CommandPaletteData = {
  placeholder: "Search Northwind or type a command",
  scopes: [
    { value: "all", label: "All" },
    { value: "pages", label: "Pages" },
    { value: "people", label: "People" },
    { value: "records", label: "Records" },
    { value: "actions", label: "Actions" },
  ],
  recentLabel: "Recent",
  recent: ["acme", "inv-0142", "tomas", "reports"],
  groups: [
    {
      scope: "pages",
      label: "Pages",
      items: [
        { id: "home", label: "Home", icon: icon(House), meta: "Today in Northwind", keys: ["G", "H"] },
        { id: "inbox", label: "Inbox", icon: icon(Inbox), meta: "4 waiting on you", keys: ["G", "I"] },
        { id: "agents", label: "Agents", icon: icon(Sparkles), meta: "4 agents, 2 need you", keys: ["G", "A"] },
        { id: "reports", label: "Reports", icon: icon(ChartColumn), meta: "Revenue, churn and agent spend", keys: ["G", "R"] },
        { id: "customers", label: "Customers", icon: icon(BookUser), meta: "312 accounts", keys: ["G", "C"] },
        { id: "members", label: "Members", icon: icon(Users), meta: "Settings", keywords: ["team", "seats"] },
        { id: "billing", label: "Billing", icon: icon(CreditCard), meta: "Settings", keywords: ["plan", "invoice"] },
        { id: "settings", label: "Settings", icon: icon(Settings), keys: ["G", "S"] },
      ],
    },
    {
      scope: "people",
      label: "People",
      items: [
        { id: "elena", label: "Elena Marsh", person: "Elena Marsh", meta: "Owner, elena@northwind.io", keywords: ["you"] },
        { id: "tomas", label: "Tomas Reyes", person: "Tomas Reyes", meta: "Admin, tomas@northwind.io" },
        { id: "amara", label: "Amara Okafor", person: "Amara Okafor", meta: "Admin, amara@northwind.io" },
        { id: "lucas", label: "Lucas Ferrand", person: "Lucas Ferrand", meta: "Member, lucas@northwind.io" },
        { id: "mei", label: "Mei Tanaka", person: "Mei Tanaka", meta: "Member, mei@northwind.io" },
        { id: "nina", label: "Nina Brooks", person: "Nina Brooks", meta: "Member, suspended", keywords: ["nina@northwind.io"] },
        { id: "sara", label: "Sara Kim", person: "Sara Kim", meta: "Invited, sara@northwind.io" },
        { id: "leo", label: "Leo Martin", person: "Leo Martin", meta: "Invited as admin, leo@northwind.io" },
      ],
    },
    {
      scope: "records",
      label: "Records",
      items: [
        { id: "acme", label: "Acme Corp", icon: icon(Building2), meta: "Customer, renewal on Dec 12", badge: { label: "Renewal", tone: "info" } },
        { id: "inv-0142", label: "INV-2026-0142", icon: icon(Receipt), meta: "Northwind, $960.00", badge: { label: "Paid", tone: "success" }, keywords: ["invoice"] },
        { id: "inv-2041", label: "INV-2026-0139", icon: icon(Receipt), meta: "Globex, charged twice", badge: { label: "Refund review", tone: "warning" }, keywords: ["invoice", "refund"] },
        { id: "initech", label: "Initech pilot", icon: icon(FileText), meta: "Deal, $18,400", badge: { label: "Proposal" } },
        { id: "lumen", label: "Lumen Labs", icon: icon(Building2), meta: "Customer since March" },
      ],
    },
    {
      scope: "actions",
      label: "Actions",
      items: [
        { id: "new-schedule", label: "New schedule", icon: icon(CalendarPlus), meta: "Run an agent on a timer", keys: ["C"], keywords: ["create", "agent", "run"] },
        { id: "invite", label: "Invite members", icon: icon(UserPlus), meta: "16 seats left", keys: ["I"], keywords: ["team", "seat"] },
        { id: "ask", label: "Ask Northwind Assistant", icon: icon(Sparkles), keys: ["⌘", "J"], keywords: ["ai", "agent", "help"] },
        { id: "theme", label: "Switch to dark theme", icon: icon(Moon), keys: ["⌘", "⇧", "L"], keywords: ["appearance", "mode"] },
      ],
    },
  ],
  empty: {
    title: "Nothing in Northwind matches",
    description: "Try a name, a customer or an invoice number such as INV-2026-0139.",
    clearLabel: "Clear search",
    askLabel: "Ask the Assistant",
  },
  hints: { navigate: "Navigate", open: "Open", scope: "Switch scope", close: "Close" },
};
