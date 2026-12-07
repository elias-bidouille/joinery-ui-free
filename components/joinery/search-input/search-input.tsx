"use client";

import { useEffect, useRef, useState, type ComponentProps, type KeyboardEvent } from "react";
import { AnimatePresence, MotionConfig, motion, type Transition } from "motion/react";
import { Search, X } from "lucide-react";
import { cn } from "@/lib/utils";
import { controlClassName, type InputSize } from "@/components/joinery/input/input";
import { Kbd } from "@/components/joinery/kbd/kbd";
import { Spinner } from "@/components/joinery/spinner/spinner";

// Motion: the box is Input's (focus outline drawn in by CSS). On the right, the shortcut hint and
// the clear button trade places: the Kbd fades out as the first letter lands and the clear button
// pops in with a blur; emptying the field brings the hint back. While loading, the search icon
// turns into a spinner the same way. Reduced motion keeps fades only.
const POP: Transition = { type: "spring", stiffness: 560, damping: 32, mass: 0.6 };
const QUICK: Transition = { duration: 0.12, ease: "easeOut" };
const swap = {
  initial: { opacity: 0, scale: 0.6, filter: "blur(2px)" },
  animate: { opacity: 1, scale: 1, filter: "blur(0px)" },
  exit: { opacity: 0, scale: 0.6, filter: "blur(2px)", transition: QUICK },
  transition: POP,
};

export type SearchInputProps = Omit<ComponentProps<"input">, "size" | "type" | "value" | "defaultValue"> & {
  value?: string;
  defaultValue?: string;
  onValueChange?: (value: string) => void;
  /** Called with the query on Enter */
  onSearch?: (value: string) => void;
  /** Hint shown on the right while the field is empty, e.g. "⌘K" or "/". Pass null for none. */
  shortcut?: string | null;
  /** Pressing the shortcut anywhere on the page focuses the field ("⌘K" listens for Cmd or Ctrl + K) */
  bindShortcut?: boolean;
  /** Spinner in place of the search icon, while results load */
  loading?: boolean;
  /** Height: 28 or 32 px, the same as Input */
  size?: InputSize;
  /** Class of the inner <input>; `className` styles the outer box */
  inputClassName?: string;
};

const heights: Record<InputSize, string> = { sm: "h-7", md: "h-8" };

/** True when a keydown matches a hint such as "⌘K", "Ctrl K" or "/" */
function matches(e: globalThis.KeyboardEvent, hint: string) {
  const mod = /⌘|ctrl|cmd/i.test(hint);
  const key = hint.replace(/⌘|ctrl|cmd|\+|\s/gi, "").toLowerCase();
  if (!key || e.key.toLowerCase() !== key) return false;
  return mod ? e.metaKey || e.ctrlKey : !e.metaKey && !e.ctrlKey && !e.altKey;
}

/** A search field: a search icon, a shortcut hint while empty, a clear button once filled and a loading state. */
export function SearchInput({
  value: valueProp,
  defaultValue = "",
  onValueChange,
  onSearch,
  shortcut = "⌘K",
  bindShortcut = false,
  loading = false,
  size = "md",
  placeholder = "Search",
  disabled,
  className,
  inputClassName,
  onKeyDown,
  onChange,
  ...props
}: SearchInputProps) {
  const [inner, setInner] = useState(defaultValue);
  const value = valueProp ?? inner;
  const inputRef = useRef<HTMLInputElement>(null);

  function set(next: string) {
    if (valueProp === undefined) setInner(next);
    onValueChange?.(next);
  }

  useEffect(() => {
    if (!bindShortcut || !shortcut) return;
    const onKey = (e: globalThis.KeyboardEvent) => {
      const t = e.target as HTMLElement | null;
      const typing = t && (t.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName));
      // a bare key like "/" must not steal a letter typed into another field
      if (typing && !/⌘|ctrl|cmd/i.test(shortcut)) return;
      if (matches(e, shortcut)) {
        e.preventDefault();
        inputRef.current?.focus();
        inputRef.current?.select();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [bindShortcut, shortcut]);

  function handleKey(e: KeyboardEvent<HTMLInputElement>) {
    onKeyDown?.(e);
    if (e.defaultPrevented) return;
    if (e.key === "Escape" && value) {
      e.preventDefault();
      set("");
    } else if (e.key === "Enter") onSearch?.(value);
  }

  const filled = value.length > 0;
  const iconSize = size === "sm" ? "[&_svg]:size-3.5" : "[&_svg]:size-4";

  return (
    <MotionConfig reducedMotion="user">
      <span
        data-slot="search-input"
        data-disabled={!!disabled}
        onMouseDown={(e) => {
          const t = e.target as HTMLElement;
          if (disabled || t === inputRef.current || t.closest("button")) return;
          e.preventDefault();
          inputRef.current?.focus();
        }}
        className={
          "text-body " + cn(controlClassName, "flex w-full cursor-text items-center gap-1.5 pl-2.5", filled ? "pr-1" : "pr-2", heights[size], className)
        }
      >
        <span className={cn("relative flex size-4 shrink-0 items-center justify-center text-muted-foreground", iconSize)}>
          <AnimatePresence initial={false} mode="popLayout">
            <motion.span key={loading ? "spin" : "icon"} {...swap} className="inline-flex">
              {loading ? <Spinner size={size === "sm" ? "sm" : "md"} label="Searching" /> : <Search aria-hidden />}
            </motion.span>
          </AnimatePresence>
        </span>
        <input
          ref={inputRef}
          type="search"
          autoComplete="off"
          spellCheck={false}
          placeholder={placeholder}
          disabled={disabled}
          value={value}
          aria-busy={loading || undefined}
          onChange={(e) => {
            set(e.target.value);
            onChange?.(e);
          }}
          onKeyDown={handleKey}
          className={
            "text-body " +
            cn(
              "h-full min-w-0 flex-1 bg-transparent text-inherit outline-none placeholder:text-placeholder disabled:cursor-not-allowed [&::-webkit-search-cancel-button]:appearance-none",
              inputClassName,
            )
          }
          {...props}
        />
        <AnimatePresence initial={false} mode="popLayout">
          {filled ? (
            <motion.button
              key="clear"
              type="button"
              aria-label="Clear search"
              disabled={disabled}
              onClick={() => {
                set("");
                inputRef.current?.focus();
              }}
              {...swap}
              className={cn(
                "flex shrink-0 items-center justify-center rounded-sm text-muted-foreground outline-none transition-colors duration-150 hover:bg-subtle hover:text-ink focus-visible:ring-2 focus-visible:ring-focus",
                size === "sm" ? "size-5 [&_svg]:size-3.5" : "size-6 [&_svg]:size-3.5",
              )}
            >
              <X />
            </motion.button>
          ) : shortcut ? (
            <motion.span key="kbd" {...swap} className="flex shrink-0">
              <Kbd aria-label={`Shortcut ${shortcut}`}>{shortcut}</Kbd>
            </motion.span>
          ) : null}
        </AnimatePresence>
      </span>
    </MotionConfig>
  );
}
