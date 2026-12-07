import type { ChartDatum, ChartSeries } from "@/components/joinery/chart-tooltip/chart-tooltip";

// Northwind, last 7 days (Nov 7 to Nov 13), the same story as the dashboard overview:
// $92.4k of revenue against $84.4k the 7 days before (+$7.9k).

export const revenueSeries: ChartSeries[] = [{ key: "revenue", name: "Revenue", color: "blue" }];

const days = ["Nov 7", "Nov 8", "Nov 9", "Nov 10", "Nov 11", "Nov 12", "Nov 13"];
const previousDays = ["Oct 31", "Nov 1", "Nov 2", "Nov 3", "Nov 4", "Nov 5", "Nov 6"];
const revenue = [11050, 12000, 12350, 13600, 14100, 14150, 15100];
const previousRevenue = [10900, 11600, 11200, 12300, 12500, 12800, 13100];

/** Revenue per day, with the same weekday of the previous 7 days */
export const revenueData: ChartDatum[] = days.map((label, i) => ({
  label,
  values: { revenue: revenue[i] },
  previous: { revenue: previousRevenue[i] },
  previousLabel: previousDays[i],
}));

export const channelSeries: ChartSeries[] = [
  { key: "organic", name: "Organic", color: "blue" },
  { key: "paid", name: "Paid ads", color: "pink" },
  { key: "referral", name: "Referral", color: "purple" },
  { key: "email", name: "Email", color: "teal" },
];

const channels: Record<string, number[]> = {
  organic: [4300, 4800, 3900, 4700, 5500, 5200, 6000],
  paid: [3600, 3300, 4400, 4900, 4000, 4500, 4200],
  referral: [1700, 2200, 1900, 1350, 2300, 2100, 2600],
  email: [1050, 950, 1600, 2000, 1500, 1150, 1350],
};

/** Revenue per day and channel */
export const channelData: ChartDatum[] = days.map((label, i) => ({
  label,
  values: Object.fromEntries(Object.entries(channels).map(([k, v]) => [k, v[i]])),
}));
