"use client";

import { useEffect, useId, useMemo, useRef, useState, type ReactNode } from "react";
import { Dialog as DialogPrimitive } from "radix-ui";
import { AnimatePresence, LayoutGroup, MotionConfig, motion, type Transition } from "motion/react";
import { ArrowRight, Plus, Search, SearchX, User } from "lucide-react";
import { cn } from "@/lib/utils";
import { Kbd } from "@/components/joinery/kbd/kbd";

export type CommandItem = {
  id: string;
  label: string;
  /** Leading icon (lucide) */
  icon?: ReactNode;
  /** Single-key shortcut shown on the right */
  shortcut?: string;
  /** Extra words that match the search, e.g. synonyms */
  keywords?: string[];
};

export type CommandGroup = {
  label: string;
  items: CommandItem[];
};

export type CommandMenuProps = {
  /** Groups of commands, in order */
  groups?: CommandGroup[];
  placeholder?: string;
  /** Footer with the keyboard hints */
  showHints?: boolean;
  /** Text in the empty state; the query is appended */
  emptyText?: string;
  /** Called on Enter or click */
  onSelect?: (item: CommandItem) => void;
  /** Called on Escape with an empty query (the dialog closes) */
  onClose?: () => void;
  autoFocus?: boolean;
  className?: string;
};

export const defaultCommandGroups: CommandGroup[] = [
  {
    label: "Suggestions",
    items: [
      { id: "create-project", label: "Create project", icon: <Plus />, shortcut: "C", keywords: ["new"] },
      { id: "invite-members", label: "Invite members", icon: <User />, shortcut: "I", keywords: ["team", "seat"] },
      { id: "search-docs", label: "Search docs", icon: <Search />, shortcut: "/", keywords: ["help"] },
    ],
  },
  {
    label: "Go to",
    items: [
      { id: "settings", label: "Settings", icon: <ArrowRight /> },
      { id: "billing", label: "Billing", icon: <ArrowRight />, keywords: ["plan", "invoice"] },
      { id: "team", label: "Team", icon: <ArrowRight />, keywords: ["members"] },
    ],
  },
];

// Motion: the highlight glides between rows, filtered-out rows fade away while the rest slide
// up into place, the empty state springs in, the dialog pops with a blur that clears. The words you
// type are picked out in ink inside each label.
const GLIDE: Transition = { type: "spring", stiffness: 700, damping: 46, mass: 0.5 };
const SETTLE: Transition = { type: "spring", stiffness: 520, damping: 40, mass: 0.6 };
const POP: Transition = { type: "spring", stiffness: 480, damping: 32, mass: 0.7 };

function matches(item: CommandItem, q: string) {
  if (!q) return true;
  const hay = [item.label, ...(item.keywords ?? [])].join(" ").toLowerCase();
  return q
    .toLowerCase()
    .split(/\s+/)
    .filter(Boolean)
    .every((w) => hay.includes(w));
}

/** The label with the typed words picked out in ink, so you see why each row matched. */
function Highlighted({ text, query }: { text: string; query: string }) {
  const words = query.toLowerCase().split(/\s+/).filter(Boolean);
  if (!words.length) return <>{text}</>;
  const lower = text.toLowerCase();
  // Mark every character covered by a typed word, then group runs of marked and plain text
  const marked = new Array<boolean>(text.length).fill(false);
  for (const w of words) {
    for (let at = lower.indexOf(w); at !== -1; at = lower.indexOf(w, at + w.length)) marked.fill(true, at, at + w.length);
  }
  const runs: { text: string; hit: boolean }[] = [];
  for (let i = 0; i < text.length; i++) {
    const last = runs[runs.length - 1];
    if (last && last.hit === marked[i]) last.text += text[i];
    else runs.push({ text: text[i], hit: marked[i] });
  }
  return (
    <>
      {runs.map((r, i) =>
        r.hit ? (
          <span key={i} className="font-medium text-ink">
            {r.text}
          </span>
        ) : (
          r.text
        ),
      )}
    </>
  );
}

/** The panel: search, grouped commands, arrows and Enter. Use CommandMenuDialog for the mod+K overlay. */
export function CommandMenu({
  groups = defaultCommandGroups,
  placeholder = "Type a command or search",
  showHints = true,
  emptyText = "No commands match",
  onSelect,
  onClose,
  autoFocus = false,
  className,
}: CommandMenuProps) {
  const [query, setQuery] = useState("");
  const [active, setActive] = useState(0);
  const listId = useId();
  const listRef = useRef<HTMLDivElement>(null);

  const filtered = useMemo(
    () => groups.map((g) => ({ ...g, items: g.items.filter((i) => matches(i, query)) })).filter((g) => g.items.length > 0),
    [groups, query],
  );
  const flat = filtered.flatMap((g) => g.items);
  const current = Math.min(active, Math.max(flat.length - 1, 0));
  const activeItem = flat[current];

  useEffect(() => {
    if (!activeItem) return;
    // Scroll the list only, never the page around it.
    const list = listRef.current;
    const row = list?.querySelector<HTMLElement>(`[data-id="${CSS.escape(activeItem.id)}"]`);
    if (list && row) {
      if (row.offsetTop < list.scrollTop) list.scrollTop = row.offsetTop;
      else if (row.offsetTop + row.offsetHeight > list.scrollTop + list.clientHeight) list.scrollTop = row.offsetTop + row.offsetHeight - list.clientHeight;
    }
  }, [activeItem]);

  const onKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "ArrowDown" || e.key === "ArrowUp") {
      e.preventDefault();
      if (!flat.length) return;
      const step = e.key === "ArrowDown" ? 1 : -1;
      setActive((current + step + flat.length) % flat.length);
    } else if (e.key === "Home") {
      e.preventDefault();
      setActive(0);
    } else if (e.key === "End") {
      e.preventDefault();
      setActive(flat.length - 1);
    } else if (e.key === "Enter") {
      e.preventDefault();
      if (activeItem) onSelect?.(activeItem);
    } else if (e.key === "Escape") {
      if (query) {
        e.preventDefault();
        e.stopPropagation();
        setQuery("");
        setActive(0);
      } else {
        onClose?.();
      }
    }
  };


  return (
    <MotionConfig reducedMotion="user">
      <div className={cn("flex w-full max-w-[480px] flex-col rounded-xl border border-border-strong bg-tray p-1 shadow-popover", className)}>
        <div className="flex h-10 items-center gap-2.5 pr-2 pl-2.5">
          <Search aria-hidden className="size-4 shrink-0 text-muted-foreground" />
          <input
            role="combobox"
            aria-expanded
            aria-controls={listId}
            aria-activedescendant={activeItem ? `${listId}-${activeItem.id}` : undefined}
            aria-label="Search commands"
            autoFocus={autoFocus}
            value={query}
            placeholder={placeholder}
            onChange={(e) => {
              setQuery(e.target.value);
              setActive(0);
            }}
            onKeyDown={onKeyDown}
            className="h-full min-w-0 flex-1 bg-transparent text-body text-ink outline-none placeholder:text-placeholder"
          />
          <Kbd>Esc</Kbd>
        </div>
        <div
          ref={listRef}
          id={listId}
          role="listbox"
          aria-label="Commands"
          className="flex max-h-80 flex-col gap-px overflow-y-auto rounded-lg bg-surface p-1 shadow-card"
        >
          <LayoutGroup id={listId}>
            {filtered.length === 0 ? (
              <motion.div
                initial={{ opacity: 0, scale: 0.96, y: 4 }}
                animate={{ opacity: 1, scale: 1, y: 0 }}
                transition={POP}
                className="flex flex-col items-center gap-3 px-6 py-10 text-center"
              >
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
                    {emptyText} &ldquo;{query}&rdquo;
                  </p>
                  <p className="text-small text-muted-foreground">Try another word, or press Esc to clear.</p>
                </div>
              </motion.div>
            ) : (
              <AnimatePresence initial={false} mode="popLayout">
                {filtered.map((group) => (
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
                    <motion.p layout="position" transition={SETTLE} aria-hidden className="px-2.5 pt-1.5 pb-1 text-small font-medium text-muted-foreground">
                      {group.label}
                    </motion.p>
                    <AnimatePresence initial={false} mode="popLayout">
                      {group.items.map((item) => {
                        const i = flat.indexOf(item);
                        const isActive = i === current;
                        return (
                          <motion.div
                            layout="position"
                            initial={{ opacity: 0, y: 4 }}
                            animate={{ opacity: 1, y: 0 }}
                            exit={{ opacity: 0, scale: 0.97, transition: { duration: 0.12 } }}
                            transition={SETTLE}
                            key={item.id}
                            id={`${listId}-${item.id}`}
                            data-id={item.id}
                            role="option"
                            aria-selected={isActive}
                            onMouseMove={() => setActive(i)}
                            onMouseDown={(e) => e.preventDefault()}
                            onClick={() => onSelect?.(item)}
                            className={
                              "text-body " +
                              cn(
                                "relative isolate flex h-8 cursor-default items-center gap-[9px] rounded-sm px-2.5 text-muted-foreground select-none transition-colors duration-150 [&_svg]:size-4 [&_svg]:shrink-0",
                                isActive && "text-ink",
                              )
                            }
                          >
                            {isActive && (
                              <motion.span layoutId="command-glide" transition={GLIDE} aria-hidden className="absolute inset-0 -z-10 rounded-sm bg-subtle" />
                            )}
                            {item.icon}
                            <span className="min-w-0 flex-1 truncate">
                              <Highlighted text={item.label} query={query} />
                            </span>
                            {item.shortcut && <span className="text-small text-placeholder">{item.shortcut}</span>}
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
        {showHints && (
          <div className="flex h-8 items-center gap-4 px-2 pt-0.5 text-small text-muted-foreground">
            <span className="flex items-center gap-1.5">
              <Kbd>↑↓</Kbd>
              Navigate
            </span>
            <span className="flex items-center gap-1.5">
              <Kbd>↵</Kbd>
              Open
            </span>
            <span className="flex items-center gap-1.5">
              <Kbd>Esc</Kbd>
              Close
            </span>
          </div>
        )}
      </div>
    </MotionConfig>
  );
}

export type CommandMenuDialogProps = CommandMenuProps & {
  open?: boolean;
  defaultOpen?: boolean;
  onOpenChange?: (open: boolean) => void;
  /** Toggle with mod+K (Cmd on Mac, Ctrl elsewhere). Default true. */
  hotkey?: boolean;
  /** Optional trigger, e.g. a search button */
  children?: ReactNode;
};

/** The command menu in a centered overlay, opened with mod+K. Selecting a command closes it. */
export function CommandMenuDialog({ open: openProp, defaultOpen = false, onOpenChange, hotkey = true, children, onSelect, ...menu }: CommandMenuDialogProps) {
  const [uncontrolled, setUncontrolled] = useState(defaultOpen);
  const open = openProp ?? uncontrolled;
  const setOpen = (o: boolean) => {
    if (openProp === undefined) setUncontrolled(o);
    onOpenChange?.(o);
  };
  const setOpenRef = useRef(setOpen);
  useEffect(() => {
    setOpenRef.current = setOpen;
  });

  useEffect(() => {
    if (!hotkey) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key.toLowerCase() === "k" && (e.metaKey || e.ctrlKey)) {
        e.preventDefault();
        setOpenRef.current(!open);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [hotkey, open]);

  return (
    <DialogPrimitive.Root open={open} onOpenChange={setOpen}>
      {children ? <DialogPrimitive.Trigger asChild>{children}</DialogPrimitive.Trigger> : null}
      <DialogPrimitive.Portal>
        <DialogPrimitive.Overlay className="fixed inset-0 z-50 bg-scrim duration-200 ease-out data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=closed]:duration-150 data-[state=open]:animate-in data-[state=open]:fade-in-0 motion-reduce:animate-none" />
        <DialogPrimitive.Content
          aria-describedby={undefined}
          className={cn(
            "fixed top-[20%] left-1/2 z-50 w-[calc(100%-2rem)] max-w-[480px] -translate-x-1/2 outline-none",
            "data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=closed]:zoom-out-[0.97] data-[state=closed]:duration-100 motion-reduce:animate-none",
          )}
        >
          <motion.div
            initial={{ opacity: 0, scale: 0.95, y: -8, filter: "blur(6px)" }}
            animate={{ opacity: 1, scale: 1, y: 0, filter: "blur(0px)" }}
            transition={POP}
          >
            <DialogPrimitive.Title className="sr-only">Command menu</DialogPrimitive.Title>
            <CommandMenu
              autoFocus
              {...menu}
              onSelect={(item) => {
                onSelect?.(item);
                setOpen(false);
              }}
            />
          </motion.div>
        </DialogPrimitive.Content>
      </DialogPrimitive.Portal>
    </DialogPrimitive.Root>
  );
}
