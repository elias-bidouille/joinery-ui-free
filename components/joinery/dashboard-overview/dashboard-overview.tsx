"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import { ChartLine, Sparkle } from "lucide-react";
import { cn } from "@/lib/utils";
import { AgentFace, AppShell, defaultAppShellSidebar, type AppShellProps } from "@/components/joinery/app-shell/app-shell";
import { ShellPage } from "@/components/joinery/app-shell/members-page";
import { Avatar } from "@/components/joinery/avatar/avatar";
import { Badge } from "@/components/joinery/badge/badge";
import { Button } from "@/components/joinery/button/button";
import { CompactBreakdown } from "@/components/joinery/compact-breakdown/compact-breakdown";
import { DateRangePicker, type DateRangeValue } from "@/components/joinery/date-range-picker/date-range-picker";
import { EmptyState } from "@/components/joinery/empty-state/empty-state";
import { KpiChart } from "@/components/joinery/kpi-chart/kpi-chart";
import { SetupGuide } from "@/components/joinery/setup-guide/setup-guide";
import { Skeleton } from "@/components/joinery/skeleton/skeleton";
import { UsageMeter } from "@/components/joinery/usage-meter/usage-meter";
import {
  defaultDashboardEmptyData,
  defaultDashboardOverviewData,
  type DashboardActivity,
  type DashboardAgentTemplate,
  type DashboardEmptyData,
  type DashboardKpi,
  type DashboardOverviewData,
} from "./dashboard-overview-data";

export * from "./dashboard-overview-data";

const focusRing = "outline-none focus-visible:ring-2 focus-visible:ring-focus";

/** Direct children arrive one after the other (40 ms apart, capped at 8). */
const staggerChildren =
  "*:animate-in *:fade-in-0 *:slide-in-from-bottom-1 *:duration-300 *:fill-mode-backwards motion-reduce:*:animate-none " +
  "[&>*:nth-child(2)]:[animation-delay:40ms] [&>*:nth-child(3)]:[animation-delay:80ms] [&>*:nth-child(4)]:[animation-delay:120ms] " +
  "[&>*:nth-child(5)]:[animation-delay:160ms] [&>*:nth-child(6)]:[animation-delay:200ms] [&>*:nth-child(7)]:[animation-delay:240ms] " +
  "[&>*:nth-child(n+8)]:[animation-delay:280ms]";

/** Counts the first number of a value ("$12,480", "64 of 80", "98.2%") up on mount, and from the old to the new number on change. */
function CountUp({ value, duration = 800 }: { value: string; duration?: number }) {
  const match = /\d[\d,]*(\.\d+)?/.exec(value);
  const target = match ? Number(match[0].replace(/,/g, "")) : 0;
  const [shown, setShown] = useState(match ? 0 : target);
  const last = useRef(shown);
  useEffect(() => {
    let raf = 0;
    const from = last.current;
    if (from === target || window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      last.current = target;
      raf = requestAnimationFrame(() => setShown(target));
      return () => cancelAnimationFrame(raf);
    }
    const start = performance.now();
    const tick = (now: number) => {
      const t = Math.min((now - start) / duration, 1);
      const v = t >= 1 ? target : from + (target - from) * (1 - Math.pow(1 - t, 3));
      last.current = v;
      setShown(v);
      if (t < 1) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [target, duration]);
  if (!match || shown === target) return <>{value}</>;
  const decimals = match[1] ? match[1].length - 1 : 0;
  const text = match[0].includes(",")
    ? shown.toLocaleString("en-US", { minimumFractionDigits: decimals, maximumFractionDigits: decimals })
    : shown.toFixed(decimals);
  return (
    <>
      <span aria-hidden>{value.slice(0, match.index) + text + value.slice(match.index + match[0].length)}</span>
      <span className="sr-only">{value}</span>
    </>
  );
}

/* ------------------------------------------------------------------------------------------------
 * Parts
 * ----------------------------------------------------------------------------------------------*/

/** A tray with a head row, a white card and an optional foot row. */
function Panel({ title, aside, footer, children, className, cardClassName }: { title: ReactNode; aside?: ReactNode; footer?: ReactNode; children: ReactNode; className?: string; cardClassName?: string }) {
  return (
    <section className={cn("flex flex-col rounded-xl bg-tray p-1", className)}>
      <div className="flex h-9 shrink-0 items-center gap-2 pt-[5px] pr-1 pb-[7px] pl-3">
        <h3 className="min-w-0 flex-1 truncate text-body font-medium text-ink">{title}</h3>
        {aside}
      </div>
      <div className={cn("flex min-h-0 flex-1 flex-col overflow-hidden rounded-lg bg-surface shadow-card", cardClassName)}>{children}</div>
      {footer && <div className="flex h-[30px] shrink-0 items-center gap-1 pt-2 pr-3 pb-1.5 pl-3 text-small text-muted-foreground">{footer}</div>}
    </section>
  );
}

/** One KPI: label, value, a pill and a caption. */
export function DashboardKpiCard({ kpi, loading }: { kpi: DashboardKpi; loading?: boolean }) {
  if (loading) {
    return (
      <div aria-hidden className="flex min-w-0 flex-1 flex-col gap-1.5 rounded-lg bg-surface px-3.5 pt-3 pb-3.5 shadow-card">
        <div className="flex h-4 items-center">
          <Skeleton className="w-16" />
        </div>
        <div className="flex h-[30px] items-center">
          <Skeleton className="h-5 w-24" />
        </div>
        <div className="flex h-5 items-center">
          <Skeleton className="w-32" />
        </div>
      </div>
    );
  }
  return (
    <div className="flex min-w-0 flex-1 flex-col gap-1.5 rounded-lg bg-surface px-3.5 pt-3 pb-3.5 shadow-card">
      <p className="truncate text-small font-medium text-muted-foreground">{kpi.label}</p>
      <p className="text-heading text-ink tabular-nums">
        <CountUp value={kpi.value} />
      </p>
      <div className="flex min-w-0 items-center gap-1.5">
        {kpi.change && <Badge tone={kpi.changeTone ?? (kpi.change.startsWith("-") ? "danger" : "success")}>{kpi.change}</Badge>}
        <span className="truncate text-small text-muted-foreground">{kpi.caption}</span>
      </div>
    </div>
  );
}

function KpiRow({ kpis, loading }: { kpis: DashboardKpi[]; loading?: boolean }) {
  return (
    <div className={cn("flex shrink-0 gap-1 rounded-xl bg-tray p-1", staggerChildren)} aria-busy={loading || undefined}>
      {kpis.map((k) => (
        <DashboardKpiCard key={k.id} kpi={k} loading={loading} />
      ))}
    </div>
  );
}

/** One line of the activity card. */
export function DashboardActivityRow({ item, loading }: { item?: DashboardActivity; loading?: boolean }) {
  return (
    <li className="flex min-h-[51px] flex-1 items-center gap-2.5 border-b border-border px-3 last:border-0">
      {loading || !item ? (
        <>
          <Skeleton shape="circle" className="size-6" />
          <Skeleton className="w-56" />
          <Skeleton className="ml-auto w-12" />
        </>
      ) : (
        <>
          <Avatar name={item.name} src={item.avatarSrc} size="md" />
          <p className="min-w-0 flex-1 truncate text-body">
            <span className="font-medium text-ink">{item.name}</span> <span className="text-muted-foreground">{item.action}</span>
          </p>
          <span className="shrink-0 text-small text-placeholder">{item.time}</span>
        </>
      )}
    </li>
  );
}

function ActivityPanel({ data, loading, onViewAll, className }: { data: DashboardOverviewData["activity"]; loading?: boolean; onViewAll?: () => void; className?: string }) {
  return (
    <Panel
      title={data.title}
      className={className}
      aside={
        <Button variant="ghost" size="sm" className="text-muted-foreground" onClick={onViewAll}>
          {data.viewAllLabel}
        </Button>
      }
      footer={loading ? <Skeleton className="w-40" /> : data.footer}
    >
      <ul className={cn("flex flex-1 flex-col", staggerChildren)} aria-busy={loading || undefined}>
        {loading ? data.items.map((i) => <DashboardActivityRow key={i.id} loading />) : data.items.map((i) => <DashboardActivityRow key={i.id} item={i} />)}
      </ul>
    </Panel>
  );
}

/** Skeleton of a chart card while numbers load: same tray, head and height. */
function ChartSkeleton({ title, aside, height }: { title: string; aside?: string; height: number }) {
  return (
    <Panel title={title} aside={aside && <span className="pr-1.5 text-small text-muted-foreground">{aside}</span>} cardClassName="gap-5 px-4 pt-4 pb-3.5">
      <div aria-hidden className="flex flex-col gap-5" style={{ height }}>
        <Skeleton className="h-6 w-32" />
        <Skeleton shape="block" className="flex-1" />
        <div className="flex justify-between">
          <Skeleton className="w-12" />
          <Skeleton className="w-12" />
          <Skeleton className="w-12" />
        </div>
      </div>
    </Panel>
  );
}

/* ------------------------------------------------------------------------------------------------
 * DashboardOverview: the Home page with numbers
 * ----------------------------------------------------------------------------------------------*/

export type DashboardOverviewProps = {
  data?: DashboardOverviewData;
  /** Skeletons in place of the numbers, same layout */
  loading?: boolean;
  onRangeChange?: (value: DateRangeValue) => void;
  onExport?: () => void;
  onViewActivity?: () => void;
  onManagePlan?: () => void;
};

/** Greeting, date range and export, four KPIs, revenue chart, first orders by channel, credits and recent activity. */
export function DashboardOverview({ data = defaultDashboardOverviewData, loading, onRangeChange, onExport, onViewActivity, onManagePlan }: DashboardOverviewProps) {
  return (
    <div className={cn("flex flex-col gap-4", staggerChildren)}>
      <header className="flex items-start gap-2 pb-2">
        <div className="flex min-w-0 flex-1 flex-col gap-0.5">
          <h1 className="text-heading text-ink">{data.greeting}</h1>
          <p className="text-body text-muted-foreground">{data.description}</p>
        </div>
        <DateRangePicker defaultValue={{ range: data.range, compare: "previous-period" }} today={data.today} onValueChange={onRangeChange} />
        <Button size="lg" onClick={onExport}>
          {data.exportLabel}
        </Button>
      </header>

      <KpiRow kpis={data.kpis} loading={loading} />

      <div className="grid grid-cols-2 gap-4">
        <div className="flex min-w-0 flex-col gap-4">
          {loading ? (
            <ChartSkeleton title={data.revenue.title} aside={data.revenue.period} height={194} />
          ) : (
            <KpiChart
              className="max-w-none"
              title={data.revenue.title}
              period={data.revenue.period}
              value={data.revenue.value}
              change={data.revenue.change}
              labels={data.revenue.labels}
              series={data.revenue.series}
            />
          )}
          {loading ? (
            <ChartSkeleton title={data.usage.title} aside={data.usage.subtitle} height={330} />
          ) : (
            <UsageMeter className="max-w-none" title={data.usage.title} subtitle={data.usage.subtitle} limit={data.usage.limit} periods={data.usage.periods} onAction={onManagePlan} />
          )}
        </div>
        <div className="flex min-w-0 flex-col gap-4">
          {loading ? (
            <ChartSkeleton title={data.channels.title} height={194} />
          ) : (
            <CompactBreakdown className="max-w-none" title={data.channels.title} caption={data.channels.caption} ranges={data.channels.ranges} />
          )}
          <ActivityPanel data={data.activity} loading={loading} onViewAll={onViewActivity} className="flex-1" />
        </div>
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------------------------------------
 * DashboardEmpty: the same page on day one
 * ----------------------------------------------------------------------------------------------*/

function TemplateRow({ item, onPick }: { item: DashboardAgentTemplate; onPick?: (item: DashboardAgentTemplate) => void }) {
  return (
    <li>
      <button type="button" onClick={() => onPick?.(item)} className={cn(
          "flex w-full items-center gap-2.5 rounded-md px-3 py-2 text-left transition-[background-color,scale] duration-150 hover:bg-subtle active:scale-[0.99] motion-reduce:transition-none",
          focusRing,
        )}>
        <AgentFace agent={item.agent} />
        <span className="flex min-w-0 flex-1 flex-col">
          <span className="truncate text-body font-medium text-ink">{item.name}</span>
          <span className="truncate text-small text-muted-foreground">{item.description}</span>
        </span>
      </button>
    </li>
  );
}

export type DashboardEmptyProps = {
  data?: DashboardEmptyData;
  onInvite?: () => void;
  onConnectStripe?: () => void;
  onPickTemplate?: (item: DashboardAgentTemplate) => void;
  onBrowseTemplates?: () => void;
  onViewActivity?: () => void;
};

/** A new workspace: zero KPIs with what fills them, Connect Stripe, suggested agents, the setup guide and the first events. */
export function DashboardEmpty({ data = defaultDashboardEmptyData, onInvite, onConnectStripe, onPickTemplate, onBrowseTemplates, onViewActivity }: DashboardEmptyProps) {
  const [showSetup, setShowSetup] = useState(true);
  return (
    <div className={cn("flex min-h-full flex-col gap-4", staggerChildren)}>
      <header className="flex items-start gap-2 pb-2">
        <div className="flex min-w-0 flex-1 flex-col gap-0.5">
          <h1 className="text-heading text-ink">{data.greeting}</h1>
          <p className="text-body text-muted-foreground">{data.description}</p>
        </div>
        <Button size="lg" onClick={onInvite}>
          {data.inviteLabel}
        </Button>
      </header>

      <KpiRow kpis={data.kpis} />

      <div className="flex flex-1 gap-4">
        <div className="flex min-w-0 flex-1 flex-col gap-4">
          <Panel
            title={data.revenue.title}
            className="flex-1"
            aside={<span className="pr-1.5 text-small text-muted-foreground">{data.revenue.period}</span>}
            footer={data.revenue.footer}
            cardClassName="items-center justify-center"
          >
            <EmptyState
              framed={false}
              className="max-w-[480px]"
              icon={<ChartLine />}
              title={data.revenue.emptyTitle}
              description={data.revenue.emptyDescription}
              action={
                <Button variant="primary" size="sm" onClick={onConnectStripe}>
                  {data.revenue.actionLabel}
                </Button>
              }
            />
          </Panel>

          <section className="flex flex-col rounded-xl bg-tray p-1">
            <div className="flex h-10 items-center gap-2 px-3">
              <Sparkle aria-hidden className="size-3.5 shrink-0 text-muted-foreground" />
              <h3 className="flex-1 text-body font-medium text-ink">{data.agents.title}</h3>
              <button type="button" onClick={onBrowseTemplates} className={cn("rounded-sm text-small text-muted-foreground transition-colors hover:text-ink", focusRing)}>
                {data.agents.actionLabel}
              </button>
            </div>
            <ul className={cn("flex flex-col gap-0.5 rounded-lg bg-surface p-1 shadow-card", staggerChildren)}>
              {data.agents.items.map((item) => (
                <TemplateRow key={item.id} item={item} onPick={onPickTemplate} />
              ))}
            </ul>
            <p className="pt-2 pr-2 pb-1 pl-3 text-small text-muted-foreground">{data.agents.footer}</p>
          </section>
        </div>

        <div className="flex w-[360px] shrink-0 flex-col gap-4">
          {showSetup && <SetupGuide className="max-w-none" groups={data.setup} onClose={() => setShowSetup(false)} />}
          <ActivityPanel data={data.activity} onViewAll={onViewActivity} className="flex-1" />
        </div>
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------------------------------------
 * DashboardOverviewBlock
 * ----------------------------------------------------------------------------------------------*/

export type DashboardOverviewBlockState = "default" | "loading" | "empty";

export type DashboardOverviewBlockProps = {
  /** The Figma variant: numbers, skeletons while they load, or a new workspace on day one */
  state?: DashboardOverviewBlockState;
  data?: DashboardOverviewData;
  emptyData?: DashboardEmptyData;
  onExport?: () => void;
  onInvite?: () => void;
  onConnectStripe?: () => void;
  /** Props passed to the AppShell (sidebar data, hotkeys...) */
  shell?: Partial<AppShellProps>;
};

/** The Dashboard overview block: AppShell with Home active around the overview. */
export function DashboardOverviewBlock({ state = "default", data, emptyData = defaultDashboardEmptyData, onExport, onInvite, onConnectStripe, shell }: DashboardOverviewBlockProps) {
  const empty = state === "empty";
  const sidebar = empty
    ? {
        workspace: { ...defaultAppShellSidebar.workspaces[1], plan: emptyData.workspace.plan, name: emptyData.workspace.name },
        nav: defaultAppShellSidebar.nav.map((i) => ({ ...i, count: undefined })),
        agents: [],
        credits: { label: "Credits", used: emptyData.credits.used, total: emptyData.credits.total, note: emptyData.credits.note, actionLabel: "Upgrade plan" },
      }
    : undefined;
  return (
    <AppShell active="home" sidebar={sidebar} runs={empty ? null : undefined} {...shell}>
      {(active) =>
        active === "home" ? (
          empty ? (
            <DashboardEmpty data={emptyData} onInvite={onInvite} onConnectStripe={onConnectStripe} />
          ) : (
            <DashboardOverview data={data} loading={state === "loading"} onExport={onExport} />
          )
        ) : (
          <ShellPage id={active} />
        )
      }
    </AppShell>
  );
}
