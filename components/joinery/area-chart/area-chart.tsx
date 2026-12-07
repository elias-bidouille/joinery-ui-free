"use client";

import { SeriesChart, type SeriesChartProps } from "@/components/joinery/line-chart/line-chart";
import { areaChannelData, areaChannelSeries } from "./area-chart-data";

export type AreaChartProps = SeriesChartProps & {
  /** Layers sit on top of each other and add up to the total; the previous period is then the total, dashed. Default false. */
  stacked?: boolean;
};

/**
 * A series over time with a soft gradient fill, stacked or overlapping, compared with the
 * previous period. Same engine, tooltip and legend as LineChart.
 */
export function AreaChart({ title = "Revenue by channel", period = "Last 7 days", data = areaChannelData, series = areaChannelSeries, stacked = false, ...props }: AreaChartProps) {
  return <SeriesChart kind="area" slot="area-chart" stacked={stacked} title={title} period={period} data={data} series={series} {...props} />;
}

export type { ChartColor, ChartDatum, ChartSeries } from "@/components/joinery/chart-tooltip/chart-tooltip";
