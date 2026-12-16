"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import { Bell, Check, ChevronRight, Headset, PartyPopper, Plug, Shield, Sparkle, Users } from "lucide-react";
import { motion } from "motion/react";
import { cn } from "@/lib/utils";
import { AgentFace, AppShell, defaultAppShellSidebar, type AppShellProps } from "@/components/joinery/app-shell/app-shell";
import { ShellPage } from "@/components/joinery/app-shell/members-page";
import { DashboardKpiCard, defaultDashboardOverviewData } from "@/components/joinery/dashboard-overview/dashboard-overview";
import { Avatar } from "@/components/joinery/avatar/avatar";
import { Button } from "@/components/joinery/button/button";
import { DateRangePicker } from "@/components/joinery/date-range-picker/date-range-picker";
import { Dropzone } from "@/components/joinery/dropzone/dropzone";
import { KpiChart } from "@/components/joinery/kpi-chart/kpi-chart";
import { SetupGuide, type SetupGroup } from "@/components/joinery/setup-guide/setup-guide";
import { Switch } from "@/components/joinery/switch/switch";
import {
  almostDoneChecklistData,
  defaultAfterSetup,
  defaultCollapsedHome,
  defaultOnboardingChecklistData,
  defaultReadyData,
  type ChecklistAgentTemplate,
  type ChecklistLink,
  type ChecklistStep,
  type OnboardingChecklistData,
} from "./onboarding-checklist-data";
import { AppLogoMark, appLogoName } from "@/components/joinery/app-logo/app-logo";

export * from "./onboarding-checklist-data";

const focusRing = "outline-none focus-visible:ring-2 focus-visible:ring-focus";
const EASE = "ease-[cubic-bezier(0.22,1,0.36,1)]";

/** Direct children arrive one after the other (40 ms apart, capped at 8). */
const staggerChildren =
  "*:animate-in *:fade-in-0 *:slide-in-from-bottom-1 *:duration-300 *:fill-mode-backwards motion-reduce:*:animate-none " +
  "[&>*:nth-child(2)]:[animation-delay:40ms] [&>*:nth-child(3)]:[animation-delay:80ms] [&>*:nth-child(4)]:[animation-delay:120ms] " +
  "[&>*:nth-child(5)]:[animation-delay:160ms] [&>*:nth-child(6)]:[animation-delay:200ms] [&>*:nth-child(7)]:[animation-delay:240ms] " +
  "[&>*:nth-child(n+8)]:[animation-delay:280ms]";

/** False on the first paint, true right after: lets bars fill from 0 on mount. */
function useMounted() {
  const [mounted, setMounted] = useState(false);
  useEffect(() => {
    const id = requestAnimationFrame(() => setMounted(true));
    return () => cancelAnimationFrame(id);
  }, []);
  return mounted;
}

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

/** Grey tray with a head row, a white card and an optional foot row */
function RailCard({ icon, title, aside, footer, children }: { icon?: ReactNode; title: string; aside?: ReactNode; footer?: ReactNode; children: ReactNode }) {
  return (
    <section className="flex flex-col rounded-xl bg-tray p-1">
      <div className="flex h-10 items-center gap-2 px-3">
        {icon && <span className="flex text-muted-foreground [&_svg]:size-3.5">{icon}</span>}
        <h3 className="min-w-0 flex-1 truncate text-body font-medium text-ink">{title}</h3>
        {aside && <span className="shrink-0 text-small text-muted-foreground">{aside}</span>}
      </div>
      <div className={cn("flex flex-col gap-0.5 rounded-lg bg-surface p-1 shadow-card", staggerChildren)}>{children}</div>
      {footer && <div className="flex min-h-9 items-center gap-2 pt-2 pr-2 pb-1 pl-3 text-small text-muted-foreground">{footer}</div>}
    </section>
  );
}

function KeyValue({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex h-9 items-center gap-2 px-3">
      <span className="flex-1 text-body text-muted-foreground">{label}</span>
      <span className="text-body font-medium text-ink tabular-nums">{value}</span>
    </div>
  );
}

/** A small tray with an icon tile, two lines and a trailing control */
function NoteCard({ icon, title, description, children }: { icon: ReactNode; title: string; description: string; children: ReactNode }) {
  return (
    <div className="flex items-center gap-3 rounded-xl bg-tray p-3">
      <span aria-hidden className="grid size-8 shrink-0 place-items-center rounded-md bg-surface text-muted-foreground shadow-card [&_svg]:size-4">
        {icon}
      </span>
      <div className="flex min-w-0 flex-1 flex-col">
        <p className="truncate text-body font-medium text-ink">{title}</p>
        <p className="truncate text-small text-muted-foreground">{description}</p>
      </div>
      {children}
    </div>
  );
}

/* Confetti: fixed pieces (no Math.random, same on server and client). Angle from straight up, distance, spin, size, token. */
const PIECES = [
  [-66, 50, 220, "w-1.5 h-1", "bg-success"], [-50, 68, -180, "w-1 h-1.5", "bg-chart-1"], [-36, 44, 260, "w-1.5 h-1", "bg-chart-3"],
  [-22, 76, -240, "w-1 h-2", "bg-chart-4"], [-10, 56, 200, "w-1.5 h-1", "bg-success"], [0, 84, -300, "w-1 h-1.5", "bg-chart-5"],
  [10, 62, 240, "w-1.5 h-1", "bg-chart-1"], [22, 80, -200, "w-1 h-2", "bg-chart-3"], [36, 48, 280, "w-1.5 h-1", "bg-chart-4"],
  [50, 72, -260, "w-1 h-1.5", "bg-success"], [66, 52, 180, "w-1.5 h-1", "bg-chart-5"], [-74, 34, 300, "w-1 h-1", "bg-chart-1"], [74, 36, -280, "w-1 h-1", "bg-chart-4"],
] as const;

/** A short confetti fan (about 750 ms) for the last step done. Only mounted when motion is allowed. */
function ConfettiBurst({ className }: { className?: string }) {
  return (
    <span aria-hidden className={cn("pointer-events-none absolute z-10", className)}>
      {PIECES.map(([angle, dist, spin, size, colour], i) => {
        const r = (angle * Math.PI) / 180;
        const dx = Math.sin(r) * dist;
        const dy = -Math.cos(r) * dist;
        return (
          <motion.span
            key={i}
            initial={{ x: 0, y: 0, opacity: 1, rotate: 0, scale: 0.4 }}
            animate={{ x: [0, dx, dx * 1.08], y: [0, dy, dy + 18], opacity: [1, 1, 0], rotate: spin, scale: [0.4, 1, 0.9] }}
            transition={{ duration: 0.74, times: [0, 0.45, 1], ease: ["easeOut", "easeIn"], delay: (i % 4) * 0.015 }}
            className={cn("absolute -translate-1/2 rounded-[1px]", size, colour)}
          />
        );
      })}
    </span>
  );
}

/** Done, current or to do. Turning done, the mark pops on a spring. */
function StepMark({ state }: { state: "done" | "current" | "todo" }) {
  return (
    <motion.span
      aria-hidden
      initial={false}
      animate={{ scale: state === "done" ? [1, 1.25, 1] : 1 }}
      transition={{ duration: 0.36, times: [0, 0.4, 1], ease: [0.22, 1, 0.36, 1] }}
      className={cn(
        "grid size-4 shrink-0 place-items-center rounded-full transition-colors duration-200",
        state === "done" ? "bg-info text-on-primary" : state === "current" ? "border-[1.5px] border-ink" : "border-[1.5px] border-border-strong",
      )}
    >
      {state === "done" && <Check strokeWidth={3} className="size-2.5 animate-in zoom-in-50 duration-200 motion-reduce:animate-none" />}
    </motion.span>
  );
}

/** A suggested agent in the rail */
export function AgentTemplateRow({ item, onPick }: { item: ChecklistAgentTemplate; onPick?: (item: ChecklistAgentTemplate) => void }) {
  return (
    <button
      type="button"
      onClick={() => onPick?.(item)}
      className={cn(
        "flex w-full items-center gap-2.5 rounded-md px-3 py-2 text-left transition-[background-color,scale] duration-150 hover:bg-subtle active:scale-[0.99] motion-reduce:transition-none",
        focusRing,
      )}
    >
      <AgentFace agent={item.agent} />
      <span className="flex min-w-0 flex-1 flex-col">
        <span className="truncate text-body font-medium text-ink">{item.name}</span>
        <span className="truncate text-small text-muted-foreground">{item.reason}</span>
      </span>
    </button>
  );
}

/** A template card in the open agent step */
export function AgentTemplateCard({ item, onUse }: { item: ChecklistAgentTemplate; onUse?: (item: ChecklistAgentTemplate) => void }) {
  return (
    <div
      className={cn(
        "flex min-w-0 flex-1 flex-col gap-2.5 rounded-lg bg-surface p-3 shadow-card transition-[translate,box-shadow] duration-200 hover:-translate-y-px hover:shadow-popover motion-reduce:transition-none",
        EASE,
      )}
    >
      <div className="flex items-center gap-2">
        <AgentFace agent={item.agent} />
        <span className="ml-auto text-small text-muted-foreground">Template</span>
      </div>
      <div className="flex flex-1 flex-col gap-0.5">
        <p className="text-body font-medium text-ink">{item.name}</p>
        <p className="line-clamp-2 text-small text-muted-foreground">{item.description}</p>
      </div>
      <div className="flex items-center gap-2">
        <span className="flex-1 truncate text-small text-muted-foreground">{item.uses}</span>
        <Button size="sm" onClick={() => onUse?.(item)}>
          Use
        </Button>
      </div>
    </div>
  );
}

const linkIcons = { plug: <Plug />, users: <Users />, bell: <Bell />, shield: <Shield /> } satisfies Record<ChecklistLink["icon"], ReactNode>;

/* ------------------------------------------------------------------------------------------------
 * The checklist card
 * ----------------------------------------------------------------------------------------------*/

export type OnboardingChecklistProps = {
  data?: OnboardingChecklistData;
  /** Open step on mount. Defaults to the first step to do. */
  defaultOpen?: string;
  onStepAction?: (step: ChecklistStep) => void;
  onUseTemplate?: (item: ChecklistAgentTemplate) => void;
  onSkip?: () => void;
  /** Called when the steps change (a step was completed here) */
  onStepsChange?: (steps: ChecklistStep[]) => void;
};

/** Six steps with progress, the current one open with what it needs (a CSV import, agent templates). */
export function OnboardingChecklist({ data = defaultOnboardingChecklistData, defaultOpen, onStepAction, onUseTemplate, onSkip, onStepsChange }: OnboardingChecklistProps) {
  const [steps, setSteps] = useState(data.steps);
  const firstTodo = steps.find((s) => !s.done)?.id;
  const [open, setOpen] = useState<string | undefined>(defaultOpen ?? firstTodo);
  const done = steps.filter((s) => s.done).length;
  const pct = Math.round((done / Math.max(steps.length, 1)) * 100);
  const shown = useMounted();
  const allDone = done === steps.length && steps.length > 0;
  // The last step done here: the bar turns green and a short burst leaves it (skipped with reduced motion)
  const [burst, setBurst] = useState(0);

  const complete = (id: string) => {
    const next = steps.map((s) => (s.id === id ? { ...s, done: true, description: s.doneDescription ?? s.description, meta: "Just now" } : s));
    setSteps(next);
    if (next.every((s) => s.done) && !window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      setBurst((b) => b + 1);
      setTimeout(() => setBurst(0), 900);
    }
    onStepsChange?.(next);
    setOpen(next.find((s) => !s.done)?.id);
  };

  const detail = (step: ChecklistStep) => {
    if (step.detail === "import") {
      return (
        <>
          <Dropzone defaultFiles={[]} accept=".csv" hint={data.importDetail.hint} multiple={false} className="max-w-none" />
          <div className="flex items-center gap-2">
            <Button
              variant="primary"
              size="sm"
              onClick={() => {
                onStepAction?.(step);
                complete(step.id);
              }}
            >
              {data.importDetail.importLabel}
            </Button>
            <Button variant="ghost" size="sm" className="text-muted-foreground">
              {data.importDetail.templateLabel}
            </Button>
            <span className="ml-auto text-small text-muted-foreground">{data.importDetail.seats}</span>
          </div>
        </>
      );
    }
    if (step.detail === "templates") {
      return (
        <>
          <div className="flex gap-2">
            {data.agents.items.map((item) => (
              <AgentTemplateCard
                key={item.id}
                item={item}
                onUse={(t) => {
                  onUseTemplate?.(t);
                  complete(step.id);
                }}
              />
            ))}
          </div>
          <div className="flex items-center gap-2">
            <Button variant="ghost" size="sm" className="text-muted-foreground" onClick={() => onStepAction?.(step)}>
              {data.templatesDetail.scratchLabel}
            </Button>
            <span className="ml-auto flex items-center gap-1.5 text-small text-muted-foreground">
              <Sparkle aria-hidden className="size-3.5" />
              {data.templatesDetail.source}
            </span>
          </div>
        </>
      );
    }
    return null;
  };

  return (
    <section className="flex flex-col rounded-xl bg-tray p-1">
      <div className="flex h-10 items-center gap-2 px-3">
        <h2 className="text-body font-medium text-ink">{data.checklistTitle}</h2>
        <span className={cn("text-body tabular-nums transition-colors duration-300", allDone ? "text-success" : "text-muted-foreground")}>
          {allDone ? `All ${steps.length} done` : `${done} of ${steps.length} done`}
        </span>
        <span className="flex-1" />
        <div className="relative">
          <div role="progressbar" aria-label={data.checklistTitle} aria-valuemin={0} aria-valuemax={steps.length} aria-valuenow={done} className="h-1 w-40 overflow-hidden rounded-full bg-border">
            <div
              className={cn("h-full rounded-full transition-[width,background-color] duration-700 motion-reduce:transition-none", allDone ? "bg-success" : "bg-info", EASE)}
              style={{ width: shown ? `${pct}%` : 0 }}
            />
          </div>
          {burst > 0 && <ConfettiBurst key={burst} className="top-0 right-0" />}
        </div>
        <span className="w-8 text-right text-small text-muted-foreground tabular-nums">
          <CountUp value={`${pct}%`} />
        </span>
      </div>
      <ol className={cn("flex flex-col gap-0.5 rounded-lg bg-surface p-1 shadow-card", staggerChildren)}>
        {steps.map((step) => {
          const isOpen = !step.done && open === step.id;
          // Steps with a detail keep it mounted, so it can open and close with grid rows
          const body = step.done ? null : detail(step);
          return (
            <li key={step.id} className={cn("flex flex-col rounded-md transition-colors duration-200", isOpen && "bg-subtle")}>
              <div className="flex items-center gap-3 px-3 py-2">
                <StepMark state={step.done ? "done" : isOpen ? "current" : "todo"} />
                <button
                  type="button"
                  disabled={step.done}
                  aria-expanded={step.done ? undefined : isOpen}
                  onClick={() => setOpen(isOpen ? undefined : step.id)}
                  className={cn("flex min-w-0 flex-1 flex-col rounded-sm text-left disabled:cursor-default", focusRing)}
                >
                  <span className={cn("truncate text-body font-medium", step.done ? "text-muted-foreground" : "text-ink")}>{step.title}</span>
                  <span className="truncate text-small text-muted-foreground">{step.description}</span>
                </button>
                {step.done || isOpen
                  ? step.meta && <span className="shrink-0 text-small text-muted-foreground">{step.meta}</span>
                  : step.actionLabel && (
                      <Button
                        size="sm"
                        onClick={() => {
                          if (step.detail) setOpen(step.id);
                          else {
                            onStepAction?.(step);
                            complete(step.id);
                          }
                        }}
                      >
                        {step.actionLabel}
                      </Button>
                    )}
              </div>
              {body && (
                <div
                  inert={!isOpen}
                  className={cn(
                    "grid transition-[grid-template-rows,opacity] duration-300 motion-reduce:transition-none",
                    EASE,
                    isOpen ? "grid-rows-[1fr] opacity-100" : "grid-rows-[0fr] opacity-0",
                  )}
                >
                  <div className="min-h-0 overflow-hidden">
                    <div className="flex flex-col gap-3 pr-3 pb-3 pl-10">{body}</div>
                  </div>
                </div>
              )}
            </li>
          );
        })}
      </ol>
      <div className="flex h-9 items-center gap-2 pt-2 pr-2 pb-1 pl-3">
        <span className="flex-1 text-small text-muted-foreground">{data.footer}</span>
        <Button variant="ghost" size="sm" className="text-muted-foreground" onClick={onSkip}>
          {data.skipLabel}
        </Button>
      </div>
    </section>
  );
}

/* ------------------------------------------------------------------------------------------------
 * Pages: open checklist and folded Setup guide
 * ----------------------------------------------------------------------------------------------*/

export type OnboardingChecklistView = "in-progress" | "almost-done" | "collapsed";

export type OnboardingChecklistPageProps = {
  view?: OnboardingChecklistView;
  data?: OnboardingChecklistData;
  /** Hide checklist folds it into the Setup guide card; the guide's title opens it again */
  onHiddenChange?: (hidden: boolean) => void;
  onUseTemplate?: (item: ChecklistAgentTemplate) => void;
  onStepAction?: (step: ChecklistStep) => void;
};

/** Steps to Setup guide groups: one group per step group, in order. */
export function checklistToSetupGroups(steps: ChecklistStep[]): SetupGroup[] {
  const groups: SetupGroup[] = [];
  for (const s of steps) {
    let g = groups.find((x) => x.title === s.group);
    if (!g) groups.push((g = { id: s.group.toLowerCase().replace(/\W+/g, "-"), title: s.group, tasks: [] }));
    g.tasks.push({ id: s.id, label: s.title, done: s.done });
  }
  return groups;
}

function ChecklistRail({ data, almost }: { data: OnboardingChecklistData; almost: boolean }) {
  const [joinOpen, setJoinOpen] = useState(data.joinByDomain.enabled);
  const shown = useMounted();
  if (almost) {
    return (
      <>
        <RailCard
          icon={<PartyPopper />}
          title={defaultReadyData.title}
          aside={defaultReadyData.since}
          footer={
            <>
              <span className="flex-1">{defaultReadyData.footer}</span>
              <Button variant="ghost" size="sm" className="text-muted-foreground">
                {defaultReadyData.actionLabel}
              </Button>
            </>
          }
        >
          <div className="flex flex-col gap-0.5 px-3 pt-2.5 pb-1.5">
            <p className="text-body font-medium text-ink">{defaultReadyData.lead}</p>
            <p className="text-small text-muted-foreground">{defaultReadyData.detail}</p>
          </div>
          {defaultReadyData.rows.map((r) => (
            <KeyValue key={r.label} {...r} />
          ))}
        </RailCard>
        <RailCard title={defaultAfterSetup.title} aside={defaultAfterSetup.aside}>
          {defaultAfterSetup.items.map((item) => (
            <button
              key={item.id}
              type="button"
              className={cn(
                "group flex w-full items-center gap-2.5 rounded-md px-3 py-2 text-left transition-[background-color,scale] duration-150 hover:bg-subtle active:scale-[0.99] motion-reduce:transition-none",
                focusRing,
              )}
            >
              <span aria-hidden className="flex text-muted-foreground [&_svg]:size-4">
                {item.app && appLogoName(item.app) ? <AppLogoMark app={item.app} /> : linkIcons[item.icon]}
              </span>
              <span className="flex min-w-0 flex-1 flex-col">
                <span className="truncate text-body font-medium text-ink">{item.title}</span>
                <span className="truncate text-small text-muted-foreground">{item.description}</span>
              </span>
              <ChevronRight aria-hidden className="size-3.5 shrink-0 text-muted-foreground transition-transform duration-150 group-hover:translate-x-0.5 motion-reduce:transition-none" />
            </button>
          ))}
        </RailCard>
        <NoteCard icon={<Headset />} title={data.help.title} description={data.help.description}>
          <Button size="sm">{data.help.actionLabel}</Button>
        </NoteCard>
      </>
    );
  }
  return (
    <>
      <RailCard icon={<Sparkle />} title={data.agents.title} aside={data.agents.source} footer={data.agents.footer}>
        {data.agents.items.map((item) => (
          <AgentTemplateRow key={item.id} item={item} />
        ))}
      </RailCard>
      <RailCard
        title={data.trial.title}
        aside={data.trial.ends}
        footer={
          <>
            <span className="flex-1">{data.trial.footer}</span>
            <Button variant="ghost" size="sm" className="text-muted-foreground">
              {data.trial.actionLabel}
            </Button>
          </>
        }
      >
        <div className="flex flex-col gap-2 px-3 py-2.5">
          <div className="flex items-center justify-between">
            <span className="text-body font-medium text-ink">
              Day {data.trial.day} of {data.trial.days}
            </span>
            <span className="text-small text-muted-foreground">{data.trial.left}</span>
          </div>
          <div role="progressbar" aria-label="Trial" aria-valuemin={0} aria-valuemax={data.trial.days} aria-valuenow={data.trial.day} className="h-1 overflow-hidden rounded-full bg-border">
            <div
              className={cn("h-full rounded-full bg-info transition-[width] duration-700 motion-reduce:transition-none", EASE)}
              style={{ width: shown ? `${(data.trial.day / data.trial.days) * 100}%` : 0 }}
            />
          </div>
        </div>
        {data.trial.rows.map((r) => (
          <KeyValue key={r.label} {...r} />
        ))}
      </RailCard>
      <NoteCard icon={<Users />} title={data.joinByDomain.title} description={data.joinByDomain.description}>
        <Switch aria-label={data.joinByDomain.title} checked={joinOpen} onCheckedChange={setJoinOpen} />
      </NoteCard>
      <NoteCard icon={<Headset />} title={data.help.title} description={data.help.description}>
        <Button size="sm">{data.help.actionLabel}</Button>
      </NoteCard>
    </>
  );
}

function CollapsedHome({ data }: { data: OnboardingChecklistData }) {
  const home = defaultCollapsedHome;
  const [guide, setGuide] = useState(true);
  const dash = defaultDashboardOverviewData;
  return (
    <div className={cn("flex flex-col gap-6", staggerChildren)}>
      <header className="flex items-start gap-3">
        <div className="flex min-w-0 flex-1 flex-col gap-1">
          <h1 className="text-heading text-ink">{home.title}</h1>
          <p className="text-body text-muted-foreground">{home.description}</p>
        </div>
        <DateRangePicker defaultValue={{ range: dash.range, compare: "previous-period" }} today={dash.today} />
      </header>
      <div className="flex items-start gap-6">
        <div className="flex min-w-0 flex-1 flex-col gap-4">
          <div className={cn("flex gap-4", staggerChildren)}>
            {home.kpis.map((k) => (
              <DashboardKpiCard key={k.id} kpi={k} />
            ))}
          </div>
          <KpiChart className="max-w-none" />
          <RailCard
            title="Recent activity"
            aside={
              <Button variant="ghost" size="sm" className="-mr-2 text-muted-foreground">
                View all
              </Button>
            }
          >
            {home.activity.map((a) => (
              <div key={a.id} className="flex h-10 items-center gap-2.5 px-3">
                <Avatar name={a.name} size="md" />
                <span className="shrink-0 text-body font-medium text-ink">{a.name}</span>
                <span className="min-w-0 flex-1 truncate text-body text-muted-foreground">{a.action}</span>
                <span className="shrink-0 text-small text-muted-foreground">{a.time}</span>
              </div>
            ))}
          </RailCard>
        </div>
        <div className={cn("flex w-[344px] shrink-0 flex-col gap-4", staggerChildren)}>
          {/* The checklist, folded into the Setup guide card */}
          {guide && <SetupGuide className="max-w-none" title={home.guideTitle} groups={checklistToSetupGroups(data.steps)} onClose={() => setGuide(false)} />}
          <RailCard icon={<Sparkle />} title={data.agents.title} aside={data.agents.source} footer={home.agentsFooter}>
            {data.agents.items.map((item) => (
              <AgentTemplateRow key={item.id} item={item} />
            ))}
          </RailCard>
          <NoteCard icon={<Headset />} title={data.help.title} description={data.help.description}>
            <Button size="sm">{data.help.actionLabel}</Button>
          </NoteCard>
        </div>
      </div>
    </div>
  );
}

/** Home during the trial: the checklist with its rail, or Home with the checklist folded into the Setup guide card. */
export function OnboardingChecklistPage({ view = "in-progress", data: dataProp, onHiddenChange, onUseTemplate, onStepAction }: OnboardingChecklistPageProps) {
  const data = dataProp ?? (view === "almost-done" ? almostDoneChecklistData : defaultOnboardingChecklistData);
  const [hidden, setHiddenState] = useState(view === "collapsed");
  const setHidden = (v: boolean) => {
    setHiddenState(v);
    onHiddenChange?.(v);
  };
  if (hidden) return <CollapsedHome data={data} />;
  return (
    <div className={cn("flex flex-col gap-6", staggerChildren)}>
      <header className="flex items-start gap-3">
        <div className="flex min-w-0 flex-1 flex-col gap-1">
          <h1 className="text-heading text-ink">{data.title}</h1>
          <p className="text-body text-muted-foreground">{data.description}</p>
        </div>
        <Button size="lg" onClick={() => setHidden(true)}>
          {data.hideLabel}
        </Button>
      </header>
      <div className="flex items-start gap-6">
        <div className="min-w-0 flex-1">
          <OnboardingChecklist key={view} data={data} onUseTemplate={onUseTemplate} onStepAction={onStepAction} />
        </div>
        <div className={cn("flex w-[344px] shrink-0 flex-col gap-4", staggerChildren)}>
          <ChecklistRail data={data} almost={view === "almost-done"} />
        </div>
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------------------------------------
 * OnboardingChecklistBlock
 * ----------------------------------------------------------------------------------------------*/

export type OnboardingChecklistBlockProps = OnboardingChecklistPageProps & {
  /** Props passed to the AppShell (sidebar, hotkeys...) */
  shell?: Partial<AppShellProps>;
};

/** The Onboarding checklist block: AppShell with Home active during the Team trial. */
export function OnboardingChecklistBlock({ shell, view = "in-progress", ...page }: OnboardingChecklistBlockProps) {
  const members = view === "in-progress" ? 3 : 64;
  return (
    <AppShell
      active="home"
      runs={null}
      {...shell}
      sidebar={{
        workspace: { id: "northwind", name: "Northwind", plan: `Team trial, ${members} members` },
        nav: defaultAppShellSidebar.nav.map((i) => ({ ...i, count: undefined })),
        agents: [],
        credits: { label: "Credits", used: 120, total: 10000, note: "120 of 10,000, trial ends Nov 26", actionLabel: "Upgrade plan" },
        ...shell?.sidebar,
      }}
    >
      {(active) => (active === "home" ? <OnboardingChecklistPage view={view} {...page} /> : <ShellPage id={active} />)}
    </AppShell>
  );
}
