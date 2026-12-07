import type { AppShellAgentKind } from "@/components/joinery/app-shell/app-shell";

/** What opens under the current step */
export type ChecklistDetail = "import" | "templates";

export type ChecklistStep = {
  id: string;
  title: string;
  /** Why it matters, or what was done once done */
  description: string;
  /** Right of the row: a date when done, a duration when open */
  meta?: string;
  done?: boolean;
  /** Button on the row while the step is to do */
  actionLabel?: string;
  /** Content of the open step */
  detail?: ChecklistDetail;
  /** Description shown once the step is done */
  doneDescription?: string;
  /** Group of the folded Setup guide */
  group: string;
};

export type ChecklistAgentTemplate = {
  id: string;
  agent: AppShellAgentKind;
  name: string;
  /** One line in the rail */
  reason: string;
  /** Two lines on the template card */
  description: string;
  uses: string;
};

export type ChecklistLink = {
  id: string;
  title: string;
  description: string;
  icon: "plug" | "users" | "bell" | "shield";
  /** App whose logo replaces the icon, for a connection: "Slack" */
  app?: string;
};

export type OnboardingChecklistData = {
  title: string;
  description: string;
  hideLabel: string;
  checklistTitle: string;
  steps: ChecklistStep[];
  footer: string;
  skipLabel: string;
  importDetail: { hint: string; importLabel: string; templateLabel: string; seats: string };
  templatesDetail: { scratchLabel: string; source: string };
  agents: { title: string; source: string; footer: string; items: ChecklistAgentTemplate[] };
  trial: { title: string; ends: string; day: number; days: number; left: string; rows: { label: string; value: string }[]; footer: string; actionLabel: string };
  joinByDomain: { title: string; description: string; enabled: boolean };
  help: { title: string; description: string; actionLabel: string };
};

export const defaultOnboardingChecklistData: OnboardingChecklistData = {
  title: "Welcome to Northwind, Elena",
  description: "Day 2 of your Team trial. Three steps left before the whole team can work here.",
  hideLabel: "Hide checklist",
  checklistTitle: "Set up Northwind",
  footer: "Workspace created Nov 12 by Elena Marsh",
  skipLabel: "Skip for now",
  steps: [
    { id: "workspace", group: "Workspace and Stripe", title: "Create your workspace", description: "Northwind, app address northwind.harbor.app", meta: "Nov 12", done: true },
    { id: "invite", group: "Workspace and Stripe", title: "Invite teammates", description: "Tomas Reyes and Priya Nair joined", meta: "Nov 12", done: true },
    { id: "stripe", group: "Workspace and Stripe", title: "Connect Stripe", description: "4,212 invoices and 18 months of payments synced", meta: "Today", done: true },
    {
      id: "import",
      group: "Team and billing",
      title: "Import your members",
      description: "Bring the rest of the team in from a CSV. We match the columns for you.",
      doneDescription: "61 members imported, 64 of 80 seats used",
      meta: "About 2 min",
      detail: "import",
      actionLabel: "Import",
    },
    {
      id: "billing",
      group: "Team and billing",
      title: "Set up billing",
      description: "Pick your seats before the trial ends on Nov 26",
      doneDescription: "Team plan, 80 seats, Visa ending 4417 from Nov 26",
      actionLabel: "Add billing",
    },
    {
      id: "agent",
      group: "Your first agent",
      title: "Create your first agent",
      description: "Start from a template, it asks you before acting",
      meta: "About 3 min",
      detail: "templates",
      actionLabel: "Browse templates",
    },
  ],
  importDetail: { hint: "CSV with name, email and role, up to 500 rows", importLabel: "Import members", templateLabel: "Download template", seats: "77 of 80 seats free on the trial" },
  templatesDetail: { scratchLabel: "Start from scratch", source: "Suggested from your Stripe and Intercom data" },
  agents: {
    title: "Suggested agents",
    source: "From your Stripe data",
    footer: "Pick one in step 6. It starts in Ask first mode.",
    items: [
      { id: "billing", agent: "billing", name: "Billing agent", reason: "37 failed payments in October to retry", description: "Chases failed payments and drafts refunds. Asks you before any money moves.", uses: "Uses Stripe" },
      { id: "support", agent: "support", name: "Support agent", reason: "31 open Intercom conversations to triage", description: "Triages new Intercom conversations and drafts replies for your team to send.", uses: "Uses Intercom" },
      { id: "ops", agent: "ops", name: "Ops agent", reason: "Keeps seats tidy as members join", description: "Keeps seats tidy: flags inactive members and suggests who to remove.", uses: "Uses Members" },
    ],
  },
  trial: {
    title: "Team trial",
    ends: "Ends Nov 26",
    day: 2,
    days: 14,
    left: "13 days left",
    rows: [
      { label: "Seats", value: "3 of 80" },
      { label: "Credits", value: "120 of 10,000" },
    ],
    footer: "No card needed until Nov 26",
    actionLabel: "Compare plans",
  },
  joinByDomain: { title: "Anyone at northwind.io can join", description: "They join as Member", enabled: true },
  help: { title: "Want a hand with the import?", description: "20 minutes with our setup team", actionLabel: "Book a call" },
};

/** Almost done: five of six, members imported, billing set, the agent step open */
export const almostDoneChecklistData: OnboardingChecklistData = {
  ...defaultOnboardingChecklistData,
  title: "Almost there, Elena",
  description: "Five of six steps done. Your team is in, one agent and you are set.",
  footer: "Last step, about 3 minutes",
  steps: defaultOnboardingChecklistData.steps.map((s) =>
    s.id === "import" ? { ...s, done: true, meta: "10:32" } : s.id === "billing" ? { ...s, done: true, meta: "10:38" } : s.id === "agent" ? { ...s, description: "Pick a template. Agents start in Ask first mode, nothing runs without you." } : s,
  ),
  help: { title: "Not sure which agent fits?", description: "20 minutes with our setup team", actionLabel: "Book a call" },
};

export const defaultReadyData = {
  title: "Ready for the team",
  since: "Since 10:38",
  lead: "64 members can sign in to Northwind",
  detail: "Invites went out at 10:32. 58 opened them so far.",
  rows: [
    { label: "Seats", value: "64 of 80" },
    { label: "Plan", value: "Team, $12 per seat" },
    { label: "First invoice", value: "$960 on Nov 26" },
  ],
  footer: "Billing starts after the trial",
  actionLabel: "View billing",
};

export const defaultAfterSetup: { title: string; aside: string; items: ChecklistLink[] } = {
  title: "After setup",
  aside: "Optional",
  items: [
    { id: "slack", title: "Connect Slack", description: "Approve agent requests from Slack", icon: "plug", app: "Slack" },
    { id: "roles", title: "Review roles", description: "61 new members joined as Member", icon: "users" },
    { id: "notifications", title: "Choose notifications", description: "Where Northwind reaches you", icon: "bell" },
    { id: "two-factor", title: "Require two-factor", description: "Protect 64 member accounts", icon: "shield" },
  ],
};

/** The folded variant: Home with numbers, the checklist folded into the Setup guide card */
export const defaultCollapsedHome = {
  title: "Good morning, Elena",
  description: "Stripe finished syncing overnight. Here is how Northwind did this week.",
  guideTitle: "Finish setup",
  agentsFooter: "Open the checklist to pick one",
  kpis: [
    { id: "revenue", label: "Revenue", value: "$94.5k", change: "+9.1%", changeTone: "success" as const, caption: "vs previous 7 days" },
    { id: "orders", label: "Orders", value: "1,284", change: "-2.1%", changeTone: "danger" as const, caption: "vs previous 7 days" },
    { id: "teammates", label: "Teammates", value: "3 of 80", change: "+2", changeTone: "success" as const, caption: "joined yesterday" },
  ],
  activity: [
    { id: "c1", name: "Elena Marsh", action: "connected Stripe, 4,212 invoices synced", time: "9:40" },
    { id: "c2", name: "Priya Nair", action: "joined Northwind as Admin", time: "Nov 12" },
    { id: "c3", name: "Tomas Reyes", action: "joined Northwind as Member", time: "Nov 12" },
    { id: "c4", name: "Elena Marsh", action: "created the workspace Northwind", time: "Nov 12" },
  ],
};
