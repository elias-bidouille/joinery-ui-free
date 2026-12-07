import type { ChartDatum, ChartSeries } from "@/components/joinery/chart-tooltip/chart-tooltip";

// Northwind, last 7 days (Nov 7 to Nov 13), the same story as the dashboard overview:
// 1,284 orders, 508 from new customers and 776 from returning ones.

const days = ["Nov 7", "Nov 8", "Nov 9", "Nov 10", "Nov 11", "Nov 12", "Nov 13"];

export const orderSeries: ChartSeries[] = [
  { key: "returning", name: "Returning", color: "blue" },
  { key: "new", name: "New customers", color: "purple" },
];

const returning = [98, 104, 92, 118, 126, 112, 126];
const newCustomers = [62, 70, 58, 74, 81, 77, 86];

/** Orders per day, from new and returning customers */
export const orderData: ChartDatum[] = days.map((label, i) => ({ label, values: { returning: returning[i], new: newCustomers[i] } }));

export const checkoutSeries: ChartSeries[] = [
  { key: "started", name: "Checkouts started", color: "neutral" },
  { key: "completed", name: "Orders", color: "blue" },
];

const started = [412, 436, 398, 452, 470, 461, 488];

/** Checkouts started and completed (orders) per day */
export const checkoutData: ChartDatum[] = days.map((label, i) => ({ label, values: { started: started[i], completed: returning[i] + newCustomers[i] } }));

export const channelRevenueSeries: ChartSeries[] = [{ key: "revenue", name: "First orders", color: "blue" }];

/** Revenue from first orders per channel, last 7 days */
export const channelRevenueData: ChartDatum[] = [
  { label: "Direct", values: { revenue: 4820 }, previous: { revenue: 4310 } },
  { label: "Organic search", values: { revenue: 3910 }, previous: { revenue: 3620 } },
  { label: "Referrals", values: { revenue: 2240 }, previous: { revenue: 1980 } },
  { label: "Social", values: { revenue: 1680 }, previous: { revenue: 1750 } },
  { label: "Email", values: { revenue: 940 }, previous: { revenue: 430 } },
];

/** Orders per channel, from new and returning customers */
export const channelOrderData: ChartDatum[] = [
  { label: "Direct", values: { returning: 302, new: 154 } },
  { label: "Organic search", values: { returning: 214, new: 168 } },
  { label: "Referrals", values: { returning: 96, new: 88 } },
  { label: "Social", values: { returning: 71, new: 63 } },
  { label: "Email", values: { returning: 93, new: 35 } },
];
