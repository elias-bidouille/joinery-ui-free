"use client";

import { useEffect, useId, useMemo, useRef, useState, type KeyboardEvent, type ReactNode, type Ref } from "react";
import { Popover as PopoverPrimitive } from "radix-ui";
import { AnimatePresence, LayoutGroup, MotionConfig, motion, type Transition, type Variants } from "motion/react";
import { ChevronDown, Search, X } from "lucide-react";
import { cn } from "@/lib/utils";
import { controlClassName } from "@/components/joinery/input/input";
import { Popover, PopoverAnchor, PopoverTrigger } from "@/components/joinery/popover/popover";
import { selectContentClassName, selectItemClassName } from "@/components/joinery/select/select";

// Motion: the list springs out of the field like Select (scale, lift, a blur that clears), the
// highlight glides from row to row, checks draw themselves, filtered-out rows fade while the rest
// slide up. In multi mode a picked option pops into the field as a chip and a removed chip shrinks
// out while the others close the gap. The chevron turns on a spring. Reduced motion keeps fades.
const POP: Transition = { type: "spring", stiffness: 560, damping: 34, mass: 0.6 };
const GLIDE: Transition = { type: "spring", stiffness: 700, damping: 46, mass: 0.5 };
const SETTLE: Transition = { type: "spring", stiffness: 520, damping: 40, mass: 0.6 };
const TURN: Transition = { type: "spring", stiffness: 520, damping: 30, mass: 0.6 };
const QUICK: Transition = { duration: 0.12, ease: "easeOut" };

const list: Variants = {
  closed: { opacity: 0, scale: 0.95, y: -4, filter: "blur(4px)" },
  open: { opacity: 1, scale: 1, y: 0, filter: "blur(0px)", transition: POP },
};

const EXIT =
  "data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=closed]:zoom-out-[0.97] data-[state=closed]:duration-100 motion-reduce:data-[state=closed]:animate-none";

export type ComboboxOption = {
  value: string;
  label: string;
  /** Muted text after the label, e.g. a plan or an email */
  description?: string;
  /** Leading icon or avatar */
  icon?: ReactNode;
  /** Extra words that match the search */
  keywords?: string[];
  disabled?: boolean;
};

type Shared = {
  /** The choices, in order */
  options: ComboboxOption[];
  /** Text shown while nothing is selected */
  placeholder?: string;
  /** Placeholder of the search field in the list */
  searchPlaceholder?: string;
  /** Shown when nothing matches; the query is appended */
  emptyText?: string;
  /** Height: 28 or 32 px (single); the multi field grows with its chips */
  size?: "sm" | "md";
  /** Error look: red edge. Also set by aria-invalid (Field does it). */
  invalid?: boolean;
  disabled?: boolean;
  open?: boolean;
  defaultOpen?: boolean;
  onOpenChange?: (open: boolean) => void;
  /** Id of the field, so a Field label points at it */
  id?: string;
  "aria-label"?: string;
  "aria-invalid"?: boolean;
  "aria-describedby"?: string;
  /** Class of the field */
  className?: string;
};

export type ComboboxProps = Shared &
  (
    | {
        multiple?: false;
        value?: string;
        defaultValue?: string;
        onValueChange?: (value: string) => void;
      }
    | {
        /** Several values, shown as chips in the field */
        multiple: true;
        value?: string[];
        defaultValue?: string[];
        onValueChange?: (value: string[]) => void;
      }
  );

function matches(o: ComboboxOption, q: string) {
  if (!q) return true;
  const hay = [o.label, o.description ?? "", ...(o.keywords ?? [])].join(" ").toLowerCase();
  return q
    .toLowerCase()
    .split(/\s+/)
    .filter(Boolean)
    .every((w) => hay.includes(w));
}

function DrawnCheck() {
  return (
    <svg viewBox="0 0 16 16" fill="none" className="size-4 shrink-0 text-ink" aria-hidden>
      <motion.path
        d="M3.5 8.5l3 3 6-7"
        stroke="currentColor"
        strokeWidth={1.6}
        strokeLinecap="round"
        strokeLinejoin="round"
        initial={{ pathLength: 0 }}
        animate={{ pathLength: 1 }}
        transition={{ type: "spring", stiffness: 300, damping: 26 }}
      />
    </svg>
  );
}

const toList = (v: string | string[] | undefined) => (v === undefined ? [] : Array.isArray(v) ? v : v ? [v] : []);

/** A select you can type into: one option, or several as chips. Built on Popover. */
export function Combobox(props: ComboboxProps) {
  const {
    options,
    placeholder = props.multiple ? "Add people" : "Select an option",
    searchPlaceholder = "Search",
    emptyText = "No results for",
    size = "md",
    invalid,
    disabled,
    open,
    defaultOpen = false,
    onOpenChange,
    id,
    className,
    "aria-label": ariaLabel,
    "aria-invalid": ariaInvalid,
    "aria-describedby": ariaDescribedBy,
  } = props;
  const multiple = props.multiple === true;
  const isInvalid = invalid ?? ariaInvalid === true;

  const [own, setOwn] = useState<string[]>(toList(props.defaultValue));
  const selected = props.value !== undefined ? toList(props.value) : own;
  const [innerOpen, setInnerOpen] = useState(defaultOpen);
  const isOpen = open ?? innerOpen;
  const [query, setQuery] = useState("");
  const [active, setActive] = useState(() => (props.multiple ? 0 : Math.max(options.findIndex((o) => o.value === selected[0]), 0)));

  const uid = useId();
  const listId = `${uid}-list`;
  const listRef = useRef<HTMLDivElement>(null);
  const fieldRef = useRef<HTMLElement>(null);
  // true once the user opens the list; a list open on first paint (previews) keeps focus where it is
  const userOpened = useRef(false);
  // true when the list closes because the user clicked or tabbed elsewhere: focus stays there
  const leftOutside = useRef(false);

  const filtered = useMemo(() => options.filter((o) => matches(o, query)), [options, query]);
  const current = Math.min(active, Math.max(filtered.length - 1, 0));
  const activeOption = filtered[current];

  function setOpen(next: boolean) {
    setInnerOpen(next);
    onOpenChange?.(next);
    if (next) {
      userOpened.current = true;
      leftOutside.current = false;
      setQuery("");
      // start on the selected option in single mode
      const i = multiple ? 0 : options.findIndex((o) => o.value === selected[0]);
      setActive(Math.max(i, 0));
    }
  }

  function commit(next: string[]) {
    setOwn(next);
    if (props.multiple) props.onValueChange?.(next);
    else props.onValueChange?.(next[0] ?? "");
  }

  function pick(o: ComboboxOption) {
    if (o.disabled) return;
    if (multiple) {
      commit(selected.includes(o.value) ? selected.filter((v) => v !== o.value) : [...selected, o.value]);
    } else {
      commit([o.value]);
      setOpen(false);
    }
  }

  function remove(value: string) {
    commit(selected.filter((v) => v !== value));
  }

  useEffect(() => {
    if (!activeOption) return;
    // scroll the list only, never the page around it
    const el = listRef.current;
    const row = el?.querySelector<HTMLElement>(`[data-value="${CSS.escape(activeOption.value)}"]`);
    if (el && row) {
      if (row.offsetTop < el.scrollTop) el.scrollTop = row.offsetTop - 4;
      else if (row.offsetTop + row.offsetHeight > el.scrollTop + el.clientHeight) el.scrollTop = row.offsetTop + row.offsetHeight - el.clientHeight + 4;
    }
  }, [activeOption]);

  function move(step: number) {
    if (!filtered.length) return;
    let i = current;
    for (let n = 0; n < filtered.length; n++) {
      i = (i + step + filtered.length) % filtered.length;
      if (!filtered[i].disabled) break;
    }
    setActive(i);
  }

  function onSearchKeyDown(e: KeyboardEvent<HTMLInputElement>) {
    if (e.key === "ArrowDown" || e.key === "ArrowUp") {
      e.preventDefault();
      move(e.key === "ArrowDown" ? 1 : -1);
    } else if (e.key === "Home" || e.key === "End") {
      e.preventDefault();
      setActive(e.key === "Home" ? 0 : filtered.length - 1);
    } else if (e.key === "Enter") {
      e.preventDefault();
      if (activeOption) pick(activeOption);
    } else if (e.key === "Escape" && query) {
      e.preventDefault();
      e.stopPropagation();
      setQuery("");
      setActive(0);
    } else if (e.key === "Backspace" && multiple && !query && selected.length) {
      remove(selected[selected.length - 1]);
    }
  }

  const byValue = (v: string) => options.find((o) => o.value === v);
  const single = !multiple ? byValue(selected[0] ?? "") : undefined;

  const chevron = (
    <motion.span aria-hidden animate={{ rotate: isOpen ? 180 : 0 }} transition={TURN} className="ml-auto flex shrink-0 self-center">
      <ChevronDown className="size-4 text-muted-foreground" />
    </motion.span>
  );

  const fieldProps = {
    id,
    "data-slot": "combobox",
    "data-invalid": isInvalid,
    "data-disabled": !!disabled,
    "aria-invalid": isInvalid || undefined,
    "aria-describedby": ariaDescribedBy,
    "aria-label": ariaLabel,
    "aria-haspopup": "listbox" as const,
  };

  return (
    <MotionConfig reducedMotion="user">
      <Popover open={isOpen} onOpenChange={setOpen}>
        {multiple ? (
          <PopoverAnchor asChild>
            <div
              {...fieldProps}
              ref={fieldRef as Ref<HTMLDivElement>}
              role="combobox"
              aria-expanded={isOpen}
              aria-controls={listId}
              tabIndex={disabled ? -1 : 0}
              onClick={() => !disabled && setOpen(!isOpen)}
              onKeyDown={(e) => {
                if (disabled) return;
                if (e.key === "Enter" || e.key === " " || e.key === "ArrowDown") {
                  e.preventDefault();
                  setOpen(true);
                } else if (e.key === "Backspace" && selected.length) {
                  e.preventDefault();
                  remove(selected[selected.length - 1]);
                }
              }}
              className={
                "text-body " +
                cn(
                  controlClassName,
                  "flex min-h-8 w-full cursor-pointer flex-wrap items-center gap-1 py-1 pr-2.5 pl-1",
                  selected.length === 0 && "pl-2.5",
                  disabled && "pointer-events-none",
                  className,
                )
              }
            >
              <AnimatePresence initial={false} mode="popLayout">
                {selected.map((v) => {
                  const o = byValue(v);
                  return (
                    <motion.span
                      key={v}
                      layout="position"
                      initial={{ opacity: 0, scale: 0.8, filter: "blur(4px)" }}
                      animate={{ opacity: 1, scale: 1, filter: "blur(0px)" }}
                      exit={{ opacity: 0, scale: 0.8, filter: "blur(2px)", transition: QUICK }}
                      transition={{ ...POP, layout: SETTLE }}
                      className="text-body inline-flex h-5.5 max-w-full items-center gap-1 rounded-sm bg-subtle pr-1 pl-2 text-ink"
                    >
                      <span className="truncate">{o?.label ?? v}</span>
                      <button
                        type="button"
                        tabIndex={-1}
                        aria-label={`Remove ${o?.label ?? v}`}
                        onClick={(e) => {
                          e.stopPropagation();
                          remove(v);
                        }}
                        className="grid size-4 shrink-0 place-items-center rounded-xs text-muted-foreground outline-none transition-[background-color,color,scale] duration-150 hover:bg-subtle hover:text-ink active:scale-[0.85] motion-reduce:transition-none"
                      >
                        <X className="size-3" />
                      </button>
                    </motion.span>
                  );
                })}
              </AnimatePresence>
              {selected.length === 0 ? <span className="truncate text-placeholder">{placeholder}</span> : null}
              {chevron}
            </div>
          </PopoverAnchor>
        ) : (
          <PopoverTrigger asChild>
            <button
              {...fieldProps}
              ref={fieldRef as Ref<HTMLButtonElement>}
              type="button"
              role="combobox"
              aria-expanded={isOpen}
              aria-controls={listId}
              disabled={disabled}
              className={
                "text-body " +
                cn(
                  controlClassName,
                  "flex w-full items-center gap-2 px-2.5 text-left disabled:cursor-not-allowed disabled:bg-subtle disabled:text-muted-foreground disabled:shadow-none [&_svg]:shrink-0",
                  size === "sm" ? "h-7" : "h-8",
                  className,
                )
              }
            >
              {single?.icon}
              <span className={cn("min-w-0 flex-1 truncate", !single && "text-placeholder")}>{single?.label ?? placeholder}</span>
              {chevron}
            </button>
          </PopoverTrigger>
        )}
        <PopoverPrimitive.Portal>
          <PopoverPrimitive.Content
            sideOffset={4}
            align="start"
            asChild
            onOpenAutoFocus={(e) => {
              if (!userOpened.current) e.preventDefault();
            }}
            onInteractOutside={(e) => {
              // the field toggles the list itself
              if (fieldRef.current?.contains(e.target as Node)) e.preventDefault();
              else leftOutside.current = true;
            }}
            onCloseAutoFocus={(e) => {
              e.preventDefault();
              // back to the field after Escape or a pick, never away from another control the user went to
              if (!leftOutside.current) fieldRef.current?.focus({ preventScroll: true });
              leftOutside.current = false;
            }}
          >
            <motion.div
              variants={list}
              initial="closed"
              animate="open"
              className={cn(
                selectContentClassName,
                "w-(--radix-popover-trigger-width) min-w-56 origin-(--radix-popover-content-transform-origin) gap-0 p-0 will-change-transform",
                EXIT,
              )}
            >
              <div className="flex h-9 shrink-0 items-center gap-2 border-b border-border px-2.5">
                <Search aria-hidden className="size-4 shrink-0 text-muted-foreground" />
                <input
                  role="combobox"
                  aria-expanded
                  aria-controls={listId}
                  aria-autocomplete="list"
                  aria-activedescendant={activeOption ? `${listId}-${activeOption.value}` : undefined}
                  aria-label={searchPlaceholder}
                  value={query}
                  placeholder={searchPlaceholder}
                  onChange={(e) => {
                    setQuery(e.target.value);
                    setActive(0);
                  }}
                  onKeyDown={onSearchKeyDown}
                  className="text-body h-full min-w-0 flex-1 bg-transparent text-ink outline-none placeholder:text-placeholder"
                />
              </div>
              <div
                ref={listRef}
                id={listId}
                role="listbox"
                aria-multiselectable={multiple || undefined}
                className="relative flex max-h-64 flex-col gap-px overflow-y-auto p-1"
              >
                {filtered.length === 0 ? (
                  <motion.p
                    initial={{ opacity: 0, y: 4 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={SETTLE}
                    className="text-body px-2.5 py-6 text-center text-muted-foreground"
                  >
                    {emptyText} &ldquo;{query}&rdquo;
                  </motion.p>
                ) : (
                  <LayoutGroup id={uid}>
                    <AnimatePresence initial={false} mode="popLayout">
                      {filtered.map((o, i) => {
                        const isActive = i === current;
                        const isSelected = selected.includes(o.value);
                        return (
                          <motion.div
                            key={o.value}
                            layout="position"
                            initial={{ opacity: 0, y: 4 }}
                            animate={{ opacity: o.disabled ? 0.5 : 1, y: 0 }}
                            exit={{ opacity: 0, scale: 0.97, transition: QUICK }}
                            transition={SETTLE}
                            id={`${listId}-${o.value}`}
                            data-value={o.value}
                            role="option"
                            aria-selected={isSelected}
                            aria-disabled={o.disabled || undefined}
                            data-highlighted={isActive ? "" : undefined}
                            data-state={isSelected ? "checked" : "unchecked"}
                            data-disabled={o.disabled ? "" : undefined}
                            onMouseMove={() => !o.disabled && setActive(i)}
                            onMouseDown={(e) => e.preventDefault()}
                            onClick={() => pick(o)}
                            className={"text-body " + cn(selectItemClassName, "isolate data-highlighted:bg-transparent [&_svg]:size-4 [&_svg]:shrink-0 [&>svg]:text-muted-foreground")}
                          >
                            {isActive ? (
                              <motion.span layoutId="combobox-glide" transition={GLIDE} aria-hidden className="absolute inset-0 -z-10 rounded-sm bg-subtle" />
                            ) : null}
                            {o.icon}
                            <span className="min-w-0 truncate">{o.label}</span>
                            {o.description ? <span className="min-w-0 flex-1 truncate font-normal text-placeholder">{o.description}</span> : <span className="flex-1" />}
                            <span className="flex size-4 shrink-0">{isSelected ? <DrawnCheck /> : null}</span>
                          </motion.div>
                        );
                      })}
                    </AnimatePresence>
                  </LayoutGroup>
                )}
              </div>
            </motion.div>
          </PopoverPrimitive.Content>
        </PopoverPrimitive.Portal>
      </Popover>
    </MotionConfig>
  );
}
