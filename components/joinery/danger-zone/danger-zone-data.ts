export type DangerImpactIcon = "users" | "bot" | "database" | "credit-card" | "hand";

export type DangerDependency = { id: string; icon: DangerImpactIcon; label: string; value: string };
export type DangerAdmin = { id: string; name: string; email: string; role: "Owner" | "Admin"; since: string; you?: boolean };
export type DangerImpact = { id: string; icon: DangerImpactIcon; title: string; detail: string };
export type ExportPart = { id: string; label: string; status: string; done?: boolean };

export type DangerZoneData = {
  workspace: string;
  ownerEmail: string;
  header: { title: string; description: string; aside: string };
  ownership: {
    title: string;
    transfer: { title: string; description: string; action: string };
    export: { title: string; description: string; action: string };
  };
  deletion: { title: string; aside: string; rowTitle: string; description: string; action: string };
  dependencies: { title: string; items: DangerDependency[]; footer: string };
  admins: DangerAdmin[];
  transferDialog: { description: string; label: string; hint: string; acknowledge: string; note: string; submit: string };
  deleteDialog: {
    description: string;
    impactTitle: string;
    impacts: DangerImpact[];
    agentCheck: string;
    agentAction: string;
    confirmLabel: string;
    confirmMatch: string;
    exportFirst: string;
    submit: string;
  };
  exportProgress: { started: string; cancel: string; total: number; done: number; unit: string; parts: ExportPart[]; note: string };
};

export const defaultDangerZoneData: DangerZoneData = {
  workspace: "Northwind",
  ownerEmail: "elena@northwind.io",
  header: {
    title: "Danger zone",
    description: "Actions that change who owns Northwind or remove its data. Only the owner can use them.",
    aside: "Owner: Elena Marsh",
  },
  ownership: {
    title: "Ownership and data",
    transfer: { title: "Transfer ownership", description: "Hand Northwind to another admin. You stay on as an admin. The new owner controls billing, the plan and this page.", action: "Transfer" },
    export: { title: "Export all data", description: "Members, agent runs, reports, files and billing in one ZIP. About 2.9 GB. We email the link to elena@northwind.io.", action: "Export" },
  },
  deletion: {
    title: "Delete workspace",
    aside: "Permanent",
    rowTitle: "Delete Northwind",
    description: "Removes the workspace, its agents and all of its data. 64 members lose access. This cannot be undone.",
    action: "Delete workspace",
  },
  dependencies: {
    title: "What depends on Northwind",
    footer: "Checked by Northwind Assistant at 10:40 AM",
    items: [
      { id: "members", icon: "users", label: "Members", value: "64 of 80 seats" },
      { id: "agents", icon: "bot", label: "Agents", value: "4, 1 running" },
      { id: "runs", icon: "hand", label: "Runs waiting on you", value: "2" },
      { id: "data", icon: "database", label: "Data", value: "12 months, 2.9 GB" },
      { id: "subscription", icon: "credit-card", label: "Subscription", value: "Team, renews Dec 1" },
    ],
  },
  admins: [
    { id: "elena", name: "Elena Marsh", email: "elena@northwind.io", role: "Owner", since: "Owner", you: true },
    { id: "tomas", name: "Tomas Reyes", email: "tomas@northwind.io", role: "Admin", since: "Since Feb 2025" },
    { id: "amara", name: "Amara Okafor", email: "amara@northwind.io", role: "Admin", since: "Since Jun 2025" },
  ],
  transferDialog: {
    description: "Choose an admin to own Northwind. You stay on as an admin.",
    label: "New owner",
    hint: "Only admins can become owner",
    acknowledge: "I understand I lose billing, plan and deletion rights for Northwind",
    note: "{first} gets an email and has 7 days to accept. You stay owner until then.",
    submit: "Transfer to {first}",
  },
  deleteDialog: {
    description: "This removes the workspace for everyone. It cannot be undone.",
    impactTitle: "What will be deleted",
    impacts: [
      { id: "members", icon: "users", title: "64 members", detail: "lose access right away" },
      { id: "agents", icon: "bot", title: "4 agents", detail: "stop and are deleted with their memory" },
      { id: "data", icon: "database", title: "12 months of data", detail: "runs, reports and files" },
      { id: "subscription", icon: "credit-card", title: "Active subscription", detail: "Team plan ends today, no further charges" },
    ],
    agentCheck: "4 agents will stop: Billing, Support, Ops, Northwind Assistant; 2 runs are waiting on you",
    agentAction: "Review runs",
    confirmLabel: "Type Northwind to confirm",
    confirmMatch: "Matches the workspace name",
    exportFirst: "Export data first",
    submit: "Delete workspace",
  },
  exportProgress: {
    started: "Started by Elena Marsh at 10:38 AM",
    cancel: "Cancel export",
    total: 2.9,
    done: 2.2,
    unit: "GB",
    parts: [
      { id: "members", label: "Members and roles", status: "Done", done: true },
      { id: "runs", label: "Agent runs and memory", status: "Done", done: true },
      { id: "files", label: "Reports and files", status: "1.4 of 2.1 GB" },
      { id: "billing", label: "Billing history", status: "Waiting" },
    ],
    note: "We will email elena@northwind.io when the ZIP is ready, usually within 15 minutes. You can leave this page.",
  },
};
