import type { ChartDatum, ChartSeries } from "@/components/joinery/chart-tooltip/chart-tooltip";

// Northwind, last 7 days (Nov 7 to Nov 13), the same story as the dashboard overview.

export const areaChannelSeries: ChartSeries[] = [
  { key: "organic", name: "Organic", color: "blue" },
  { key: "paid", name: "Paid ads", color: "pink" },
  { key: "referral", name: "Referral", color: "purple" },
  { key: "email", name: "Email", color: "teal" },
];

const days = ["Nov 7", "Nov 8", "Nov 9", "Nov 10", "Nov 11", "Nov 12", "Nov 13"];
const previousDays = ["Oct 31", "Nov 1", "Nov 2", "Nov 3", "Nov 4", "Nov 5", "Nov 6"];

const channels: Record<string, number[]> = {
  organic: [4300, 4800, 3900, 4700, 5500, 5200, 6000],
  paid: [3600, 3300, 4400, 4900, 4000, 4500, 4200],
  referral: [1700, 2200, 1900, 1350, 2300, 2100, 2600],
  email: [1050, 950, 1600, 2000, 1500, 1150, 1350],
};

const previousChannels: Record<string, number[]> = {
  organic: [4100, 4300, 3800, 4200, 4700, 4600, 5000],
  paid: [3500, 3400, 3600, 4100, 3800, 4000, 3900],
  referral: [1500, 1800, 1600, 1500, 1900, 1800, 2100],
  email: [1100, 1000, 1300, 1600, 1200, 1100, 1150],
};

/** Revenue per day and channel, with the same weekday of the previous 7 days */
export const areaChannelData: ChartDatum[] = days.map((label, i) => ({
  label,
  values: Object.fromEntries(Object.entries(channels).map(([k, v]) => [k, v[i]])),
  previous: Object.fromEntries(Object.entries(previousChannels).map(([k, v]) => [k, v[i]])),
  previousLabel: previousDays[i],
}));

export const checkoutSeries: ChartSeries[] = [{ key: "checkouts", name: "Checkouts", color: "blue" }];

const checkouts = [412, 436, 398, 452, 470, 461, 488];
const previousCheckouts = [380, 402, 371, 420, 433, 428, 447];

/** Checkouts started per day */
export const checkoutData: ChartDatum[] = days.map((label, i) => ({
  label,
  values: { checkouts: checkouts[i] },
  previous: { checkouts: previousCheckouts[i] },
  previousLabel: previousDays[i],
}));
