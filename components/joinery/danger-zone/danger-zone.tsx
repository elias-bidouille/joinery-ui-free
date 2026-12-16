"use client";

import { useEffect, useId, useState, type ReactNode } from "react";
import { Dialog as DialogPrimitive } from "radix-ui";
import { Bot, Check, CreditCard, Database, Hand, Sparkles, Users, X } from "lucide-react";
import { cn } from "@/lib/utils";
import { AppShell, type AppShellProps } from "@/components/joinery/app-shell/app-shell";
import { ShellPage } from "@/components/joinery/app-shell/members-page";
import { SettingsLayout, SettingsSection, settingsBreadcrumb } from "@/components/joinery/settings-layout/settings-layout";
import { Avatar } from "@/components/joinery/avatar/avatar";
import { Badge } from "@/components/joinery/badge/badge";
import { Button } from "@/components/joinery/button/button";
import { Checkbox } from "@/components/joinery/checkbox/checkbox";
import { Input } from "@/components/joinery/input/input";
import { RadioGroup, RadioItem } from "@/components/joinery/radio-group/radio-group";
import { Spinner } from "@/components/joinery/spinner/spinner";
import { defaultDangerZoneData, type DangerAdmin, type DangerImpactIcon, type DangerZoneData } from "./danger-zone-data";

export * from "./danger-zone-data";

const fill = (text: string, values: Record<string, string>) => text.replace(/\{(\w+)\}/g, (_, k: string) => values[k] ?? "");
const firstName = (name: string) => name.split(" ")[0];
const EASE = "ease-[cubic-bezier(0.22,1,0.36,1)]";

/** Direct children arrive one after the other (40 ms apart, capped at 8). */
const staggerChildren =
  "*:animate-in *:fade-in-0 *:slide-in-from-bottom-1 *:duration-300 *:fill-mode-backwards motion-reduce:*:animate-none " +
  "[&>*:nth-child(2)]:[animation-delay:40ms] [&>*:nth-child(3)]:[animation-delay:80ms] [&>*:nth-child(4)]:[animation-delay:120ms] " +
  "[&>*:nth-child(5)]:[animation-delay:160ms] [&>*:nth-child(6)]:[animation-delay:200ms] [&>*:nth-child(7)]:[animation-delay:240ms] " +
  "[&>*:nth-child(n+8)]:[animation-delay:280ms]";

const popIn = "animate-in zoom-in-50 fade-in-0 duration-200 motion-reduce:animate-none";

const impactIcons: Record<DangerImpactIcon, ReactNode> = {
  users: <Users />,
  bot: <Bot />,
  database: <Database />,
  "credit-card": <CreditCard />,
  hand: <Hand />,
};

function Glyph({ icon }: { icon: DangerImpactIcon }) {
  return <span className="flex shrink-0 text-muted-foreground [&_svg]:size-4">{impactIcons[icon]}</span>;
}

/* ------------------------------------------------------------------------------------------------
 * Dialog inside the frame: tray and card, over a scrim, never portalled out of the block
 * ----------------------------------------------------------------------------------------------*/

function FrameDialog({
  open,
  onOpenChange,
  container,
  title,
  description,
  footer,
  children,
  className,
  focusOnOpen,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  /** null while the frame mounts (nothing renders yet); undefined renders on document.body */
  container: HTMLElement | null | undefined;
  title: ReactNode;
  description?: ReactNode;
  footer: ReactNode;
  children: ReactNode;
  className?: string;
  /** False when opened on mount, so a preview does not steal focus or scroll the page */
  focusOnOpen: boolean;
}) {
  return (
    <DialogPrimitive.Root open={open && container !== null} onOpenChange={onOpenChange} modal={false}>
      <DialogPrimitive.Portal container={container ?? undefined}>
        <div aria-hidden onClick={() => onOpenChange(false)} className={cn("inset-0 z-40 bg-scrim duration-200 motion-reduce:animate-none", open ? "animate-in fade-in-0" : "animate-out fade-out-0", container ? "absolute" : "fixed")} />
        <DialogPrimitive.Content
          onOpenAutoFocus={(e) => {
            if (!focusOnOpen) e.preventDefault();
          }}
          onInteractOutside={(e) => e.preventDefault()}
          className={cn(
            container ? "absolute" : "fixed",
            "top-1/2 left-1/2 z-50 flex max-h-[calc(100%-32px)] w-[480px] -translate-x-1/2 -translate-y-1/2 flex-col rounded-xl bg-tray p-1 shadow-popover outline-none",
            "duration-200 data-[state=open]:animate-in data-[state=open]:fade-in-0 data-[state=open]:zoom-in-95 data-[state=open]:slide-in-from-bottom-1",
            "data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=closed]:zoom-out-95 motion-reduce:animate-none",
            EASE,
            className,
          )}
        >
          <div className="flex items-start gap-3 pt-2.5 pr-1.5 pb-2.5 pl-3.5">
            <div className="flex min-w-0 flex-1 flex-col gap-1">
              <DialogPrimitive.Title className="text-title text-ink">{title}</DialogPrimitive.Title>
              {description && <DialogPrimitive.Description className="text-body text-muted-foreground">{description}</DialogPrimitive.Description>}
            </div>
            <DialogPrimitive.Close asChild>
              <Button variant="ghost" iconOnly icon={<X />} aria-label="Close" />
            </DialogPrimitive.Close>
          </div>
          <div className="flex min-h-0 flex-col gap-4 overflow-y-auto rounded-lg bg-surface p-4 shadow-card">{children}</div>
          <div className="flex items-center gap-2 px-1 pt-2 pb-1">{footer}</div>
        </DialogPrimitive.Content>
      </DialogPrimitive.Portal>
    </DialogPrimitive.Root>
  );
}

/* ------------------------------------------------------------------------------------------------
 * Section parts
 * ----------------------------------------------------------------------------------------------*/

function ActionRow({ title, description, children }: { title: string; description: string; children: ReactNode }) {
  return (
    <div className="flex items-center gap-8 px-4 py-3">
      <div className="flex min-w-0 flex-1 flex-col gap-0.5">
        <p className="text-body font-medium text-ink">{title}</p>
        <p className="text-body text-muted-foreground">{description}</p>
      </div>
      {children}
    </div>
  );
}

/** Export in progress: total, parts and the email note */
export function ExportProgress({ data, done, onCancel }: { data: DangerZoneData["exportProgress"]; done: number; onCancel?: () => void }) {
  const pct = Math.min(100, Math.round((done / data.total) * 100));
  const fmt = (n: number) => n.toFixed(1);
  return (
    <div className="flex flex-col gap-3 px-4 py-3 animate-in fade-in-0 slide-in-from-top-1 duration-300 motion-reduce:animate-none">
      <div className="flex items-start gap-3">
        <div className="flex min-w-0 flex-1 flex-col gap-0.5">
          <p className="text-body font-medium text-ink">
            Exporting {fmt(done)} of {fmt(data.total)} {data.unit}
          </p>
          <p className="text-small text-muted-foreground">{data.started}</p>
        </div>
        <Button size="sm" variant="ghost" className="text-muted-foreground" onClick={onCancel}>
          {data.cancel}
        </Button>
      </div>
      <div className="flex items-center gap-3">
        <div role="progressbar" aria-label="Export" aria-valuemin={0} aria-valuemax={100} aria-valuenow={pct} className="h-1 flex-1 overflow-hidden rounded-full bg-border">
          <div className={cn("h-full rounded-full bg-info transition-[width] duration-500 motion-reduce:transition-none", EASE)} style={{ width: `${pct}%` }} />
        </div>
        <span className="w-8 text-right text-small text-muted-foreground tabular-nums">{pct}%</span>
      </div>
      <ul className={cn("flex flex-col", staggerChildren)}>
        {data.parts.map((p, i) => {
          const finished = p.done || pct >= 100 || (i === 2 && pct >= 95);
          const active = !finished && data.parts.slice(0, i).every((x, j) => x.done || (j === 2 && pct >= 95));
          return (
            <li key={p.id} className="flex h-7 items-center gap-2.5 text-body">
              <span className="grid size-4 shrink-0 place-items-center text-muted-foreground">
                {finished ? <Check className={cn("size-3.5 text-success", popIn)} /> : active ? <Spinner size="sm" /> : <span className="size-3 rounded-full border-[1.5px] border-border-strong" />}
              </span>
              <span className={cn("flex-1", finished || active ? "text-ink" : "text-muted-foreground")}>{p.label}</span>
              <span className="text-small text-muted-foreground tabular-nums">{finished ? "Done" : p.status}</span>
            </li>
          );
        })}
      </ul>
      <p className="text-small text-muted-foreground">{data.note}</p>
    </div>
  );
}

/* ------------------------------------------------------------------------------------------------
 * DangerZoneSection
 * ----------------------------------------------------------------------------------------------*/

export type DangerZoneDialog = "transfer" | "delete" | null;

export type DangerZoneSectionProps = {
  data?: DangerZoneData;
  /** Dialog open on mount */
  dialog?: DangerZoneDialog;
  /** Export running on mount, at the data's progress */
  exporting?: boolean;
  /** Where the dialogs render. Pass the frame element so they stay inside it. */
  container?: HTMLElement | null;
  onTransfer?: (admin: DangerAdmin) => Promise<unknown> | void;
  onExport?: () => void;
  onCancelExport?: () => void;
  onDelete?: () => Promise<unknown> | void;
  onReviewRuns?: () => void;
};

/** Ownership and data, delete workspace, what depends on the workspace and its admins, with the transfer and delete dialogs. */
export function DangerZoneSection({ data = defaultDangerZoneData, dialog: dialogProp = null, exporting: exportingProp = false, container, onTransfer, onExport, onCancelExport, onDelete, onReviewRuns }: DangerZoneSectionProps) {
  const id = useId();
  const [dialog, setDialog] = useState<DangerZoneDialog>(dialogProp);
  const [userOpened, setUserOpened] = useState(false);
  const [exporting, setExporting] = useState(exportingProp);
  const [done, setDone] = useState(exportingProp ? data.exportProgress.done : 0);
  const [live, setLive] = useState(false);
  const admins = data.admins.filter((a) => !a.you);
  const [newOwner, setNewOwner] = useState(admins[0]?.id ?? "");
  const [ack, setAck] = useState(false);
  const [typed, setTyped] = useState("");
  const [busy, setBusy] = useState(false);
  const owner = admins.find((a) => a.id === newOwner);
  const matches = typed.trim() === data.workspace;

  // A started export moves on its own; the Figma state (exporting on mount) stays still
  useEffect(() => {
    if (!live || done >= data.exportProgress.total) return;
    const t = setTimeout(() => setDone((d) => Math.min(data.exportProgress.total, +(d + 0.1).toFixed(1))), 250);
    return () => clearTimeout(t);
  }, [live, done, data.exportProgress.total]);

  const open = (d: DangerZoneDialog) => {
    setUserOpened(true);
    setDialog(d);
    setAck(false);
    setTyped("");
  };
  const run = async (task: Promise<unknown> | void) => {
    setBusy(true);
    try {
      await (task ?? new Promise((r) => setTimeout(r, 600)));
      setDialog(null);
    } finally {
      setBusy(false);
    }
  };

  return (
    <>
      <div className="flex items-start gap-8">
        <div className={cn("flex min-w-0 flex-1 flex-col gap-6", staggerChildren)}>
          <SettingsSection title={data.ownership.title}>
            <ActionRow title={data.ownership.transfer.title} description={data.ownership.transfer.description}>
              <Button size="sm" onClick={() => open("transfer")}>
                {data.ownership.transfer.action}
              </Button>
            </ActionRow>
            {exporting ? (
              <ExportProgress
                data={data.exportProgress}
                done={done}
                onCancel={() => {
                  setExporting(false);
                  setLive(false);
                  onCancelExport?.();
                }}
              />
            ) : (
              <ActionRow title={data.ownership.export.title} description={data.ownership.export.description}>
                <Button
                  size="sm"
                  onClick={() => {
                    setDone(0);
                    setExporting(true);
                    setLive(true);
                    onExport?.();
                  }}
                >
                  {data.ownership.export.action}
                </Button>
              </ActionRow>
            )}
          </SettingsSection>

          <section className="flex flex-col rounded-xl bg-danger-soft p-1">
            <div className="flex min-h-10 items-center gap-2 px-3 py-2.5">
              <h3 className="text-body font-medium text-danger">{data.deletion.title}</h3>
              <span className="text-body text-muted-foreground">{data.deletion.aside}</span>
            </div>
            <div className="rounded-lg bg-surface p-1 shadow-card">
              <ActionRow title={data.deletion.rowTitle} description={data.deletion.description}>
                <Button size="sm" variant="destructive" onClick={() => open("delete")}>
                  {data.deletion.action}
                </Button>
              </ActionRow>
            </div>
          </section>
        </div>

        <div className={cn("flex w-[320px] shrink-0 flex-col gap-6", staggerChildren)}>
          <SettingsSection
            title={
              <span className="flex items-center gap-2">
                <Sparkles aria-hidden className="size-4 text-muted-foreground" />
                {data.dependencies.title}
              </span>
            }
            footer={data.dependencies.footer}
          >
            {data.dependencies.items.map((d) => (
              <div key={d.id} className="flex h-8 items-center gap-2.5 rounded-md px-3 transition-colors duration-150 hover:bg-subtle">
                <Glyph icon={d.icon} />
                <span className="flex-1 truncate text-body text-ink">{d.label}</span>
                <span className="shrink-0 text-body text-muted-foreground tabular-nums">{d.value}</span>
              </div>
            ))}
          </SettingsSection>

          <SettingsSection
            title={
              <>
                Owner and admins<span className="ml-2 font-normal text-muted-foreground">{data.admins.length} people</span>
              </>
            }
          >
            {data.admins.map((a) => (
              <div key={a.id} className="flex h-9 items-center gap-2.5 rounded-md px-3 transition-colors duration-150 hover:bg-subtle">
                <Avatar name={a.name} size="md" />
                <span className="truncate text-body font-medium text-ink">{a.name}</span>
                <span className="flex-1 truncate text-body text-muted-foreground">{a.role}</span>
                {a.you ? <Badge>You</Badge> : <span className="shrink-0 text-small text-muted-foreground">{a.since}</span>}
              </div>
            ))}
          </SettingsSection>
        </div>
      </div>

      <FrameDialog
        open={dialog === "transfer"}
        onOpenChange={(o) => !o && setDialog(null)}
        container={container}
        focusOnOpen={userOpened}
        title={data.ownership.transfer.title}
        description={data.transferDialog.description}
        footer={
          <>
            <span className="flex-1" />
            <Button variant="ghost" onClick={() => setDialog(null)}>
              Cancel
            </Button>
            <Button variant="primary" disabled={!ack || !owner} loading={busy} onClick={() => owner && run(onTransfer?.(owner))}>
              {fill(data.transferDialog.submit, { first: owner ? firstName(owner.name) : "" })}
            </Button>
          </>
        }
      >
        <div className="flex flex-col gap-2">
          <div className="flex items-baseline justify-between">
            <p id={`${id}-owner`} className="text-body font-medium text-ink">
              {data.transferDialog.label}
            </p>
            <p className="text-small text-muted-foreground">{data.transferDialog.hint}</p>
          </div>
          <RadioGroup aria-labelledby={`${id}-owner`} value={newOwner} onValueChange={setNewOwner} className="gap-1">
            {admins.map((a) => (
              <label
                key={a.id}
                className={cn(
                  "flex cursor-pointer items-center gap-3 rounded-lg px-3 py-2.5 transition-[background-color,scale] duration-150 active:scale-[0.99] motion-reduce:transition-none",
                  newOwner === a.id ? "bg-subtle" : "hover:bg-subtle",
                )}
              >
                <RadioItem value={a.id} aria-label={a.name} />
                <Avatar name={a.name} size="lg" />
                <span className="flex min-w-0 flex-1 flex-col">
                  <span className="truncate text-body font-medium text-ink">{a.name}</span>
                  <span className="truncate text-small text-muted-foreground">{a.email}</span>
                </span>
                <span className="shrink-0 text-small text-muted-foreground">{a.role} {a.since.replace(/^Since/, "since")}</span>
              </label>
            ))}
          </RadioGroup>
        </div>
        <Checkbox label={data.transferDialog.acknowledge} checked={ack} onCheckedChange={(v) => setAck(v === true)} />
        <p className="text-small text-muted-foreground">{fill(data.transferDialog.note, { first: owner ? firstName(owner.name) : "" })}</p>
      </FrameDialog>

      <FrameDialog
        open={dialog === "delete"}
        onOpenChange={(o) => !o && setDialog(null)}
        container={container}
        focusOnOpen={userOpened}
        className="w-[520px]"
        title={data.deletion.rowTitle}
        description={data.deleteDialog.description}
        footer={
          <>
            <Button
              variant="ghost"
              onClick={() => {
                setDialog(null);
                setDone(0);
                setExporting(true);
                setLive(true);
                onExport?.();
              }}
            >
              {data.deleteDialog.exportFirst}
            </Button>
            <span className="flex-1" />
            <Button variant="ghost" onClick={() => setDialog(null)}>
              Cancel
            </Button>
            <Button variant="destructive" disabled={!matches} loading={busy} onClick={() => run(onDelete?.())}>
              {data.deleteDialog.submit}
            </Button>
          </>
        }
      >
        <div className="flex flex-col gap-1">
          <p className="text-small font-medium text-muted-foreground">{data.deleteDialog.impactTitle}</p>
          <ul className={cn("flex flex-col", staggerChildren)}>
            {data.deleteDialog.impacts.map((i) => (
              <li key={i.id} className="flex h-7 items-center gap-2.5 text-body">
                <Glyph icon={i.icon} />
                <span className="shrink-0 font-medium text-ink">{i.title}</span>
                <span className="truncate text-muted-foreground">{i.detail}</span>
              </li>
            ))}
          </ul>
        </div>
        <div className="flex items-start gap-2.5 rounded-lg bg-subtle px-3 py-2.5">
          <Sparkles aria-hidden className="mt-0.5 size-3.5 shrink-0 text-muted-foreground" />
          <p className="min-w-0 flex-1 text-body text-ink">{data.deleteDialog.agentCheck}</p>
          <Button size="sm" onClick={onReviewRuns}>
            {data.deleteDialog.agentAction}
          </Button>
        </div>
        <div className="flex flex-col gap-1.5">
          <label htmlFor={`${id}-confirm`} className="text-body font-medium text-ink">
            {data.deleteDialog.confirmLabel}
          </label>
          <Input id={`${id}-confirm`} value={typed} onChange={(e) => setTyped(e.target.value)} placeholder={data.workspace} autoComplete="off" spellCheck={false} />
          {matches && (
            <p className="flex items-center gap-1 text-small text-muted-foreground animate-in fade-in-0 slide-in-from-top-1 duration-200 motion-reduce:animate-none">
              <Check aria-hidden className={cn("size-3.5 text-success", popIn)} />
              {data.deleteDialog.confirmMatch}
            </p>
          )}
        </div>
      </FrameDialog>
    </>
  );
}

/* ------------------------------------------------------------------------------------------------
 * DangerZoneBlock
 * ----------------------------------------------------------------------------------------------*/

export type DangerZoneBlockView = "default" | "transfer" | "delete-confirm" | "export";

export type DangerZoneBlockProps = Omit<DangerZoneSectionProps, "dialog" | "exporting" | "container"> & {
  /** The Figma variant: the section, the transfer dialog, the delete dialog with its checks, or an export running */
  view?: DangerZoneBlockView;
  shell?: Partial<AppShellProps>;
};

/** The Danger zone block: SettingsLayout on Danger zone inside the AppShell, dialogs drawn inside the frame. */
export function DangerZoneBlock({ view = "default", data = defaultDangerZoneData, shell, ...section }: DangerZoneBlockProps) {
  const [frame, setFrame] = useState<HTMLDivElement | null>(null);
  const [current, setCurrent] = useState<string>("danger-zone");
  return (
    <div ref={setFrame} className="relative isolate h-full w-full">
      <AppShell active="settings" breadcrumb={settingsBreadcrumb(current)} {...shell}>
        {(active) =>
          active === "settings" ? (
            <SettingsLayout section={current} onSectionChange={setCurrent} header={current === "danger-zone" ? data.header : undefined}>
              {current === "danger-zone" ? (
                <DangerZoneSection
                  data={data}
                  container={frame}
                  dialog={view === "transfer" ? "transfer" : view === "delete-confirm" ? "delete" : null}
                  exporting={view === "export"}
                  {...section}
                />
              ) : (
                <div className="rounded-xl bg-tray p-1">
                  <div className="rounded-lg bg-surface p-10 text-center text-body text-muted-foreground shadow-card">This section has its own block.</div>
                </div>
              )}
            </SettingsLayout>
          ) : (
            <ShellPage id={active} />
          )
        }
      </AppShell>
    </div>
  );
}
