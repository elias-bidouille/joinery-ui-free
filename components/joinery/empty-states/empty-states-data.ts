export type EmptyStateKind = "first-run" | "no-results" | "error" | "no-permission";

export type EmptyListItem = { id: string; title: string; meta: string; actionLabel: string; person?: string };
export type EmptyDetail = { label: string; value: string };

/** One state: the message, its action, and the list or details under it */
export type EmptyStateContent = {
  title: string;
  description: string;
  actionLabel: string;
  section: { label: string; aside: string };
  items?: EmptyListItem[];
  details?: EmptyDetail[];
  footer: string;
  footerActions: string[];
};

export type EmptyStatesData = {
  /** The page or list the states belong to */
  title: string;
  newLabel: string;
  searchPlaceholder: string;
  /** The query of the no-results state */
  query: string;
  states: Record<EmptyStateKind, EmptyStateContent>;
};

export const defaultEmptyStatesData: EmptyStatesData = {
  title: "Schedules",
  newLabel: "New schedule",
  searchPlaceholder: "Search schedules",
  query: "invoce",
  states: {
    "first-run": {
      title: "No schedules yet",
      description: "Schedules run your jobs at a set time. Create the first one to get started.",
      actionLabel: "New schedule",
      section: { label: "Start from a template", aside: "3 templates" },
      items: [
        { id: "daily", title: "Daily digest", meta: "Every day at 9:00", actionLabel: "Use template" },
        { id: "weekly", title: "Weekly report", meta: "Every Friday at 9:00", actionLabel: "Use template" },
        { id: "invoices", title: "Invoice reminders", meta: "On the 1st of each month", actionLabel: "Use template" },
      ],
      footer: "Templates can be edited before the first run",
      footerActions: ["Read the guide"],
    },
    "no-results": {
      title: "No results for \"{query}\"",
      description: "Check the spelling or clear the search to see every schedule.",
      actionLabel: "Clear search",
      section: { label: "Close matches", aside: "2 of 12 schedules" },
      items: [
        { id: "invoices", title: "Invoice reminders", meta: "On the 1st of each month, last run Nov 1", actionLabel: "Open" },
        { id: "export", title: "Invoice export", meta: "Every Friday at 18:00, last run Nov 6", actionLabel: "Open" },
      ],
      footer: "Searched the names and descriptions of 12 schedules",
      footerActions: [],
    },
    error: {
      title: "Schedules could not load",
      description: "The request failed. Your schedules are safe and still running.",
      actionLabel: "Try again",
      section: { label: "What failed", aside: "Today at 10:52" },
      details: [
        { label: "Request", value: "GET /v1/schedules" },
        { label: "Status", value: "503 Service unavailable" },
        { label: "Attempts", value: "3, last one 20 seconds ago" },
        { label: "Request ID", value: "req_8f2c41d7" },
      ],
      footer: "Next automatic retry in 30 seconds",
      footerActions: ["Copy details", "Contact support"],
    },
    "no-permission": {
      title: "You do not have access to schedules",
      description: "Ask a workspace admin for the Editor role to see and edit them.",
      actionLabel: "Request access",
      section: { label: "Who can grant access", aside: "Owner and 6 admins, most active first" },
      items: [
        { id: "elena", title: "Elena Marsh", meta: "Owner, active 2 min ago", actionLabel: "Ask", person: "Elena Marsh" },
        { id: "tomas", title: "Tomas Reyes", meta: "Admin, active 1 hour ago", actionLabel: "Ask", person: "Tomas Reyes" },
        { id: "amara", title: "Amara Okafor", meta: "Admin, active yesterday", actionLabel: "Ask", person: "Amara Okafor" },
      ],
      footer: "Signed in as lucas@northwind.io, Member role",
      footerActions: ["Switch account"],
    },
  },
};
