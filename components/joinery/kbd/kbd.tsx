"use client";

import { useEffect, useState, type ComponentProps } from "react";
import { cn } from "@/lib/utils";

export type KbdProps = ComponentProps<"kbd"> & {
  /** 16 or 20 px high */
  size?: "sm" | "md";
  /**
   * The key presses down while the user holds the same shortcut (⌘K sinks on ⌘ + K). Reads plain
   * text children such as "⌘K", "⇧⌘P" or "Esc". Default true.
   */
  live?: boolean;
};

const modifiers: Record<string, "metaKey" | "shiftKey" | "altKey" | "ctrlKey"> = { "⌘": "metaKey", "⇧": "shiftKey", "⌥": "altKey", "⌃": "ctrlKey" };
const named: Record<string, string> = { esc: "escape", enter: "enter", "↵": "enter", tab: "tab", space: " ", "↑": "arrowup", "↓": "arrowdown", "←": "arrowleft", "→": "arrowright", "⌫": "backspace" };

/** "⇧⌘P" -> the modifiers and the main key it stands for; null when there is nothing to read. */
function parse(text: string) {
  const mods = new Set<"metaKey" | "shiftKey" | "altKey" | "ctrlKey">();
  let rest = text.trim();
  while (rest && modifiers[rest[0]]) {
    mods.add(modifiers[rest[0]]);
    rest = rest.slice(1).trim();
  }
  const key = named[rest.toLowerCase()] ?? rest.toLowerCase();
  if (!key && !mods.size) return null;
  return { mods, key };
}

/** True while the shortcut written in `text` is held down. */
function useHeld(text: string | null) {
  const [held, setHeld] = useState(false);
  useEffect(() => {
    const combo = text ? parse(text) : null;
    if (!combo) return;
    const down = (e: KeyboardEvent) => {
      const modsOk = [...combo.mods].every((m) => e[m]);
      const keyOk = !combo.key || e.key.toLowerCase() === combo.key || (combo.key.length === 1 && e.code === `Key${combo.key.toUpperCase()}`);
      if (modsOk && keyOk) setHeld(true);
    };
    const up = () => setHeld(false);
    window.addEventListener("keydown", down);
    window.addEventListener("keyup", up);
    window.addEventListener("blur", up);
    return () => {
      window.removeEventListener("keydown", down);
      window.removeEventListener("keyup", up);
      window.removeEventListener("blur", up);
    };
  }, [text]);
  return held;
}

/**
 * A keyboard key or shortcut, e.g. ⌘K. Inter, never a mono font. A hairline under the key gives it
 * the depth of a keycap; while the user holds the same shortcut it presses down (the edge goes, the
 * key sinks 1 px and turns ink), so the hint answers the hand that follows it.
 */
export function Kbd({ size = "sm", live = true, className, children, ...props }: KbdProps) {
  const held = useHeld(live && typeof children === "string" ? children : null);
  return (
    <kbd
      data-held={held || undefined}
      className={"text-small " + cn(
        "inline-flex w-fit shrink-0 items-center justify-center rounded-sm border border-border bg-subtle font-sans font-medium whitespace-nowrap text-muted-foreground",
        "shadow-[inset_0_-1px_0_var(--color-border)] transition-[translate,box-shadow,color,background-color] duration-100 ease-out motion-reduce:transition-none",
        "data-held:translate-y-px data-held:bg-border data-held:text-ink data-held:shadow-none",
        size === "sm" ? "h-4 min-w-4 px-1" : "h-5 min-w-5 px-1.5",
        className,
      )}
      {...props}
    >
      {children}
    </kbd>
  );
}
