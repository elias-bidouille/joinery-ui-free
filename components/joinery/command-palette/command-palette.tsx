"use client";

import { useEffect, useId, useMemo, useRef, useState, type KeyboardEvent, type ReactNode } from "react";
import { Dialog as DialogPrimitive } from "radix-ui";
import { AnimatePresence, LayoutGroup, MotionConfig, motion, type Transition } from "motion/react";
import { Search, SearchX, Sparkles } from "lucide-react";
import { cn } from "@/lib/utils";
import { AppShell, type AppShellProps } from "@/components/joinery/app-shell/app-shell";
import { MembersPage } from "@/components/joinery/app-shell/members-page";
import { Avatar } from "@/components/joinery/avatar/avatar";
import { Badge } from "@/components/joinery/badge/badge";
import { Button } from "@/components/joinery/button/button";
import { Kbd } from "@/components/joinery/kbd/kbd";
import { SegmentedControl } from "@/components/joinery/segmented-control/segmented-control";
import { defaultCommandPaletteData, type CommandPaletteData, type CommandPaletteGroup, type CommandPaletteItem, type CommandPaletteScope } from "./command-palette-data";

export * from "./command-palette-data";

// Motion, as in Command menu: the highlight glides between rows, filtered rows fade while the rest
// settle into place, the empty state springs in. Reduced motion keeps fades only.
const GLIDE: Transition = { type: "spring", stiffness: 700, damping: 46, mass: 0.5 };
const SETTLE: Transition = { type: "spring", stiffness: 520, damping: 40, mass: 0.6 };
const POP: Transition = { type: "spring", stiffness: 480, damping: 32, mass: 0.7 };

type Scope = CommandPaletteScope | "all";

const words = (q: string) => q.toLowerCase().split(/\s+/).filter(Boolean);
/** Start of a word: the string start, or after a space, a comma, a dash, an @ or a dot */
const wordStart = (text: string, w: string) => {
  const t = text.toLowerCase();
  for (let i = t.indexOf(w); i !== -1; i = t.indexOf(w, i + 1)) if (i === 0 || /[\s,\-@.]/.test(t[i - 1])) return i;
  return -1;
};

/** Every word of the query starts a word of the label, the meta or a keyword */
function matches(item: CommandPaletteItem, q: string) {
  const hay = [item.label, item.meta ?? "", ...(item.keywords ?? [])].join(" ");
  return words(q).every((w) => wordStart(hay, w) !== -1);
}

/** The text with the first word-start match of each query word in medium weight */
function Highlight({ text, query }: { text: string; query: string }) {
  const ranges = words(query)
    .map((w) => [wordStart(text, w), w.length] as const)
    .filter(([i]) => i !== -1)
    .sort((a, b) => a[0] - b[0]);
  if (!ranges.length) return <>{text}</>;
  const parts: ReactNode[] = [];
  let at = 0;
  ranges.forEach(([i, n], k) => {
    if (i < at) return;
    parts.push(text.slice(at, i), <mark key={k} className="bg-transparent font-semibold text-ink">{text.slice(i, i + n)}</mark>);
    at = i + n;
  });
  parts.push(text.slice(at));
  return <>{parts}</>;
}

/** The groups to show for a query and a scope. Recent comes first while the query is empty. */
export function filterPalette(data: CommandPaletteData, query: string, scope: Scope): CommandPaletteGroup[] {
  const q = query.trim();
  const groups = data.groups
    .filter((g) => scope === "all" || g.scope === scope)
    .map((g) => ({ ...g, items: g.items.filter((i) => matches(i, q)) }))
    .filter((g) => g.items.length);
  if (q || scope !== "all") return groups;
  const all = data.groups.flatMap((g) => g.items.map((i) => [g.scope, i] as const));
  const recent = data.recent.map((id) => all.find(([, i]) => i.id === id)).filter((x) => x !== undefined);
  if (!recent.length) return groups;
  const ids = new Set(recent.map(([, i]) => i.id));
  return [
    { scope: "pages", label: data.recentLabel, items: recent.map(([, i]) => i) },
    ...groups.map((g) => ({ ...g, items: g.items.filter((i) => !ids.has(i.id)) })).filter((g) => g.items.length),
  ];
}

/** A row: icon or avatar, label, muted meta, then a badge and the key sequence */
function PaletteRow({ item, query = "" }: { item: CommandPaletteItem; query?: string }) {
  return (
    <>
      {item.person ? <Avatar name={item.person} size="sm" className="-mx-0.5" /> : <span className="flex text-muted-foreground">{item.icon}</span>}
      <span className="flex min-w-0 flex-1 items-baseline gap-2">
        <span className="shrink-0 truncate text-ink">
          <Highlight text={item.label} query={query} />
        </span>
        {item.meta && (
          <span className="truncate text-muted-foreground">
            <Highlight text={item.meta} query={query} />
          </span>
        )}
      </span>
      {item.badge && <Badge tone={item.badge.tone}>{item.badge.label}</Badge>}
      {item.keys && (
        <span className="flex shrink-0 items-center gap-0.5" aria-label={`Shortcut ${item.keys.join(" ")}`}>
          {item.keys.map((k, i) => (
            <Kbd key={i}>{k}</Kbd>
          ))}
        </span>
      )}
    </>
  );
}

/* ------------------------------------------------------------------------------------------------
 * CommandPalette: the panel
 * ----------------------------------------------------------------------------------------------*/

export type CommandPaletteProps = {
  data?: CommandPaletteData;
  /** Query on mount */
  defaultQuery?: string;
  /** Scope on mount */
  defaultScope?: Scope;
  /** Enter or click on a row */
  onSelect?: (item: CommandPaletteItem) => void;
  /** Ask the Assistant from the empty state, with the query */
  onAsk?: (query: string) => void;
  /** Escape with an empty query */
  onClose?: () => void;
  autoFocus?: boolean;
  className?: string;
};

/** Global search over pages, people, records and actions: scopes, recent items, shortcuts, key hints and an empty state. */
export function CommandPalette({ data = defaultCommandPaletteData, defaultQuery = "", defaultScope = "all", onSelect, onAsk, onClose, autoFocus, className }: CommandPaletteProps) {
  const [query, setQuery] = useState(defaultQuery);
  const [scope, setScope] = useState<Scope>(defaultScope);
  const [active, setActive] = useState(0);
  const listId = useId();
  const listRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  const groups = useMemo(() => filterPalette(data, query, scope), [data, query, scope]);
  const flat = groups.flatMap((g) => g.items.map((item) => ({ group: g.label, item })));
  const current = Math.min(active, Math.max(flat.length - 1, 0));
  const activeEntry = flat[current];
  const rowId = (group: string, id: string) => `${listId}-${group}-${id}`.replace(/\s/g, "");

  useEffect(() => {
    if (!activeEntry) return;
    // Scroll the list only, never the page around it
    const list = listRef.current;
    const row = list?.querySelector<HTMLElement>(`#${CSS.escape(rowId(activeEntry.group, activeEntry.item.id))}`);
    if (list && row) {
      if (row.offsetTop < list.scrollTop) list.scrollTop = row.offsetTop - 28;
      else if (row.offsetTop + row.offsetHeight > list.scrollTop + list.clientHeight) list.scrollTop = row.offsetTop + row.offsetHeight - list.clientHeight + 4;
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeEntry?.group, activeEntry?.item.id]);

  const scopes = data.scopes.map((s) => s.value);
  const onKeyDown = (e: KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "ArrowDown" || e.key === "ArrowUp") {
      e.preventDefault();
      if (!flat.length) return;
      setActive((current + (e.key === "ArrowDown" ? 1 : -1) + flat.length) % flat.length);
    } else if (e.key === "Tab") {
      e.preventDefault();
      const i = scopes.indexOf(scope);
      setScope(scopes[(i + (e.shiftKey ? -1 : 1) + scopes.length) % scopes.length]);
      setActive(0);
    } else if (e.key === "Enter") {
      e.preventDefault();
      if (activeEntry) onSelect?.(activeEntry.item);
    } else if (e.key === "Escape") {
      if (query) {
        e.preventDefault();
        e.stopPropagation();
        setQuery("");
        setActive(0);
      } else onClose?.();
    }
  };

  return (
    <MotionConfig reducedMotion="user">
      <div className={cn("flex w-full max-w-[600px] flex-col rounded-xl border border-border-strong bg-tray p-1 shadow-popover", className)}>
        <div className="flex h-11 items-center gap-2.5 pr-2 pl-3">
          <Search aria-hidden className="size-4 shrink-0 text-muted-foreground" />
          <input
            ref={inputRef}
            role="combobox"
            aria-expanded
            aria-controls={listId}
            aria-activedescendant={activeEntry ? rowId(activeEntry.group, activeEntry.item.id) : undefined}
            aria-label={data.placeholder}
            autoFocus={autoFocus}
            value={query}
            placeholder={data.placeholder}
            onChange={(e) => {
              setQuery(e.target.value);
              setActive(0);
            }}
            onKeyDown={onKeyDown}
            className="h-full min-w-0 flex-1 bg-transparent text-body-lg text-ink outline-none placeholder:text-placeholder"
          />
          <Kbd>Esc</Kbd>
        </div>
        <div className="px-1 pb-1">
          <SegmentedControl
            aria-label="Search scope"
            value={scope}
            onValueChange={(v) => {
              setScope(v as Scope);
              setActive(0);
              inputRef.current?.focus();
            }}
            items={data.scopes.map((s) => ({ value: s.value, label: s.label }))}
          />
        </div>
        <div ref={listRef} id={listId} role="listbox" aria-label="Results" className="relative flex h-[360px] flex-col gap-px overflow-y-auto rounded-lg bg-surface p-1 shadow-card">
          <LayoutGroup id={listId}>
            {flat.length === 0 ? (
              <motion.div initial={{ opacity: 0, scale: 0.96, y: 4 }} animate={{ opacity: 1, scale: 1, y: 0 }} transition={POP} className="m-auto flex flex-col items-center gap-3 px-6 text-center">
                <motion.span
                  initial={{ rotate: -12, scale: 0.8 }}
                  animate={{ rotate: 0, scale: 1 }}
                  transition={{ type: "spring", stiffness: 380, damping: 12 }}
                  className="grid size-9 place-items-center rounded-lg bg-subtle text-muted-foreground"
                >
                  <SearchX className="size-4" />
                </motion.span>
                <div className="flex flex-col gap-0.5">
                  <p className="text-body font-medium text-ink">
                    {data.empty.title} &ldquo;{query}&rdquo;
                  </p>
                  <p className="text-small text-muted-foreground">{data.empty.description}</p>
                </div>
                <div className="flex gap-1.5">
                  <Button
                    size="sm"
                    onClick={() => {
                      setQuery("");
                      setScope("all");
                      inputRef.current?.focus();
                    }}
                  >
                    {data.empty.clearLabel}
                  </Button>
                  <Button size="sm" variant="ghost" icon={<Sparkles />} onClick={() => onAsk?.(query)}>
                    {data.empty.askLabel}
                  </Button>
                </div>
              </motion.div>
            ) : (
              <AnimatePresence initial={false} mode="popLayout">
                {groups.map((group) => (
                  <motion.div
                    layout="position"
                    key={group.label}
                    role="group"
                    aria-label={group.label}
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    exit={{ opacity: 0, transition: { duration: 0.12 } }}
                    transition={SETTLE}
                    className="flex flex-col gap-px"
                  >
                    <motion.p layout="position" transition={SETTLE} aria-hidden className="px-2.5 pt-2 pb-1 text-small font-medium text-muted-foreground">
                      {group.label}
                    </motion.p>
                    <AnimatePresence initial={false} mode="popLayout">
                      {group.items.map((item) => {
                        const i = flat.findIndex((f) => f.group === group.label && f.item.id === item.id);
                        const isActive = i === current;
                        return (
                          <motion.div
                            layout="position"
                            key={item.id}
                            initial={{ opacity: 0, y: 4 }}
                            animate={{ opacity: 1, y: 0 }}
                            exit={{ opacity: 0, scale: 0.97, transition: { duration: 0.12 } }}
                            transition={SETTLE}
                            id={rowId(group.label, item.id)}
                            role="option"
                            aria-selected={isActive}
                            onMouseMove={() => setActive(i)}
                            onMouseDown={(e) => e.preventDefault()}
                            onClick={() => onSelect?.(item)}
                            className="text-body relative isolate flex h-8 shrink-0 cursor-default items-center gap-[9px] rounded-sm px-2.5 select-none [&_svg]:size-4 [&_svg]:shrink-0"
                          >
                            {isActive && <motion.span layoutId="palette-glide" transition={GLIDE} aria-hidden className="absolute inset-0 -z-10 rounded-sm bg-subtle" />}
                            <PaletteRow item={item} query={query} />
                          </motion.div>
                        );
                      })}
                    </AnimatePresence>
                  </motion.div>
                ))}
              </AnimatePresence>
            )}
          </LayoutGroup>
        </div>
        <div className="flex h-9 items-center gap-4 px-2.5 pt-0.5 text-small text-muted-foreground">
          {(
            [
              [["↑", "↓"], data.hints.navigate],
              [["↵"], data.hints.open],
              [["Tab"], data.hints.scope],
            ] as const
          ).map(([keys, label]) => (
            <span key={label} className="flex items-center gap-1.5">
              <span className="flex gap-0.5">
                {keys.map((k) => (
                  <Kbd key={k}>{k}</Kbd>
                ))}
              </span>
              {label}
            </span>
          ))}
          <span className="ml-auto flex items-center gap-1.5">
            <span className="flex gap-0.5">
              <Kbd>⌘</Kbd>
              <Kbd>K</Kbd>
            </span>
            {data.hints.close}
          </span>
        </div>
      </div>
    </MotionConfig>
  );
}

/* ------------------------------------------------------------------------------------------------
 * CommandPaletteBlock: the palette over the app
 * ----------------------------------------------------------------------------------------------*/

export type CommandPaletteBlockProps = Omit<CommandPaletteProps, "onClose" | "autoFocus" | "className"> & {
  /** Open on mount. With onOpenChange it follows the prop. */
  open?: boolean;
  onOpenChange?: (open: boolean) => void;
  /** Toggle with mod+K on the window. Turn off when several blocks share a page. */
  hotkeys?: boolean;
  /** The page behind the palette. Defaults to the Members page. */
  children?: ReactNode;
  /** Props passed to the AppShell behind */
  shell?: Partial<AppShellProps>;
  className?: string;
};

/** The mod+K palette opened over the App shell: the app dims behind, Escape or a click outside closes it. */
export function CommandPaletteBlock({ open: openProp = true, onOpenChange, hotkeys = true, children, shell, className, onSelect, ...palette }: CommandPaletteBlockProps) {
  const [open, setOpenState] = useState(openProp);
  const [prev, setPrev] = useState(openProp);
  if (prev !== openProp) {
    setPrev(openProp);
    setOpenState(openProp);
  }
  const [root, setRoot] = useState<HTMLDivElement | null>(null);
  // Opened on mount: do not steal focus (or scroll the page) from what is around the block
  const [userOpened, setUserOpened] = useState(false);
  const setOpen = (v: boolean) => {
    if (v) setUserOpened(true);
    setOpenState(v);
    onOpenChange?.(v);
  };
  const latest = useRef({ open, setOpen });
  useEffect(() => {
    latest.current = { open, setOpen };
  });
  useEffect(() => {
    if (!hotkeys) return;
    const onKey = (e: globalThis.KeyboardEvent) => {
      if (e.key.toLowerCase() === "k" && (e.metaKey || e.ctrlKey)) {
        e.preventDefault();
        latest.current.setOpen(!latest.current.open);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [hotkeys]);

  return (
    <div
      ref={setRoot}
      className={cn("relative isolate h-full w-full overflow-hidden", className)}
      // The sidebar Search button opens this palette rather than the shell's own menu
      onClickCapture={(e) => {
        const target = e.target as HTMLElement;
        if (!open && target.closest('aside button[aria-haspopup="dialog"], aside button[aria-label="Search"]')) {
          e.preventDefault();
          e.stopPropagation();
          setOpen(true);
        }
      }}
    >
      <AppShell active="members" hotkeys={false} {...shell}>
        {children ?? <MembersPage />}
      </AppShell>
      <DialogPrimitive.Root open={open} onOpenChange={setOpen} modal={false}>
        <DialogPrimitive.Portal container={root}>
          <DialogPrimitive.Content
            aria-describedby={undefined}
            onOpenAutoFocus={(e) => {
              if (!userOpened) e.preventDefault();
            }}
            onEscapeKeyDown={(e) => {
              if ((e.target as HTMLInputElement | null)?.value) e.preventDefault();
            }}
            className="absolute inset-0 z-50 outline-none data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=closed]:duration-150 data-[state=open]:animate-in data-[state=open]:fade-in-0 data-[state=open]:duration-200 motion-reduce:animate-none"
          >
            <DialogPrimitive.Title className="sr-only">Search Northwind</DialogPrimitive.Title>
            <div aria-hidden onClick={() => setOpen(false)} className="absolute inset-0 bg-scrim" />
            <motion.div
              initial={{ opacity: 0, scale: 0.96, y: -8, filter: "blur(6px)" }}
              animate={{ opacity: 1, scale: 1, y: 0, filter: "blur(0px)" }}
              transition={POP}
              className="absolute top-[112px] left-1/2 w-[600px] max-w-[calc(100%-32px)] -translate-x-1/2"
            >
              <CommandPalette
                {...palette}
                autoFocus={userOpened}
                onClose={() => setOpen(false)}
                onSelect={(item) => {
                  onSelect?.(item);
                  setOpen(false);
                }}
              />
            </motion.div>
          </DialogPrimitive.Content>
        </DialogPrimitive.Portal>
      </DialogPrimitive.Root>
    </div>
  );
}

/** Re-exported for apps that render rows elsewhere (a search page) */
export { PaletteRow as CommandPaletteRow };
