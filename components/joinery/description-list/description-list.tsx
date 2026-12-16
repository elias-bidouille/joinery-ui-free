"use client";

import { useEffect, useRef, useState } from "react";
import { AnimatePresence, MotionConfig, motion, type Transition } from "motion/react";
import { ArrowUpRight, Check, Copy, Pencil } from "lucide-react";
import { cn } from "@/lib/utils";
import { Avatar } from "@/components/joinery/avatar/avatar";
import { Badge } from "@/components/joinery/badge/badge";
import { Button } from "@/components/joinery/button/button";
import { Input } from "@/components/joinery/input/input";
import { northwindCustomer, type DescriptionItem, type DescriptionValue } from "./description-list-data";

export * from "./description-list-data";

// Motion: the row actions fade in on hover or focus. Copy swaps its icon for a check that pops on
// a spring. Edit swaps the value for an input in place (a quick cross-fade); Enter or leaving the
// field saves (a check pops after the new value for a beat), Escape puts the old value back.
// Reduced motion keeps fades only.
const POP: Transition = { type: "spring", stiffness: 520, damping: 30, mass: 0.6 };
const QUICK: Transition = { duration: 0.12, ease: "easeOut" };

export type DescriptionListProps = {
  items?: DescriptionItem[];
  /** "horizontal": label on the left, value on the right. "stacked": label above the value. */
  layout?: "horizontal" | "stacked";
  /** Text shown for an empty value */
  emptyLabel?: string;
  /** A text value was edited in place */
  onValueChange?: (id: string, value: string) => void;
  /** The pencil of a non-text value (a person, a badge, a link) was clicked */
  onEdit?: (item: DescriptionItem) => void;
  /** Width class of the label column in the horizontal layout */
  labelClassName?: string;
  className?: string;
};

const textOf = (v: DescriptionItem["value"]) =>
  v == null ? "" : typeof v === "string" ? v : v.kind === "person" ? v.name : v.text;

function Value({ value, empty }: { value: DescriptionItem["value"]; empty: string }) {
  if (value == null || value === "") return <span className="truncate text-muted-foreground">{empty}</span>;
  const v: DescriptionValue = typeof value === "string" ? { kind: "text", text: value } : value;
  switch (v.kind) {
    case "badge":
      return <Badge tone={v.tone}>{v.text}</Badge>;
    case "person":
      return (
        <span className="flex min-w-0 items-center gap-2">
          <Avatar name={v.name} src={v.src} size="sm" />
          <span className="truncate text-ink">{v.name}</span>
          {v.note ? <span className="text-small truncate text-muted-foreground">{v.note}</span> : null}
        </span>
      );
    case "link":
      return (
        <a
          href={v.href}
          target="_blank"
          rel="noreferrer"
          className="group/link flex min-w-0 items-center gap-1 rounded-sm text-ink underline decoration-border-strong underline-offset-3 outline-none transition-colors duration-150 hover:decoration-ink focus-visible:ring-2 focus-visible:ring-focus"
        >
          <span className="truncate">{v.text}</span>
          <ArrowUpRight aria-hidden className="size-3.5 shrink-0 text-muted-foreground transition-colors duration-150 group-hover/link:text-ink" />
        </a>
      );
    default:
      return <span className="truncate text-ink">{v.text}</span>;
  }
}

function CopyAction({ text, label }: { text: string; label: string }) {
  const [copied, setCopied] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  useEffect(() => () => clearTimeout(timer.current), []);
  return (
    <Button
      variant="ghost"
      size="sm"
      iconOnly
      aria-label={copied ? "Copied" : `Copy ${label}`}
      onClick={() => {
        navigator.clipboard?.writeText(text).catch(() => {});
        setCopied(true);
        clearTimeout(timer.current);
        timer.current = setTimeout(() => setCopied(false), 1600);
      }}
      icon={
        <AnimatePresence initial={false} mode="popLayout">
          <motion.span
            key={copied ? "check" : "copy"}
            initial={{ opacity: 0, scale: 0.5, filter: "blur(2px)" }}
            animate={{ opacity: 1, scale: 1, filter: "blur(0px)" }}
            exit={{ opacity: 0, scale: 0.5, filter: "blur(2px)", transition: QUICK }}
            transition={POP}
            className="inline-flex"
          >
            {copied ? <Check /> : <Copy />}
          </motion.span>
        </AnimatePresence>
      }
    />
  );
}

function Row({
  item,
  layout,
  empty,
  labelClassName,
  onSave,
  onEdit,
}: {
  item: DescriptionItem;
  layout: "horizontal" | "stacked";
  empty: string;
  labelClassName?: string;
  onSave: (text: string) => void;
  onEdit?: (item: DescriptionItem) => void;
}) {
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState("");
  // A check pops after a value that just changed, then goes
  const [saved, setSaved] = useState(false);
  const savedTimer = useRef<ReturnType<typeof setTimeout>>(undefined);
  useEffect(() => () => clearTimeout(savedTimer.current), []);
  const text = textOf(item.value);
  const isText = item.value == null || typeof item.value === "string" || item.value.kind === "text";
  const copyText = typeof item.copy === "string" ? item.copy : text;

  function startEdit() {
    if (!isText) return onEdit?.(item);
    setDraft(text);
    setEditing(true);
  }
  function save() {
    setEditing(false);
    if (draft.trim() === text) return;
    onSave(draft.trim());
    setSaved(true);
    clearTimeout(savedTimer.current);
    savedTimer.current = setTimeout(() => setSaved(false), 1400);
  }

  const actions =
    !editing && ((item.copy && copyText) || item.editable) ? (
      <span className="ml-auto flex shrink-0 items-center gap-0.5 opacity-0 transition-opacity duration-150 group-hover/row:opacity-100 group-focus-within/row:opacity-100 pointer-coarse:opacity-100">
        {item.copy && copyText ? <CopyAction text={copyText} label={item.label.toLowerCase()} /> : null}
        {item.editable ? <Button variant="ghost" size="sm" iconOnly icon={<Pencil />} aria-label={`Edit ${item.label.toLowerCase()}`} onClick={startEdit} /> : null}
      </span>
    ) : null;

  const value = (
    <AnimatePresence initial={false} mode="popLayout">
      {editing ? (
        <motion.span key="edit" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0, transition: QUICK }} className="flex min-w-0 flex-1">
          <Input
            size="sm"
            autoFocus
            aria-label={item.label}
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            onBlur={save}
            onKeyDown={(e) => {
              if (e.key === "Enter") save();
              if (e.key === "Escape") {
                e.preventDefault();
                setEditing(false);
              }
            }}
            className="-ml-2.5 w-[calc(100%+10px)]"
          />
        </motion.span>
      ) : (
        <motion.span key="view" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0, transition: QUICK }} className="flex min-w-0 items-center">
          <Value value={item.value} empty={empty} />
          <AnimatePresence initial={false}>
            {saved ? (
              <motion.span
                key="saved"
                role="status"
                aria-label="Saved"
                initial={{ opacity: 0, scale: 0.5, filter: "blur(2px)" }}
                animate={{ opacity: 1, scale: 1, filter: "blur(0px)" }}
                exit={{ opacity: 0, scale: 0.5, filter: "blur(2px)", transition: QUICK }}
                transition={POP}
                className="ml-1.5 inline-flex shrink-0 text-success"
              >
                <Check aria-hidden className="size-3.5" />
              </motion.span>
            ) : null}
          </AnimatePresence>
        </motion.span>
      )}
    </AnimatePresence>
  );

  if (layout === "stacked") {
    return (
      <div className="group/row flex flex-col gap-0.5 py-1.5">
        <dt className="text-small text-muted-foreground">{item.label}</dt>
        <dd className="text-body flex min-h-7 min-w-0 items-center gap-2">
          {value}
          {actions}
        </dd>
      </div>
    );
  }
  return (
    <div className="group/row text-body flex min-h-8 items-center gap-3">
      <dt className={cn("w-28 shrink-0 truncate text-muted-foreground", labelClassName)}>{item.label}</dt>
      <dd className="flex min-h-8 min-w-0 flex-1 items-center gap-2">
        {value}
        {actions}
      </dd>
    </div>
  );
}

/** Label and value rows for a detail panel: copy on hover, edit in place, "Not set" for empty values. */
export function DescriptionList({
  items = northwindCustomer,
  layout = "horizontal",
  emptyLabel = "Not set",
  onValueChange,
  onEdit,
  labelClassName,
  className,
}: DescriptionListProps) {
  // Edits show at once; the parent can still own the data through onValueChange
  const [edits, setEdits] = useState<Record<string, string>>({});
  return (
    <MotionConfig reducedMotion="user">
      <dl className={cn("flex w-full flex-col", className)}>
        {items.map((item) => (
          <Row
            key={item.id}
            item={item.id in edits ? { ...item, value: edits[item.id] || null } : item}
            layout={layout}
            empty={emptyLabel}
            labelClassName={labelClassName}
            onEdit={onEdit}
            onSave={(text) => {
              setEdits((m) => ({ ...m, [item.id]: text }));
              onValueChange?.(item.id, text);
            }}
          />
        ))}
      </dl>
    </MotionConfig>
  );
}

