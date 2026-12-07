import type { BadgeTone } from "@/components/joinery/badge/badge";
import type { ChartColor } from "@/components/joinery/chart-tooltip/chart-tooltip";

// Northwind, last 7 days (Nov 7 to Nov 13), the same story as the dashboard overview.

export type SparkTile = {
  id: string;
  label: string;
  value: string;
  change: string;
  changeTone: BadgeTone;
  caption: string;
  color: ChartColor;
  variant: "line" | "bar";
  data: number[];
};

export const sparkTiles: SparkTile[] = [
  { id: "revenue", label: "Revenue", value: "$94.5k", change: "+9.1%", changeTone: "success", caption: "vs previous 7 days", color: "blue", variant: "line", data: [11050, 12000, 12350, 13600, 14100, 14150, 15100] },
  { id: "orders", label: "Orders", value: "1,284", change: "-2.1%", changeTone: "danger", caption: "vs previous 7 days", color: "purple", variant: "bar", data: [160, 174, 150, 192, 207, 189, 212] },
];

export type SparkRow = { channel: string; revenue: string; data: number[]; color: ChartColor };

/** Revenue per channel and its last 7 days */
export const sparkRows: SparkRow[] = [
  { channel: "Organic", revenue: "$34.4k", color: "blue", data: [4300, 4800, 3900, 4700, 5500, 5200, 6000] },
  { channel: "Paid ads", revenue: "$28.9k", color: "pink", data: [3600, 3300, 4400, 4900, 4000, 4500, 4200] },
  { channel: "Referral", revenue: "$14.2k", color: "purple", data: [1700, 2200, 1900, 1350, 2300, 2100, 2600] },
  { channel: "Email", revenue: "$9.6k", color: "teal", data: [1050, 950, 1600, 2000, 1500, 1150, 1350] },
];
