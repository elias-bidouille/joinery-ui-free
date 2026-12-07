export type ErrorPageVariant = "not-found" | "server-error" | "maintenance";
export type ErrorPageLayout = "in-app" | "standalone";

/** A label and value row under the message: request ID, time, window */
export type ErrorDetail = { label: string; value: string; /** Shows a Copy button */ copy?: boolean };

/** A page suggested on the 404 */
export type ErrorLink = { id: string; label: string; description: string; href?: string };

export type ErrorPageCopy = {
  /** Small line above the title: "Error 404" */
  code: string;
  title: string;
  description: string;
  primaryLabel: string;
  secondaryLabel: string;
  /** Title of the tray under the message */
  detailsTitle?: string;
  /** Muted text on the right of that title */
  detailsAside?: string;
  details?: ErrorDetail[];
};

/** Every text of the three error pages, so a product swaps copy without touching JSX */
export type ErrorPagesData = {
  product: string;
  workspace: string;
  /** The path that was not found, shown on the 404 */
  path: string;
  searchPlaceholder: string;
  suggestions: ErrorLink[];
  statusUrl: string;
  pages: Record<ErrorPageVariant, ErrorPageCopy>;
  footerLinks: { label: string; href: string }[];
};

export const defaultErrorPagesData: ErrorPagesData = {
  product: "Harbor",
  workspace: "Northwind",
  path: "/northwind/reports/q3-churn",
  searchPlaceholder: "Search pages, people and records",
  suggestions: [
    { id: "home", label: "Home", description: "Today in Northwind" },
    { id: "reports", label: "Reports", description: "Revenue, churn and agent spend" },
    { id: "members", label: "Members", description: "64 people in Northwind" },
    { id: "settings", label: "Settings", description: "Workspace, billing and security" },
  ],
  statusUrl: "https://status.harbor.app",
  pages: {
    "not-found": {
      code: "Error 404",
      title: "This page does not exist",
      description: "The link may be old, or the page was moved or deleted. Search for it, or start again from Home.",
      primaryLabel: "Go to Home",
      secondaryLabel: "Go back",
      detailsTitle: "Pages people open most",
      detailsAside: "In Northwind",
    },
    "server-error": {
      code: "Error 500",
      title: "Something went wrong on our side",
      description: "Your data is safe and nothing was changed. Try again in a moment; if it keeps failing, send us the request ID.",
      primaryLabel: "Try again",
      secondaryLabel: "Check status",
      detailsTitle: "Details for support",
      details: [
        { label: "Request ID", value: "req_8F3K2M9QX4", copy: true },
        { label: "Time", value: "Nov 27, 2026 at 10:14 ET" },
        { label: "Page", value: "/northwind/reports" },
      ],
    },
    maintenance: {
      code: "Scheduled maintenance",
      title: "Harbor is down for maintenance",
      description: "We are upgrading the database behind Northwind. Agent runs are paused and resume on their own when we are back.",
      primaryLabel: "Try again",
      secondaryLabel: "View status page",
      detailsTitle: "Maintenance window",
      detailsAside: "Announced Nov 20",
      details: [
        { label: "Started", value: "Today at 2:00 ET" },
        { label: "Back by", value: "Today at 2:30 ET" },
        { label: "Agent runs", value: "Paused, 3 queued" },
      ],
    },
  },
  footerLinks: [
    { label: "Status", href: "https://status.harbor.app" },
    { label: "Help", href: "#" },
  ],
};
