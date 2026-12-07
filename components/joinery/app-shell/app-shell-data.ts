import { createElement } from "react";
import { ArrowRight, CalendarPlus, House, Search, UserPlus } from "lucide-react";
import type { CommandGroup } from "@/components/joinery/command-menu/command-menu";
import type { BackgroundRun } from "@/components/joinery/running-now/running-now";
import { defaultSetupGroups, type SetupGroup } from "@/components/joinery/setup-guide/setup-guide";

const icon = (Icon: typeof House) => createElement(Icon);

// The sidebar data lives with the Sidebar component; the App shell keeps its names for it.
export type {
  SidebarNavItem as AppShellNavItem,
  SidebarAgentKind as AppShellAgentKind,
  SidebarAgentStatus as AppShellAgentStatus,
  SidebarAgent as AppShellAgent,
  SidebarWorkspace as AppShellWorkspace,
  SidebarCredits as AppShellCredits,
  SidebarUser as AppShellUser,
  SidebarData as AppShellSidebarData,
} from "@/components/joinery/sidebar/sidebar-data";
export { defaultSidebarWorkspace as defaultWorkspace, defaultSidebarData as defaultAppShellSidebar } from "@/components/joinery/sidebar/sidebar-data";

/** Command menu groups. "Go to" ids match nav ids, so picking one navigates. */
export const defaultAppShellCommands: CommandGroup[] = [
  {
    label: "Suggestions",
    items: [
      { id: "new-schedule", label: "New schedule", icon: icon(CalendarPlus), shortcut: "C", keywords: ["create", "agent", "run"] },
      { id: "invite-members", label: "Invite members", icon: icon(UserPlus), shortcut: "I", keywords: ["team", "seat"] },
      { id: "search-docs", label: "Search docs", icon: icon(Search), shortcut: "/", keywords: ["help"] },
    ],
  },
  {
    label: "Go to",
    items: [
      { id: "settings", label: "Settings", icon: icon(ArrowRight) },
      { id: "billing", label: "Billing", icon: icon(ArrowRight), keywords: ["plan", "invoice"] },
      { id: "members", label: "Members", icon: icon(ArrowRight), keywords: ["team", "people"] },
    ],
  },
];

/** Background runs behind the "1 running, 2 need you" pill */
export const defaultAppShellRuns: BackgroundRun[] = [
  { id: "refund", title: "Refund review", detail: "INV-2041 charged twice", agent: "billing", status: "needs-you" },
  { id: "seats", title: "Seat cleanup", detail: "6 inactive members", agent: "ops", status: "needs-you" },
  { id: "triage", title: "Triage Intercom inbox", detail: "18 of 31", agent: "support", status: "running" },
];

/** The docked setup guide: 2 of 6 done, next "Invite your teammates" */
export const defaultAppShellSetup: SetupGroup[] = defaultSetupGroups;

export type ShellMemberStatus = "Active" | "Invited" | "Suspended";

/** A row of the Members page shown in the App shell block */
export type ShellMember = {
  name: string;
  status: ShellMemberStatus;
  role: "Owner" | "Admin" | "Member";
  lastActive: string;
};

export const defaultShellMembers: ShellMember[] = [
  { name: "Elena Marsh", status: "Active", role: "Owner", lastActive: "Active now" },
  { name: "Tomas Reyes", status: "Active", role: "Admin", lastActive: "12 min ago" },
  { name: "Sara Kim", status: "Invited", role: "Member", lastActive: "Not yet" },
  { name: "Nina Brooks", status: "Suspended", role: "Member", lastActive: "Oct 28" },
  { name: "Amara Okafor", status: "Active", role: "Admin", lastActive: "1 hour ago" },
  { name: "Lucas Ferrand", status: "Active", role: "Member", lastActive: "Today" },
  { name: "Mei Tanaka", status: "Active", role: "Member", lastActive: "Nov 9" },
  { name: "Leo Martin", status: "Invited", role: "Admin", lastActive: "Not yet" },
];
