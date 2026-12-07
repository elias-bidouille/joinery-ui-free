import type { AuthProvider } from "@/components/joinery/sign-in/auth-layout";

export type SignUpStep = "account" | "workspace" | "invite" | "done";

export type SignUpValues = {
  name: string;
  email: string;
  password: string;
  workspace: string;
  /** Workspace URL, host included: "harbor.app/northwind" */
  url: string;
  teamSize: string;
  role: string;
  invites: string[];
  inviteRole: string;
  /** Let anyone with the email domain join */
  openDomain: boolean;
};

export type SignUpNextStep = { id: string; title: string; description: string; done?: boolean };

export type SignUpData = {
  product: string;
  /** "harbor.app/" before the slug */
  host: string;
  steps: { id: SignUpStep; label: string }[];
  providers: AuthProvider[];
  account: { title: string; description: string; submitLabel: string; legal: string };
  workspace: {
    title: string;
    description: string;
    nameSource: string;
    urlSource: string;
    teamSizes: string[];
    roles: string[];
  };
  invite: {
    title: string;
    description: string;
    hint: string;
    roles: string[];
    domainTitle: string;
    domainDescription: string;
    skipNote: string;
  };
  done: {
    title: string;
    description: string;
    nextTitle: string;
    nextSteps: SignUpNextStep[];
    openLabel: string;
  };
  preview: { title: string; body: string; badge: string; trial: string; owner: string; invited: string };
  /** Names of known addresses, shown in the preview instead of the email */
  people: Record<string, string>;
};

export const defaultSignUpValues: SignUpValues = {
  name: "Elena Marsh",
  email: "elena@northwind.io",
  password: "harbor-tide-2026!",
  workspace: "",
  url: "",
  teamSize: "51-200",
  role: "Operations lead",
  invites: ["tomas@northwind.io", "priya@northwind.io"],
  inviteRole: "Member",
  openDomain: false,
};

export const defaultSignUpData: SignUpData = {
  product: "Harbor",
  host: "harbor.app/",
  steps: [
    { id: "account", label: "Account" },
    { id: "workspace", label: "Workspace" },
    { id: "invite", label: "Invite" },
    { id: "done", label: "Done" },
  ],
  providers: [
    { id: "google", label: "Continue with Google", mark: "Google" },
    { id: "microsoft", label: "Continue with Microsoft", mark: "Microsoft" },
  ],
  account: {
    title: "Create your account",
    description: "Free for 14 days on the Team plan. No card needed.",
    submitLabel: "Create account",
    legal: "By creating an account you agree to the Terms of service and the Privacy policy.",
  },
  workspace: {
    title: "Name your workspace",
    description: "This is where your team and its agents work together. You can rename it later.",
    nameSource: "From your email domain, {domain}",
    urlSource: "Matches the workspace name",
    teamSizes: ["1-10", "11-50", "51-200", "201-500", "500+"],
    roles: ["Operations lead", "Founder or executive", "Finance", "Engineering", "Support", "Other"],
  },
  invite: {
    title: "Invite your teammates",
    description: "They join {workspace} as members. You can change roles at any time.",
    hint: "Paste a whole list: commas, spaces or new lines.",
    roles: ["Member", "Admin"],
    domainTitle: "Let anyone at {domain} join",
    domainDescription: "People with a {domain} email can join without an invite.",
    skipNote: "You can skip this and invite people later from Members.",
  },
  done: {
    title: "{workspace} is ready",
    description: "Your workspace is live at {url}. {invitees} will get their invite by email.",
    nextTitle: "Next steps",
    nextSteps: [
      { id: "invite", title: "Invite your teammates", description: "{invitees} are invited", done: true },
      { id: "tools", title: "Connect your tools", description: "Stripe, Slack and HubSpot in a few clicks" },
      { id: "agent", title: "Create your first agent", description: "Start from Billing, Support or Ops" },
    ],
    openLabel: "Open {workspace}",
  },
  preview: {
    title: "Your workspace takes shape as you go",
    body: "Name it, invite your team, then put agents to work.",
    badge: "Team trial",
    trial: "14-day trial on the Team plan, ends Nov 26, 2026",
    owner: "Owner",
    invited: "Invited",
  },
  people: { "tomas@northwind.io": "Tomas Reyes", "priya@northwind.io": "Priya Nair" },
};
