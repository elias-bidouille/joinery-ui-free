"use client";

import { useEffect, useState, type ReactNode } from "react";
import { Calendar, Check, CloudAlert, Lock, Plus, Search, SearchX } from "lucide-react";
import { cn } from "@/lib/utils";
import { Avatar } from "@/components/joinery/avatar/avatar";
import { Button } from "@/components/joinery/button/button";
import { EmptyState } from "@/components/joinery/empty-state/empty-state";
import { Input } from "@/components/joinery/input/input";
import { defaultEmptyStatesData, type EmptyListItem, type EmptyStateKind, type EmptyStatesData } from "./empty-states-data";

export * from "./empty-states-data";

const fill = (text: string, values: Record<string, string>) => text.replace(/\{(\w+)\}/g, (_, k: string) => values[k] ?? "");

/** Direct children arrive one after the other (40 ms apart, capped at 8). */
const staggerChildren =
  "*:animate-in *:fade-in-0 *:slide-in-from-bottom-1 *:duration-300 *:fill-mode-backwards motion-reduce:*:animate-none " +
  "[&>*:nth-child(2)]:[animation-delay:40ms] [&>*:nth-child(3)]:[animation-delay:80ms] [&>*:nth-child(4)]:[animation-delay:120ms] " +
  "[&>*:nth-child(5)]:[animation-delay:160ms] [&>*:nth-child(6)]:[animation-delay:200ms] [&>*:nth-child(7)]:[animation-delay:240ms] " +
  "[&>*:nth-child(n+8)]:[animation-delay:280ms]";

const icons: Record<EmptyStateKind, ReactNode> = {
  "first-run": <Calendar />,
  "no-results": <SearchX />,
  error: <CloudAlert />,
  "no-permission": <Lock />,
};

/** A row under the message: an icon tile or an avatar, two lines and one action */
export function EmptyListRow({ item, onAction }: { item: EmptyListItem; onAction?: (item: EmptyListItem) => void }) {
  return (
    <li className="flex h-12 items-center gap-2.5 rounded-md px-2 transition-colors duration-150 hover:bg-subtle">
      {item.person ? (
        <Avatar name={item.person} size="lg" className="size-7" />
      ) : (
        <span aria-hidden className="grid size-7 shrink-0 place-items-center rounded-md bg-subtle text-muted-foreground">
          <Calendar className="size-3.5" />
        </span>
      )}
      <div className="flex min-w-0 flex-1 flex-col">
        <span className="truncate text-body font-medium text-ink">{item.title}</span>
        <span className="truncate text-small text-muted-foreground">{item.meta}</span>
      </div>
      <Button size="sm" onClick={() => onAction?.(item)}>
        {item.actionLabel}
      </Button>
    </li>
  );
}

export type EmptyStatesBlockProps = {
  /** first-run, no-results, error or no-permission */
  kind?: EmptyStateKind;
  data?: EmptyStatesData;
  /** The main action of the state: New schedule, Clear search, Try again, Request access */
  onAction?: (kind: EmptyStateKind) => Promise<unknown> | void;
  /** A row action: Use template, Open, Ask */
  onItemAction?: (kind: EmptyStateKind, item: EmptyListItem) => void;
  /** A foot action, by label */
  onFooterAction?: (kind: EmptyStateKind, label: string) => void;
  onNew?: () => void;
  className?: string;
};

/** Four empty states of one list (Schedules): first run, no results, error and no permission, each with what to do next. */
export function EmptyStatesBlock({ kind: kindProp = "first-run", data = defaultEmptyStatesData, onAction, onItemAction, onFooterAction, onNew, className }: EmptyStatesBlockProps) {
  const [kind, setKind] = useState(kindProp);
  const [prev, setPrev] = useState(kindProp);
  if (prev !== kindProp) {
    setPrev(kindProp);
    setKind(kindProp);
  }
  const [query, setQuery] = useState(kindProp === "no-results" ? data.query : "");
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState<string | null>(null);
  const state = data.states[kind];
  const values = { query: query || data.query };

  useEffect(() => {
    if (!done) return;
    const t = setTimeout(() => setDone(null), 1500);
    return () => clearTimeout(t);
  }, [done]);

  const main = async () => {
    if (kind === "no-results") {
      setQuery("");
      setKind("first-run");
    }
    setBusy(true);
    try {
      await (onAction?.(kind) ?? new Promise((r) => setTimeout(r, 500)));
      if (kind === "no-permission") setDone(state.actionLabel);
    } finally {
      setBusy(false);
    }
  };

  return (
    <section className={"text-body " + cn("flex h-full w-full flex-col rounded-xl bg-tray p-1 text-ink", className)}>
      <header className="flex h-11 shrink-0 items-center gap-3 pr-1.5 pl-3.5">
        <h2 className="flex-1 text-title text-ink">{data.title}</h2>
        {kind === "no-results" && (
          <Input
            size="sm"
            icon={<Search />}
            value={query}
            placeholder={data.searchPlaceholder}
            aria-label={data.searchPlaceholder}
            onChange={(e) => setQuery(e.target.value)}
            className="w-56"
          />
        )}
        {kind !== "no-permission" && (
          <Button variant="primary" size="sm" icon={<Plus />} onClick={onNew}>
            {data.newLabel}
          </Button>
        )}
      </header>

      {/* Keyed on the state: switching states replays the message, then the list under it */}
      <div key={kind} className={cn("flex min-h-0 flex-1 flex-col gap-8 overflow-y-auto rounded-lg bg-surface pt-10 shadow-card", staggerChildren)}>
        <EmptyState
          framed={false}
          icon={icons[kind]}
          title={fill(state.title, values)}
          description={state.description}
          className="[&>div]:py-0 [&_p]:max-w-none"
          action={
            <Button
              size="sm"
              variant={kind === "no-permission" || kind === "error" ? "primary" : "secondary"}
              icon={kind === "first-run" ? <Plus /> : done ? <Check className="animate-in zoom-in-50 fade-in-0 duration-200 motion-reduce:animate-none" /> : undefined}
              loading={busy}
              disabled={!!done}
              onClick={main}
            >
              {done ? "Request sent" : state.actionLabel}
            </Button>
          }
        />

        <div className="mt-auto flex flex-col gap-0.5 border-t border-border p-3">
          <div className="flex items-center justify-between px-2 pt-0.5 pb-1.5">
            <span className="text-small font-medium text-muted-foreground">{state.section.label}</span>
            <span className="text-small text-placeholder">{state.section.aside}</span>
          </div>
          {state.items && (
            <ul className={cn("flex flex-col gap-0.5", staggerChildren)}>
              {state.items.map((item) => (
                <EmptyListRow key={item.id} item={item} onAction={(i) => onItemAction?.(kind, i)} />
              ))}
            </ul>
          )}
          {state.details && (
            <dl className={cn("flex flex-col", staggerChildren)}>
              {state.details.map((d) => (
                <div key={d.label} className="flex h-8 items-center gap-4 px-2">
                  <dt className="w-28 shrink-0 text-body text-muted-foreground">{d.label}</dt>
                  <dd className="min-w-0 flex-1 truncate text-body text-ink">{d.value}</dd>
                </div>
              ))}
            </dl>
          )}
        </div>
      </div>

      <footer className="flex min-h-8 shrink-0 items-center gap-1 pt-1.5 pr-1.5 pb-0.5 pl-3">
        <span key={kind} className="flex-1 text-small text-muted-foreground animate-in fade-in-0 duration-300 motion-reduce:animate-none">
          {state.footer}
        </span>
        {state.footerActions.map((label) => (
          <Button
            key={label}
            variant="ghost"
            size="sm"
            className="text-muted-foreground"
            onClick={() => {
              if (label === "Copy details" && state.details) navigator.clipboard?.writeText(state.details.map((d) => `${d.label}: ${d.value}`).join("\n")).catch(() => {});
              onFooterAction?.(kind, label);
            }}
          >
            {label}
          </Button>
        ))}
      </footer>
    </section>
  );
}
