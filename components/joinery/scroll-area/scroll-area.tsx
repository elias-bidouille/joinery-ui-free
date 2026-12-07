"use client";

import { useCallback, useEffect, useRef, type ComponentProps, type CSSProperties, type ReactNode } from "react";
import { ScrollArea as ScrollAreaPrimitive } from "radix-ui";
import { cn } from "@/lib/utils";

// Motion: the scrollbar fades in while the pointer is over the area (or while scrolling) and fades
// out after a beat; its thumb thickens a hair under the pointer. The edges fade content out only
// when there is more to scroll that way, and the fade grows with the distance scrolled, so a list
// at its top has a crisp top edge. Reduced motion keeps the fades without the width change.

export type ScrollAreaOrientation = "vertical" | "horizontal" | "both";

export type ScrollAreaProps = Omit<ComponentProps<typeof ScrollAreaPrimitive.Root>, "dir"> & {
  /** Which way the content scrolls */
  orientation?: ScrollAreaOrientation;
  /** Length of the fading edges in px. 0 turns them off. */
  fade?: number;
  /** When the scrollbar shows: on hover (default), while scrolling, always, or when the content overflows */
  type?: "hover" | "scroll" | "always" | "auto";
  /** Class of the scrolling viewport (padding goes here) */
  viewportClassName?: string;
  /** Called with the viewport element, e.g. to scroll to an item */
  viewportRef?: (el: HTMLDivElement | null) => void;
  children?: ReactNode;
};

const EXIT = "data-[state=hidden]:animate-out data-[state=hidden]:fade-out-0 data-[state=hidden]:duration-200 data-[state=visible]:animate-in data-[state=visible]:fade-in-0 data-[state=visible]:duration-150 motion-reduce:animate-none";

function Scrollbar({ orientation }: { orientation: "vertical" | "horizontal" }) {
  return (
    <ScrollAreaPrimitive.Scrollbar
      orientation={orientation}
      className={cn(
        "group/bar z-10 flex touch-none p-0.5 select-none transition-[width,height] duration-150 ease-out motion-reduce:transition-none",
        orientation === "vertical" ? "h-full w-2 hover:w-2.5" : "h-2 flex-col hover:h-2.5",
        EXIT,
      )}
    >
      <ScrollAreaPrimitive.Thumb
        className={cn(
          "relative flex-1 rounded-full bg-border-strong transition-colors duration-150 group-hover/bar:bg-muted-foreground/45",
          // a wider hit area than the thin thumb
          "before:absolute before:top-1/2 before:left-1/2 before:size-full before:min-h-6 before:min-w-6 before:-translate-1/2",
        )}
      />
    </ScrollAreaPrimitive.Scrollbar>
  );
}

/** A scroll container with a thin scrollbar on hover and edges that fade when there is more to see. */
export function ScrollArea({
  orientation = "vertical",
  fade = 24,
  type = "hover",
  scrollHideDelay = 600,
  className,
  viewportClassName,
  viewportRef,
  children,
  ...props
}: ScrollAreaProps) {
  const viewport = useRef<HTMLDivElement | null>(null);

  // Writes the fade lengths as CSS variables straight on the viewport: no re-render while scrolling
  const update = useCallback(() => {
    const el = viewport.current;
    if (!el || !fade) return;
    const top = Math.min(el.scrollTop, fade);
    const bottom = Math.min(el.scrollHeight - el.clientHeight - el.scrollTop, fade);
    const left = Math.min(el.scrollLeft, fade);
    const right = Math.min(el.scrollWidth - el.clientWidth - el.scrollLeft, fade);
    el.style.setProperty("--fade-top", `${Math.max(0, top)}px`);
    el.style.setProperty("--fade-bottom", `${Math.max(0, bottom)}px`);
    el.style.setProperty("--fade-left", `${Math.max(0, left)}px`);
    el.style.setProperty("--fade-right", `${Math.max(0, right)}px`);
  }, [fade]);

  useEffect(() => {
    const el = viewport.current;
    if (!el) return;
    update();
    const ro = new ResizeObserver(update);
    ro.observe(el);
    if (el.firstElementChild) ro.observe(el.firstElementChild);
    return () => ro.disconnect();
  }, [update]);

  const vertical = orientation !== "horizontal";
  const horizontal = orientation !== "vertical";
  const mask: CSSProperties | undefined = fade
    ? {
        maskImage: [
          vertical && "linear-gradient(to bottom, transparent, black var(--fade-top, 0px), black calc(100% - var(--fade-bottom, 0px)), transparent)",
          horizontal && "linear-gradient(to right, transparent, black var(--fade-left, 0px), black calc(100% - var(--fade-right, 0px)), transparent)",
        ]
          .filter(Boolean)
          .join(", "),
        maskComposite: "intersect",
      }
    : undefined;

  return (
    <ScrollAreaPrimitive.Root
      data-slot="scroll-area"
      type={type}
      scrollHideDelay={scrollHideDelay}
      className={cn("relative flex min-h-0 flex-col overflow-hidden", className)}
      {...props}
    >
      <ScrollAreaPrimitive.Viewport
        ref={(el) => {
          viewport.current = el;
          viewportRef?.(el);
        }}
        onScroll={update}
        style={mask}
        className={cn(
          "size-full min-h-0 flex-1 rounded-[inherit] outline-none focus-visible:ring-2 focus-visible:ring-focus focus-visible:ring-inset",
          // Radix wraps children in a display:table div; keep it a block so wide rows truncate in vertical mode
          orientation === "vertical" && "[&>div]:block!",
          viewportClassName,
        )}
      >
        {children}
      </ScrollAreaPrimitive.Viewport>
      {vertical ? <Scrollbar orientation="vertical" /> : null}
      {horizontal ? <Scrollbar orientation="horizontal" /> : null}
      {orientation === "both" ? <ScrollAreaPrimitive.Corner /> : null}
    </ScrollAreaPrimitive.Root>
  );
}
