import type { BadgeTone } from "@/components/joinery/badge/badge";

/** How a value is drawn */
export type DescriptionValue =
  | { kind: "text"; text: string }
  | { kind: "badge"; text: string; tone?: BadgeTone }
  | { kind: "person"; name: string; src?: string; note?: string }
  | { kind: "link"; text: string; href: string };

export type DescriptionItem = {
  id: string;
  label: string;
  /** null or undefined shows "Not set" in grey */
  value?: string | DescriptionValue | null;
  /** Copy button on hover. true copies the shown text; a string copies that string instead. */
  copy?: boolean | string;
  /** Pencil on hover. Text values edit in place; others call onEdit. */
  editable?: boolean;
};

export const northwindCustomer: DescriptionItem[] = [
  { id: "company", label: "Company", value: "Acme Corp", editable: true },
  { id: "status", label: "Status", value: { kind: "badge", text: "Active", tone: "success" } },
  { id: "plan", label: "Plan", value: "Business, 50 seats" },
  { id: "owner", label: "Account owner", value: { kind: "person", name: "Jonas Weber", note: "Sales" }, editable: true },
  { id: "email", label: "Billing email", value: "billing@acmecorp.com", copy: true, editable: true },
  { id: "customer-id", label: "Customer ID", value: "cus_R8tW2kPq", copy: true },
  { id: "website", label: "Website", value: { kind: "link", text: "acmecorp.com", href: "https://acmecorp.com" } },
  { id: "vat", label: "VAT number", value: null, editable: true },
];
