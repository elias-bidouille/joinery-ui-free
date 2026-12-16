"use client";

import { useEffect, useId, useLayoutEffect, useState, type ReactNode } from "react";
import { AnimatePresence, MotionConfig, motion, type Transition } from "motion/react";
import { Check, CircleCheck, Copy, History, Mail, Search, SearchX, Sparkle, Bell } from "lucide-react";
import { cn } from "@/lib/utils";
import { AppShell, BrandMark, type AppShellProps } from "@/components/joinery/app-shell/app-shell";
import { ShellPage } from "@/components/joinery/app-shell/members-page";
import { Badge } from "@/components/joinery/badge/badge";
import type { BreadcrumbItem } from "@/components/joinery/breadcrumb/breadcrumb";
import { Button } from "@/components/joinery/button/button";
import { EmptyState } from "@/components/joinery/empty-state/empty-state";
import { Input } from "@/components/joinery/input/input";
import { SegmentedControl } from "@/components/joinery/segmented-control/segmented-control";
import { Select } from "@/components/joinery/select/select";
import { Switch } from "@/components/joinery/switch/switch";
import { Tooltip } from "@/components/joinery/tooltip/tooltip";
import {
  defaultGeneralMeta,
  defaultGeneralValues,
  defaultNotificationGroups,
  defaultNotificationsCopy,
  defaultSettingsCopy,
  defaultSettingsNav,
  escalationOptions,
  generalFieldLabels,
  languageOptions,
  timezoneOptions,
  type GeneralSettingsValues,
  type NotificationChannel,
  type NotificationGroup,
  type SettingsNavGroup,
  type SettingsSectionId,
} from "./settings-layout-data";

export * from "./settings-layout-data";

const focusRing = "outline-none focus-visible:ring-2 focus-visible:ring-focus";
const EASE = "ease-[cubic-bezier(0.22,1,0.36,1)]";
/** The save bar rises on a spring and sinks back the same way */
const BAR: Transition = { type: "spring", stiffness: 520, damping: 38, mass: 0.7 };
const barMotion = { initial: { opacity: 0, y: 10, scale: 0.96 }, animate: { opacity: 1, y: 0, scale: 1 }, exit: { opacity: 0, y: 10, scale: 0.96 } };

/** Direct children arrive one after the other (40 ms apart, capped at 8). */
const staggerChildren =
  "*:animate-in *:fade-in-0 *:slide-in-from-bottom-1 *:duration-300 *:fill-mode-backwards motion-reduce:*:animate-none " +
  "[&>*:nth-child(2)]:[animation-delay:40ms] [&>*:nth-child(3)]:[animation-delay:80ms] [&>*:nth-child(4)]:[animation-delay:120ms] " +
  "[&>*:nth-child(5)]:[animation-delay:160ms] [&>*:nth-child(6)]:[animation-delay:200ms] [&>*:nth-child(7)]:[animation-delay:240ms] " +
  "[&>*:nth-child(n+8)]:[animation-delay:280ms]";

type IndicatorBox = { top: number; left: number; width: number; height: number };

/** Measures the aria-current row inside a container so one fill can slide between rows. */
function useActiveIndicator(container: HTMLElement | null, key: string) {
  const [box, setBox] = useState<IndicatorBox | null>(null);
  const [animate, setAnimate] = useState(false);
  useLayoutEffect(() => {
    if (!container) return;
    const measure = () => {
      const row = container.querySelector<HTMLElement>('[aria-current="page"]');
      setBox(row ? { top: row.offsetTop, left: row.offsetLeft, width: row.offsetWidth, height: row.offsetHeight } : null);
    };
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(container);
    const id = requestAnimationFrame(() => setAnimate(true));
    return () => {
      ro.disconnect();
      cancelAnimationFrame(id);
    };
  }, [container, key]);
  return { box, animate };
}

/* ------------------------------------------------------------------------------------------------
 * Helpers other settings blocks build with
 * ----------------------------------------------------------------------------------------------*/

/** Breadcrumb for the AppShell top bar: Northwind > Settings > section. */
export function settingsBreadcrumb(section: string, nav: SettingsNavGroup[] = defaultSettingsNav, workspace = "Northwind"): BreadcrumbItem[] {
  const item = nav.flatMap((g) => g.items).find((i) => i.id === section);
  return [{ label: workspace, href: "#" }, { label: "Settings", href: "#" }, { label: item?.label ?? "General" }];
}

export type SettingsSectionProps = {
  /** Title on the tray, above the card. Omit for a bare card (Quiet hours). */
  title?: ReactNode;
  /** Quiet text or a control on the right of the title */
  aside?: ReactNode;
  /** Row on the tray under the card: a muted note, an action */
  footer?: ReactNode;
  children: ReactNode;
  className?: string;
  /** Class of the white card */
  contentClassName?: string;
};

/** A group of settings: grey tray, title and aside on the tray, rows on the white card, optional foot. */
export function SettingsSection({ title, aside, footer, children, className, contentClassName }: SettingsSectionProps) {
  return (
    <section className={cn("flex flex-col rounded-xl bg-tray p-1", className)}>
      {(title || aside) && (
        <div className="flex min-h-10 items-center gap-2 px-3 py-2.5">
          {title && <h3 className="text-body font-medium text-ink">{title}</h3>}
          {aside && <div className="ml-auto flex items-center text-small text-muted-foreground">{aside}</div>}
        </div>
      )}
      <div className={cn("flex flex-col gap-0.5 rounded-lg bg-surface p-1 shadow-card", contentClassName)}>{children}</div>
      {footer && <div className="flex min-h-9 items-center gap-2 pt-2 pr-2 pb-1 pl-3 text-small text-muted-foreground">{footer}</div>}
    </section>
  );
}

export type SettingsRowProps = {
  label: ReactNode;
  description?: ReactNode;
  /** The saved value of a changed field: shows "Was …" under the description */
  was?: string;
  /** Id of the control, so the label points at it */
  htmlFor?: string;
  /** The control: Input, Select, Switch, buttons… Takes the right column (516 px in a 896 px section). */
  children?: ReactNode;
  className?: string;
};

/** Label and description on the left (300 px), the control on the right. Single line, no borders. */
export function SettingsRow({ label, description, was, htmlFor, children, className }: SettingsRowProps) {
  return (
    <div className={cn("flex items-center gap-8 px-4 py-3", className)}>
      <div className="flex w-[300px] shrink-0 flex-col gap-0.5">
        {htmlFor ? (
          <label htmlFor={htmlFor} className="text-body font-medium text-ink">
            {label}
          </label>
        ) : (
          <p className="text-body font-medium text-ink">{label}</p>
        )}
        {description && <p className="text-small text-muted-foreground">{description}</p>}
        {was !== undefined && (
          <p className="text-small text-muted-foreground animate-in fade-in-0 slide-in-from-top-1 duration-200 motion-reduce:animate-none">
            Was {was}
          </p>
        )}
      </div>
      <div className="flex min-w-0 flex-1 items-center gap-2">{children}</div>
    </div>
  );
}

export type SettingsSectionHeaderProps = {
  title: ReactNode;
  description?: ReactNode;
  /** Quiet meta ("Last changed by …") or a small action on the right */
  aside?: ReactNode;
};

/** Title and description of the active section, above its trays. */
export function SettingsSectionHeader({ title, description, aside }: SettingsSectionHeaderProps) {
  return (
    <div className="flex items-end gap-4">
      <div className="flex min-w-0 flex-1 flex-col gap-0.5">
        <h2 className="text-title text-ink">{title}</h2>
        {description && <p className="text-body text-muted-foreground">{description}</p>}
      </div>
      {aside && <div className="flex shrink-0 items-center text-small text-muted-foreground">{aside}</div>}
    </div>
  );
}

export type SettingsSaveBarProps = {
  /** "2 unsaved changes" */
  title: string;
  /** "Workspace name and timezone" */
  detail?: string;
  onDiscard?: () => void;
  onSave?: () => void;
  saving?: boolean;
  discardLabel?: string;
  saveLabel?: string;
  className?: string;
};

/** The floating bar for unsaved changes: what changed, Discard and Save changes. */
export function SettingsSaveBar({ title, detail, onDiscard, onSave, saving, discardLabel = "Discard", saveLabel = "Save changes", className }: SettingsSaveBarProps) {
  return (
    <div
      role="status"
      className={cn(
        "flex items-center gap-4 rounded-xl bg-surface py-1.5 pr-1.5 pl-3.5 shadow-popover animate-in fade-in-0 slide-in-from-bottom-2 zoom-in-95 duration-300 motion-reduce:animate-none",
        EASE,
        className,
      )}
    >
      <p className="flex min-w-0 items-center gap-2 text-body">
        <span className="shrink-0 font-medium text-ink">{title}</span>
        {detail && <span className="truncate text-muted-foreground">{detail}</span>}
      </p>
      <div className="flex shrink-0 items-center gap-1.5">
        <Button variant="ghost" onClick={onDiscard} disabled={saving}>
          {discardLabel}
        </Button>
        <Button variant="primary" onClick={onSave} loading={saving}>
          {saveLabel}
        </Button>
      </div>
    </div>
  );
}

/** Tracks a settings form against its saved values: dirty fields, Was hints, save and discard. */
export function useSettingsForm<T extends Record<string, unknown>>(saved: T, initial: T = saved) {
  const [values, setValues] = useState(initial);
  const [base, setBase] = useState(saved);
  const [saving, setSaving] = useState(false);
  const dirty = (Object.keys(values) as (keyof T)[]).filter((k) => values[k] !== base[k]);
  return {
    values,
    saved: base,
    dirty,
    saving,
    set: <K extends keyof T>(key: K, value: T[K]) => setValues((v) => ({ ...v, [key]: value })),
    discard: () => setValues(base),
    /** Commits the values. Pass your request; the bar shows a spinner until it resolves. */
    save: async (request?: (values: T) => Promise<unknown> | void) => {
      setSaving(true);
      try {
        await (request ? request(values) : new Promise((r) => setTimeout(r, 600)));
        setBase(values);
      } finally {
        setSaving(false);
      }
    },
  };
}

/** "Workspace name and timezone" from the changed field labels */
export function listChanges(labels: string[]) {
  if (!labels.length) return "";
  const text = labels.length === 1 ? labels[0] : `${labels.slice(0, -1).join(", ")} and ${labels[labels.length - 1]}`;
  return text.charAt(0).toUpperCase() + text.slice(1);
}

/* ------------------------------------------------------------------------------------------------
 * Section nav
 * ----------------------------------------------------------------------------------------------*/

export type SettingsSectionNavProps = {
  groups?: SettingsNavGroup[];
  active: string;
  onSelect?: (id: string) => void;
  /** Filters the items by label */
  query?: string;
  className?: string;
};

/** The settings sections, from Profile to Danger zone, with counts. */
export function SettingsSectionNav({ groups = defaultSettingsNav, active, onSelect, query = "", className }: SettingsSectionNavProps) {
  const q = query.trim().toLowerCase();
  const shown = groups.map((g) => ({ ...g, items: g.items.filter((i) => !q || i.label.toLowerCase().includes(q)) })).filter((g) => g.items.length);
  const [navEl, setNavEl] = useState<HTMLElement | null>(null);
  const indicator = useActiveIndicator(navEl, `${active}|${q}`);
  return (
    <nav ref={setNavEl} aria-label="Settings sections" className={cn("relative flex w-[200px] shrink-0 flex-col gap-3", className)}>
      {/* The active fill slides from section to section */}
      {indicator.box && (
        <span
          aria-hidden
          className={cn("pointer-events-none absolute rounded-md bg-subtle", indicator.animate && "transition-[top,left,width,height] duration-300 motion-reduce:transition-none", EASE)}
          style={indicator.box}
        />
      )}
      {shown.length === 0 && <p className="px-2.5 py-1.5 text-small text-muted-foreground">No section matches</p>}
      {shown.map((group, gi) => (
        <div key={group.label ?? gi} className="flex flex-col gap-0.5">
          {group.label && <p className="flex h-8 items-center px-2.5 text-small text-muted-foreground">{group.label}</p>}
          {group.items.map((item) => {
            const isActive = item.id === active;
            const Comp = item.href ? "a" : "button";
            return (
              <Comp
                key={item.id}
                {...(item.href ? { href: item.href } : { type: "button" as const })}
                aria-current={isActive ? "page" : undefined}
                onClick={() => onSelect?.(item.id)}
                className={
                  "text-body " +
                  cn(
                    "relative flex h-8 w-full items-center gap-2.5 rounded-md px-2.5 text-left transition-[background-color,color,scale] duration-150 active:scale-[0.98] motion-reduce:transition-none [&_svg]:size-4 [&_svg]:shrink-0",
                    focusRing,
                    isActive ? cn("font-medium text-ink", !indicator.box && "bg-subtle") : "text-ink hover:bg-subtle",
                  )
                }
              >
                <span className={cn("flex transition-colors duration-150", isActive ? "text-ink" : "text-muted-foreground")}>{item.icon}</span>
                <span className="min-w-0 flex-1 truncate">{item.label}</span>
                {item.count !== undefined && <span className="text-small font-normal text-muted-foreground tabular-nums">{item.count}</span>}
              </Comp>
            );
          })}
        </div>
      ))}
    </nav>
  );
}

/* ------------------------------------------------------------------------------------------------
 * SettingsLayout
 * ----------------------------------------------------------------------------------------------*/

export type SettingsLayoutProps = {
  /** Active section id: profile, account, general, members, billing, notifications, security, integrations, agents, danger-zone */
  section: SettingsSectionId | (string & {});
  /** Called when a section is picked in the nav. Without it the nav still moves its highlight. */
  onSectionChange?: (id: string) => void;
  /** Page title */
  title?: string;
  /** Muted line under the title */
  description?: string;
  /** Right of the page title. Defaults to Search settings (filters the nav) and the audit log button. null hides it. */
  actions?: ReactNode;
  /** Title, description and aside of the active section. Defaults to the section label. null hides it. */
  header?: SettingsSectionHeaderProps | null;
  /** The section content: SettingsSection trays of SettingsRow rows */
  children?: ReactNode;
  /** Floating save bar for unsaved changes. null or omitted hides it. */
  saveBar?: SettingsSaveBarProps | null;
  /** Section nav groups */
  nav?: SettingsNavGroup[];
  onAuditLog?: () => void;
  className?: string;
};

/**
 * The settings page inside AppShell (active "settings"): page title, section nav on the left,
 * the section on the right, and a save bar that floats at the bottom while changes are unsaved.
 */
export function SettingsLayout({
  section,
  onSectionChange,
  title = defaultSettingsCopy.title,
  description = defaultSettingsCopy.description,
  actions,
  header,
  children,
  saveBar,
  nav = defaultSettingsNav,
  onAuditLog,
  className,
}: SettingsLayoutProps) {
  const [local, setLocal] = useState(section);
  const [prev, setPrev] = useState(section);
  if (prev !== section) {
    setPrev(section);
    setLocal(section);
  }
  const [query, setQuery] = useState("");
  const active = onSectionChange ? section : local;
  // A save that resolves (the bar was saving, then goes away) leaves a short Saved chip behind
  const saving = !!saveBar?.saving;
  const [wasSaving, setWasSaving] = useState(false);
  const [savedFlash, setSavedFlash] = useState(false);
  if (saving && !wasSaving) setWasSaving(true);
  if (!saveBar && wasSaving) {
    setWasSaving(false);
    setSavedFlash(true);
  }
  if (saveBar && savedFlash) setSavedFlash(false);
  useEffect(() => {
    if (!savedFlash) return;
    const t = setTimeout(() => setSavedFlash(false), 1600);
    return () => clearTimeout(t);
  }, [savedFlash]);
  const label = nav.flatMap((g) => g.items).find((i) => i.id === active)?.label ?? "";
  const head = header === undefined ? { title: label } : header;

  return (
    <div className={cn("flex min-h-full flex-col gap-6", className)}>
      <div className="flex items-start gap-2">
        <div className="flex min-w-0 flex-1 flex-col gap-1">
          <h1 className="text-heading text-ink">{title}</h1>
          {description && <p className="text-body text-muted-foreground">{description}</p>}
        </div>
        {actions === undefined ? (
          <>
            <Input
              icon={<Search />}
              placeholder={defaultSettingsCopy.searchPlaceholder}
              aria-label={defaultSettingsCopy.searchPlaceholder}
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              className="w-60"
            />
            <Tooltip content="View audit log">
              <Button size="lg" iconOnly icon={<History />} aria-label="View audit log" onClick={onAuditLog} />
            </Tooltip>
          </>
        ) : (
          actions
        )}
      </div>

      <div className="flex flex-1 items-start gap-8">
        <SettingsSectionNav
          groups={nav}
          active={active}
          query={query}
          className="sticky top-0"
          onSelect={(id) => {
            setLocal(id);
            onSectionChange?.(id);
          }}
        />
        {/* Keyed on the section: switching sections replays the arrival of its trays */}
        <div key={active} className={cn("flex min-h-full min-w-0 flex-1 flex-col gap-5 self-stretch", staggerChildren)}>
          {head && <SettingsSectionHeader {...head} />}
          {children}
          <MotionConfig reducedMotion="user">
            <AnimatePresence mode="wait" initial={false}>
              {saveBar ? (
                <motion.div key="bar" {...barMotion} transition={BAR} className="sticky bottom-0 z-10 mt-auto flex justify-center pt-1">
                  <SettingsSaveBar {...saveBar} className={cn("animate-none", saveBar.className)} />
                </motion.div>
              ) : savedFlash ? (
                <motion.div key="saved" {...barMotion} transition={BAR} className="sticky bottom-0 z-10 mt-auto flex justify-center pt-1">
                  <p role="status" className="flex h-10 items-center gap-2 rounded-xl bg-surface pr-4 pl-3 text-body font-medium text-ink shadow-popover">
                    <motion.span initial={{ scale: 0.4, rotate: -30, opacity: 0 }} animate={{ scale: 1, rotate: 0, opacity: 1 }} transition={{ type: "spring", stiffness: 520, damping: 22, delay: 0.05 }} className="flex">
                      <CircleCheck className="size-4 text-success" />
                    </motion.span>
                    {defaultSettingsCopy.savedLabel}
                  </p>
                </motion.div>
              ) : null}
            </AnimatePresence>
          </MotionConfig>
        </div>
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------------------------------------
 * Section contents of the block: General and Notifications
 * ----------------------------------------------------------------------------------------------*/

const shortTz = (value: string) => (timezoneOptions.find((o) => o.value === value)?.label ?? value).replace(/^\(GMT[^)]*\)\s*/, "");
const labelOf = (options: { value: string; label: string }[], value: string) => options.find((o) => o.value === value)?.label ?? value;

export type GeneralSettingsProps = {
  values: GeneralSettingsValues;
  /** Saved values: a changed field shows "Was …" */
  saved?: GeneralSettingsValues;
  onChange: <K extends keyof GeneralSettingsValues>(key: K, value: GeneralSettingsValues[K]) => void;
  meta?: typeof defaultGeneralMeta;
};

/** General: workspace name, URL and logo, then timezone, language and week start. */
export function GeneralSettings({ values, saved = values, onChange, meta = defaultGeneralMeta }: GeneralSettingsProps) {
  const id = useId();
  const [copied, setCopied] = useState(false);
  const was = <K extends keyof GeneralSettingsValues>(k: K, show: (v: GeneralSettingsValues[K]) => string = (v) => String(v)) =>
    values[k] !== saved[k] ? show(saved[k]) : undefined;

  return (
    <>
      <SettingsSection title="Workspace" aside="Visible to all 64 members">
        <SettingsRow label="Workspace name" description="Shown in the sidebar, emails and invoices" htmlFor={`${id}-name`} was={was("name")}>
          <Input id={`${id}-name`} value={values.name} onChange={(e) => onChange("name", e.target.value)} />
        </SettingsRow>
        <SettingsRow label="Workspace URL" description="Members sign in at this address" htmlFor={`${id}-slug`} was={was("slug", (v) => v + meta.domain)}>
          <Input id={`${id}-slug`} value={values.slug} onChange={(e) => onChange("slug", e.target.value.toLowerCase().replace(/[^a-z0-9-]/g, ""))} />
          <span className="shrink-0 text-body text-muted-foreground">{meta.domain}</span>
        </SettingsRow>
        <SettingsRow label="Logo" description="Square, at least 256 px">
          <BrandMark size={40} />
          <Button size="sm">Upload</Button>
          <Button size="sm" variant="ghost">
            Remove
          </Button>
          <span className="ml-auto text-small text-muted-foreground">PNG or SVG</span>
        </SettingsRow>
      </SettingsSection>

      <SettingsSection
        title="Region and language"
        aside="Used by reports and agent schedules"
        footer={
          <>
            <span>Workspace ID {meta.workspaceId}</span>
            <Button
              variant="ghost"
              size="sm"
              icon={copied ? <Check className="animate-in zoom-in-50 fade-in-0 duration-200 motion-reduce:animate-none" /> : <Copy />}
              className="ml-auto text-muted-foreground"
              onClick={() => {
                navigator.clipboard?.writeText(meta.workspaceId).catch(() => {});
                setCopied(true);
                setTimeout(() => setCopied(false), 1500);
              }}
            >
              {copied ? "Copied" : "Copy ID"}
            </Button>
          </>
        }
      >
        <SettingsRow label="Timezone" description="Agent runs and digests follow it" htmlFor={`${id}-tz`} was={was("timezone", shortTz)}>
          <Select id={`${id}-tz`} options={timezoneOptions} value={values.timezone} onValueChange={(v) => onChange("timezone", v)} className="w-full" />
        </SettingsRow>
        <SettingsRow label="Language" description="For emails sent to members" htmlFor={`${id}-lang`} was={was("language", (v) => labelOf(languageOptions, v))}>
          <Select id={`${id}-lang`} options={languageOptions} value={values.language} onValueChange={(v) => onChange("language", v)} className="w-full" />
        </SettingsRow>
        <SettingsRow label="Week starts on" description="Weekly reports and budgets reset then" was={was("weekStart", (v) => (v === "monday" ? "Monday" : "Sunday"))}>
          <SegmentedControl
            aria-label="Week starts on"
            value={values.weekStart}
            onValueChange={(v) => onChange("weekStart", v as GeneralSettingsValues["weekStart"])}
            items={[
              { value: "monday", label: "Monday" },
              { value: "sunday", label: "Sunday" },
            ]}
          />
        </SettingsRow>
      </SettingsSection>
    </>
  );
}

const channelHeads: { id: NotificationChannel; label: string; icon: ReactNode }[] = [
  { id: "email", label: "Email", icon: <Mail className="size-3.5 text-muted-foreground" /> },
  {
    id: "slack",
    label: "Slack",
    icon: <span className="grid size-5 place-items-center rounded-md bg-subtle text-small font-medium text-muted-foreground">S</span>,
  },
  { id: "inApp", label: "In-app", icon: <Bell className="size-3.5 text-muted-foreground" /> },
];

export type SettingsChannelMatrixProps = {
  groups?: NotificationGroup[];
  onChange?: (groups: NotificationGroup[]) => void;
};

/** Event by channel matrix: Billing, Members and Agents events by Email, Slack and In-app, with the agent escalation line. */
export function SettingsChannelMatrix({ groups: initial = defaultNotificationGroups, onChange }: SettingsChannelMatrixProps) {
  const [groups, setGroups] = useState(initial);
  const update = (next: NotificationGroup[]) => {
    setGroups(next);
    onChange?.(next);
  };
  const setEvent = (eventId: string, patch: (e: NotificationGroup["events"][number]) => NotificationGroup["events"][number]) =>
    update(groups.map((g) => ({ ...g, events: g.events.map((e) => (e.id === eventId ? patch(e) : e)) })));

  return (
    <div className="flex flex-col rounded-xl bg-tray p-1">
      <div className="flex h-10 items-center px-4" aria-hidden>
        <span className="flex-1 text-small font-medium text-muted-foreground">Event</span>
        {channelHeads.map((c) => (
          <span key={c.id} className="flex w-[72px] items-center gap-1.5 text-small font-medium text-muted-foreground">
            {c.icon}
            {c.label}
          </span>
        ))}
      </div>
      <div role="table" aria-label="Notifications by channel" className="flex flex-col rounded-lg bg-surface px-1 pt-1 pb-2 shadow-card">
        {groups.map((group) => (
          <div key={group.label} role="rowgroup" className="flex flex-col">
            <p className="px-3 pt-2.5 pb-1 text-small text-muted-foreground">{group.label}</p>
            {group.events.map((event) => {
              const row = (
                <div role="row" className="flex h-9 items-center rounded-md px-3 transition-colors hover:bg-subtle">
                  <p role="rowheader" className="flex min-w-0 flex-1 items-baseline gap-2 pr-4 text-body">
                    <span className="shrink-0 font-medium text-ink">{event.label}</span>
                    <span className="truncate text-muted-foreground">{event.description}</span>
                  </p>
                  {channelHeads.map((c) => (
                    <span key={c.id} role="cell" className="flex w-[72px] items-center">
                      <Switch
                        aria-label={`${event.label} by ${c.label}`}
                        checked={event.channels[c.id]}
                        onCheckedChange={(v) => setEvent(event.id, (e) => ({ ...e, channels: { ...e.channels, [c.id]: v } }))}
                      />
                    </span>
                  ))}
                </div>
              );
              if (!event.escalation) return <div key={event.id}>{row}</div>;
              const esc = event.escalation;
              return (
                <div key={event.id} className="flex flex-col rounded-md bg-subtle">
                  {row}
                  <div className="flex items-center gap-2 px-3 pb-2.5 text-body text-muted-foreground">
                    <Sparkle aria-hidden className="size-3.5 shrink-0" />
                    <span>If you do not answer in</span>
                    <Select
                      aria-label="Escalation delay"
                      options={escalationOptions}
                      value={String(esc.afterMinutes)}
                      onValueChange={(v) => setEvent(event.id, (e) => ({ ...e, escalation: { ...esc, afterMinutes: Number(v) } }))}
                      className="w-[140px]"
                    />
                    <span>also send an email</span>
                    {esc.badge && <Badge className="ml-auto">{esc.badge}</Badge>}
                  </div>
                </div>
              );
            })}
          </div>
        ))}
      </div>
    </div>
  );
}

/** Notifications: the channel matrix and quiet hours. */
export function NotificationSettings({ groups, copy = defaultNotificationsCopy }: { groups?: NotificationGroup[]; copy?: typeof defaultNotificationsCopy }) {
  const [quiet, setQuiet] = useState(true);
  return (
    <>
      <SettingsChannelMatrix groups={groups} />
      <SettingsSection contentClassName="flex-row items-center gap-4 px-4 py-3">
        <div className="flex min-w-0 flex-1 flex-col gap-0.5">
          <p className="text-body font-medium text-ink">{copy.quietHours.title}</p>
          <p className="text-small text-muted-foreground">{copy.quietHours.description}</p>
        </div>
        <Switch aria-label={copy.quietHours.title} checked={quiet} onCheckedChange={setQuiet} />
      </SettingsSection>
    </>
  );
}

/* ------------------------------------------------------------------------------------------------
 * SettingsLayoutBlock
 * ----------------------------------------------------------------------------------------------*/

export type SettingsLayoutBlockView = "general" | "unsaved" | "notifications";

export type SettingsLayoutBlockProps = {
  /** The Figma variant shown on mount. Everything stays interactive. */
  view?: SettingsLayoutBlockView;
  /** Saved General values */
  general?: GeneralSettingsValues;
  notifications?: NotificationGroup[];
  /** Called with the General values when Save changes is clicked */
  onSave?: (values: GeneralSettingsValues) => Promise<unknown> | void;
  /** Props passed to the AppShell (sidebar data, hotkeys...) */
  shell?: Partial<AppShellProps>;
};

/** The Settings layout block: AppShell (Settings active) around the settings page, General or Notifications. */
export function SettingsLayoutBlock({ view = "general", general = defaultGeneralValues, notifications, onSave, shell }: SettingsLayoutBlockProps) {
  const [section, setSection] = useState<string>(view === "notifications" ? "notifications" : "general");
  const form = useSettingsForm(general, view === "unsaved" ? { ...general, name: "Northwind Inc.", timezone: "america-los-angeles" } : general);
  const n = form.dirty.length;

  const content =
    section === "general" ? (
      <GeneralSettings values={form.values} saved={form.saved} onChange={form.set} />
    ) : section === "notifications" ? (
      <NotificationSettings groups={notifications} />
    ) : (
      <div className="rounded-xl bg-tray p-1">
        <div className="rounded-lg bg-surface shadow-card">
          <EmptyState framed={false} icon={<SearchX />} title="This section has its own block" description="Profile, Members, Billing, Security, Integrations, Agents and Danger zone render in this same layout." />
        </div>
      </div>
    );

  const header =
    section === "general"
      ? { title: "General", description: "How Northwind looks and where it lives.", aside: defaultGeneralMeta.lastChanged }
      : section === "notifications"
        ? {
            title: defaultNotificationsCopy.title,
            description: defaultNotificationsCopy.description,
            aside: (
              <Button variant="ghost" size="sm">
                Send a test
              </Button>
            ),
          }
        : undefined;

  return (
    <AppShell active="settings" breadcrumb={settingsBreadcrumb(section)} {...shell}>
      {(active) =>
        active === "settings" ? (
          <SettingsLayout
            section={section}
            onSectionChange={setSection}
            header={header}
            saveBar={
              section === "general" && n > 0
                ? {
                    title: `${n} unsaved ${n === 1 ? "change" : "changes"}`,
                    detail: listChanges(form.dirty.map((k) => generalFieldLabels[k])),
                    saving: form.saving,
                    onDiscard: form.discard,
                    onSave: () => form.save(onSave),
                  }
                : null
            }
          >
            {content}
          </SettingsLayout>
        ) : (
          <ShellPage id={active} />
        )
      }
    </AppShell>
  );
}
