import type { BadgeTone } from "@/components/joinery/badge/badge";
import type { FilterGroup, FilterValue } from "@/components/joinery/filter-menu/filter-menu";

export type DataTableMember = {
  id: string;
  name: string;
  email: string;
  status: "Active" | "Invited" | "Suspended";
  role: "Owner" | "Admin" | "Member";
  lastActive: string;
  /** Sort key for Last active: minutes since the last visit (Infinity for never) */
  lastActiveMinutes: number;
};

/** One column. `kind` picks the cell look; `sortValue` defaults to the field itself. */
export type DataTableColumn<T> = {
  id: keyof T & string;
  label: string;
  /** Width in px; the last data column takes the rest */
  width?: number;
  kind?: "text" | "muted" | "user" | "badge";
  sortable?: boolean;
  sortValue?: (row: T) => string | number;
  /** Badge tone of a value, for kind "badge" */
  tone?: (row: T) => BadgeTone;
};

/** A saved view: a tab over the table with its own filters */
export type DataTableView = { id: string; label: string; filters: FilterValue };

export type DataTableBulkAction = { id: string; label: string; tone?: "danger" };
export type DataTableRowAction = { id: string; label: string; tone?: "danger" };

export const statusTone: Record<DataTableMember["status"], BadgeTone> = { Active: "success", Invited: "info", Suspended: "warning" };

export const defaultDataTableColumns: DataTableColumn<DataTableMember>[] = [
  { id: "name", label: "Name", width: 240, kind: "user", sortable: true },
  { id: "status", label: "Status", width: 120, kind: "badge", tone: (r) => statusTone[r.status] },
  { id: "role", label: "Role", width: 254, kind: "muted", sortable: true },
  { id: "lastActive", label: "Last active", kind: "muted", sortable: true, sortValue: (r) => r.lastActiveMinutes },
];

export const defaultDataTableFilters: FilterGroup[] = [
  {
    id: "status",
    label: "Status",
    prefixChip: true,
    options: [
      { value: "Active", label: "Active" },
      { value: "Invited", label: "Invited" },
      { value: "Suspended", label: "Suspended" },
    ],
  },
  {
    id: "role",
    label: "Role",
    prefixChip: true,
    options: [
      { value: "Owner", label: "Owner" },
      { value: "Admin", label: "Admin" },
      { value: "Member", label: "Member" },
    ],
  },
];

export const defaultDataTableViews: DataTableView[] = [
  { id: "all", label: "All members", filters: {} },
  { id: "admins", label: "Admins", filters: { role: ["Owner", "Admin"] } },
  { id: "pending", label: "Pending invites", filters: { status: ["Invited"] } },
];

export const defaultBulkActions: DataTableBulkAction[] = [
  { id: "role", label: "Change role" },
  { id: "resend", label: "Resend invite" },
  { id: "remove", label: "Remove", tone: "danger" },
];

export const defaultRowActions: DataTableRowAction[] = [
  { id: "role", label: "Change role" },
  { id: "resend", label: "Resend invite" },
  { id: "suspend", label: "Suspend" },
  { id: "remove", label: "Remove from Northwind", tone: "danger" },
];

const m = (name: string, status: DataTableMember["status"], role: DataTableMember["role"], lastActive: string, lastActiveMinutes: number): DataTableMember => ({
  id: name.toLowerCase().replace(/\s+/g, "-"),
  name,
  email: `${name.split(" ")[0].toLowerCase()}@northwind.io`,
  status,
  role,
  lastActive,
  lastActiveMinutes,
});

const named: DataTableMember[] = [
  m("Elena Marsh", "Active", "Owner", "Active now", 0),
  m("Tomas Reyes", "Active", "Admin", "12 min ago", 12),
  m("Sara Kim", "Invited", "Member", "Not yet", Infinity),
  m("Nina Brooks", "Suspended", "Member", "Oct 28", 23000),
  m("Amara Okafor", "Active", "Admin", "1 hour ago", 60),
  m("Lucas Ferrand", "Active", "Member", "Today", 240),
  m("Mei Tanaka", "Active", "Member", "Nov 9", 5800),
  m("Leo Martin", "Invited", "Admin", "Not yet", Infinity),
  m("Clara Jensen", "Active", "Admin", "Nov 11", 2900),
  m("Ibrahim Haddad", "Active", "Admin", "3 hours ago", 180),
  m("Noah Bennett", "Active", "Admin", "Nov 6", 10100),
  m("Sofia Lindqvist", "Active", "Admin", "Nov 10", 4400),
  m("Priya Nair", "Active", "Member", "Yesterday", 1400),
  m("Jonas Weber", "Active", "Member", "2 hours ago", 120),
  m("Daniel Costa", "Active", "Member", "Nov 12", 1500),
  m("Nora Lind", "Active", "Member", "Aug 2", 148000),
  m("Victor Haas", "Active", "Member", "Jul 18", 168000),
  m("Ines Duarte", "Active", "Member", "Jul 30", 151000),
  m("Owen Clarke", "Active", "Member", "Aug 9", 138000),
  m("Hana Ito", "Active", "Member", "Jun 24", 203000),
  m("Marco Bellini", "Active", "Member", "Aug 11", 135000),
];

// The rest of the 64 seats: members only, so the Active admins filter still finds 6
const first = ["Ava", "Ben", "Chloe", "David", "Emma", "Felix", "Grace", "Henry", "Isla", "Jack", "Kai", "Lena", "Max", "Nadia", "Omar", "Paula", "Quinn", "Rosa", "Sam", "Tara", "Uma", "Vera", "Will", "Yara", "Zane", "Alma", "Bruno", "Celia", "Dario", "Elsa", "Finn", "Gina", "Hugo", "Ivy", "Jude", "Kira", "Liam", "Mila", "Nils", "Olga", "Pia", "Remy", "Siri"];
const last = ["Moreau", "Hughes", "Petrov", "Silva", "Novak", "Larsen", "Romero", "Fischer", "Okoye", "Dubois", "Kowalski", "Brandt", "Rossi", "Andersen", "Mendes", "Varga", "Keller", "Sato", "Walsh", "Berg"];
const filler: DataTableMember[] = Array.from({ length: 64 - named.length }, (_, i) =>
  m(`${first[i % first.length]} ${last[(i * 7) % last.length]}`, "Active", "Member", `Nov ${12 - (i % 10)}`, 1500 + i * 1440),
);

export const defaultDataTableRows: DataTableMember[] = [...named, ...filler];

export const defaultDataTableCopy = {
  title: "Members",
  description: "64 people in Northwind",
  exportLabel: "Export",
  primaryLabel: "Invite members",
  searchPlaceholder: "Search members",
  noun: { one: "member", other: "members" },
  saveViewLabel: "Save as view",
  clearLabel: "Clear all",
};
