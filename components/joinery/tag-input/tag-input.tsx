"use client";

import { useId, useRef, useState, type ClipboardEvent, type KeyboardEvent, type ReactNode } from "react";
import { AnimatePresence, MotionConfig, motion, type Transition } from "motion/react";
import { X } from "lucide-react";
import { cn } from "@/lib/utils";
import { controlClassName } from "@/components/joinery/input/input";

// Motion: a new chip pops in (scale, blur that clears) and the input glides along to make room; a
// removed chip shrinks out while the chips after it slide back into its place. Pasting a list
// cascades the chips 30 ms apart. The counter rolls (up when a chip arrives, down when one
// leaves) and the hint and the chip error swap with a short blur slide. Reduced motion keeps
// fades only.
const POP: Transition = { type: "spring", stiffness: 520, damping: 32, mass: 0.6 };
const SETTLE: Transition = { type: "spring", stiffness: 480, damping: 38 };
const QUICK: Transition = { duration: 0.12, ease: "easeOut" };

const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

/** Default check: values must be email addresses. Returns an error message or null. */
export function validateEmail(value: string) {
  return emailPattern.test(value) ? null : `${value} is not a valid email.`;
}

export type TagInputProps = {
  /** Label above the box */
  label?: ReactNode;
  /** Shows "Optional" on the right of the label */
  optional?: boolean;
  /** Helper text under the box, replaced by the first chip error */
  hint?: ReactNode;
  /** Text in the empty input */
  placeholder?: string;
  /** The chips (controlled) */
  value?: string[];
  /** The chips at first render (uncontrolled) */
  defaultValue?: string[];
  /** Called with the new list of chips */
  onValueChange?: (values: string[]) => void;
  /** Most chips allowed, shown as a counter. 0 for no limit and no counter. */
  max?: number;
  /** Returns an error message for a bad value, or null. Bad values stay as red chips. Default: email check. */
  validate?: ((value: string) => string | null) | null;
  /** Characters that end a value (Enter always does). Pasted text splits on these and on new lines. */
  separators?: string[];
  disabled?: boolean;
  id?: string;
  className?: string;
};

/** A field that turns typed or pasted values into removable chips, with a counter and a chip error. */
export function TagInput({
  label = "Invite people",
  optional = true,
  hint = "Paste a whole list: commas, spaces or new lines.",
  placeholder = "Add more",
  value,
  defaultValue = ["sofia@northwind.io", "noah@northwind.io"],
  onValueChange,
  max = 10,
  validate = validateEmail,
  separators = [",", " ", ";"],
  disabled,
  id,
  className,
}: TagInputProps) {
  const autoId = useId();
  const inputId = id ?? `tag-input-${autoId}`;
  const messageId = `${inputId}-message`;
  const [own, setOwn] = useState<string[]>(defaultValue);
  const tags = value ?? own;
  const [draft, setDraft] = useState("");
  const inputRef = useRef<HTMLInputElement>(null);
  // which way the counter rolls, and where a pasted batch starts (it cascades from there)
  const [shown, setShown] = useState(tags.length);
  const [dir, setDir] = useState(1);
  const [batchStart, setBatchStart] = useState(tags.length);
  if (shown !== tags.length) {
    setDir(tags.length > shown ? 1 : -1);
    setBatchStart(shown);
    setShown(tags.length);
  }

  const errors = tags.map((t) => (validate ? validate(t) : null));
  const firstError = errors.find(Boolean) ?? null;
  const full = max > 0 && tags.length >= max;

  function update(next: string[]) {
    setOwn(next);
    onValueChange?.(next);
  }

  const splitter = new RegExp(`[${separators.map((s) => "\\" + s).join("")}\\n\\r\\t]+`);

  function add(raw: string) {
    const fresh = raw
      .split(splitter)
      .map((s) => s.trim())
      .filter(Boolean);
    const next = [...tags];
    for (const v of fresh) {
      if (max > 0 && next.length >= max) break;
      if (!next.some((t) => t.toLowerCase() === v.toLowerCase())) next.push(v);
    }
    if (next.length !== tags.length) update(next);
  }

  function drop(tag: string) {
    update(tags.filter((t) => t !== tag));
  }

  function remove(i: number) {
    drop(tags[i]);
    inputRef.current?.focus();
  }

  function onKeyDown(e: KeyboardEvent<HTMLInputElement>) {
    if ((e.key === "Enter" || separators.includes(e.key) || (e.key === "Tab" && draft.trim())) && draft.trim()) {
      e.preventDefault();
      add(draft);
      setDraft("");
    } else if (e.key === "Enter") {
      e.preventDefault();
    } else if (e.key === "Backspace" && !draft && tags.length) {
      e.preventDefault();
      drop(tags[tags.length - 1]);
    }
  }

  function onPaste(e: ClipboardEvent<HTMLInputElement>) {
    const text = e.clipboardData.getData("text");
    if (!/[\n\r\t,; ]/.test(text)) return;
    e.preventDefault();
    add(draft + text);
    setDraft("");
  }

  return (
    <MotionConfig reducedMotion="user">
      <div data-slot="tag-input" className={cn("flex w-80 flex-col gap-1.5", disabled && "opacity-50", className)}>
        {label || optional ? (
          <div className="flex items-center justify-between gap-2">
            {label ? (
              <label htmlFor={inputId} className="text-body font-medium text-ink">
                {label}
              </label>
            ) : (
              <span />
            )}
            {optional ? <span className="text-small text-muted-foreground">Optional</span> : null}
          </div>
        ) : null}
        <div
          data-invalid={!!firstError}
          data-disabled={!!disabled}
          onClick={() => inputRef.current?.focus()}
          className={"text-body " + cn(controlClassName, "relative flex min-h-8 cursor-text flex-wrap items-center gap-1 p-1")}
        >
          <AnimatePresence initial={false} mode="popLayout">
            {tags.map((t, i) => (
              <motion.span
                key={t}
                layout="position"
                initial={{ opacity: 0, scale: 0.8, filter: "blur(4px)" }}
                animate={{ opacity: 1, scale: 1, filter: "blur(0px)" }}
                exit={{ opacity: 0, scale: 0.8, filter: "blur(2px)", transition: QUICK }}
                transition={{ ...POP, delay: i >= batchStart ? Math.min(i - batchStart, 8) * 0.03 : 0, layout: SETTLE }}
                className={
                  "text-body " +
                  cn(
                    "inline-flex h-5.5 max-w-full items-center gap-1 rounded-sm pr-1 pl-2 transition-colors duration-200",
                    errors[i] ? "bg-danger-soft text-danger" : "bg-subtle text-ink",
                  )
                }
              >
                <span className="truncate">{t}</span>
                <button
                  type="button"
                  disabled={disabled}
                  aria-label={`Remove ${t}`}
                  onClick={(e) => {
                    e.stopPropagation();
                    remove(i);
                  }}
                  className={cn(
                    "grid size-4 shrink-0 place-items-center rounded-xs outline-none transition-[background-color,color,scale] duration-150 focus-visible:ring-2 focus-visible:ring-focus active:scale-[0.85] motion-reduce:transition-none",
                    errors[i] ? "text-danger hover:bg-danger-soft" : "text-muted-foreground hover:bg-subtle hover:text-ink",
                  )}
                >
                  <X className="size-3" />
                </button>
              </motion.span>
            ))}
          </AnimatePresence>
          <motion.input
            layout="position"
            transition={{ layout: SETTLE }}
            ref={inputRef}
            id={inputId}
            value={draft}
            disabled={disabled || full}
            placeholder={full ? "" : placeholder}
            aria-invalid={!!firstError || undefined}
            aria-describedby={messageId}
            onChange={(e) => {
              // a separator typed or dropped in (also on mobile keyboards) ends the value
              const parts = e.target.value.split(splitter);
              if (parts.length > 1) {
                add(parts.slice(0, -1).join("\n"));
                setDraft(parts[parts.length - 1]);
              } else setDraft(e.target.value);
            }}
            onKeyDown={onKeyDown}
            onPaste={onPaste}
            onBlur={() => {
              if (draft.trim()) {
                add(draft);
                setDraft("");
              }
            }}
            className="text-body h-5.5 min-w-20 flex-1 bg-transparent px-1 text-ink outline-none placeholder:text-placeholder disabled:cursor-not-allowed"
          />
        </div>
        <div className="flex items-start justify-between gap-3">
          <div id={messageId} aria-live="polite" className="relative min-w-0">
            <AnimatePresence initial={false} mode="popLayout">
              <motion.p
                key={firstError ? `error:${firstError}` : "hint"}
                initial={{ opacity: 0, y: -4, filter: "blur(2px)" }}
                animate={{ opacity: 1, y: 0, filter: "blur(0px)" }}
                exit={{ opacity: 0, y: 4, filter: "blur(2px)", transition: QUICK }}
                transition={SETTLE}
                className={"text-small " + (firstError ? "text-danger" : "text-muted-foreground")}
              >
                {firstError ?? hint}
              </motion.p>
            </AnimatePresence>
          </div>
          {max > 0 ? (
            <span className="text-small flex shrink-0 text-placeholder tabular-nums" aria-label={`${tags.length} of ${max}`}>
              <span className="relative inline-flex overflow-hidden">
                <AnimatePresence initial={false} mode="popLayout" custom={dir}>
                  <motion.span
                    key={tags.length}
                    custom={dir}
                    variants={{
                      enter: (d: number) => ({ opacity: 0, y: d * 8, filter: "blur(2px)" }),
                      rest: { opacity: 1, y: 0, filter: "blur(0px)" },
                      exit: (d: number) => ({ opacity: 0, y: d * -8, filter: "blur(2px)", transition: QUICK }),
                    }}
                    initial="enter"
                    animate="rest"
                    exit="exit"
                    transition={SETTLE}
                    className="inline-block"
                  >
                    {tags.length}
                  </motion.span>
                </AnimatePresence>
              </span>
              /{max}
            </span>
          ) : null}
        </div>
      </div>
    </MotionConfig>
  );
}
