"use client";

import { useState, type ComponentProps } from "react";
import { AnimatePresence, MotionConfig, motion, type Transition } from "motion/react";
import { ChevronRight } from "lucide-react";

export type BreadcrumbItem = {
  label: string;
  /** Link target. The last item is the current page and is never a link. */
  href?: string;
};

export type BreadcrumbProps = Omit<ComponentProps<"nav">, "children"> & {
  items: BreadcrumbItem[];
  separator?: "chevron" | "slash";
  /** Collapse the middle into "…" when there are more items than this (expands on click) */
  maxItems?: number;
};

// Motion: a crumb added at the end slides in from the left with a blur that clears, and crumbs that
// go away fade back out the same way while the rest settle into place. Crumbs revealed by "…" come in
// 40 ms apart. Hovering a link nudges the chevron after it, pointing where the trail goes.
// Reduced motion keeps fades only.
const SETTLE: Transition = { type: "spring", stiffness: 480, damping: 38 };
const ENTER: Transition = { type: "spring", stiffness: 420, damping: 34, mass: 0.7 };

const itemClass = "text-body rounded-sm text-muted-foreground outline-none transition-colors duration-150 hover:text-ink focus-visible:ring-2 focus-visible:ring-focus";

function Separator({ kind }: { kind: "chevron" | "slash" }) {
  return kind === "chevron" ? (
    <ChevronRight className="size-3 transition-transform duration-200 ease-[cubic-bezier(0.22,1,0.36,1)] motion-reduce:transition-none" />
  ) : (
    <span className="text-body">/</span>
  );
}

export function Breadcrumb({ items, separator = "chevron", maxItems, className, ...props }: BreadcrumbProps) {
  const [expanded, setExpanded] = useState(false);
  const canCollapse = maxItems !== undefined && maxItems >= 2 && items.length > maxItems;
  // Original indexes that were behind "…", animated in one after the other once the trail expands
  const revealedFrom = 1;
  const revealedTo = canCollapse ? items.length - (maxItems - 1) : 0;
  const collapse = !expanded && canCollapse;
  const hidden = collapse ? items.slice(1, items.length - (maxItems - 1)) : [];
  const visible: (BreadcrumbItem | "gap")[] = collapse ? [items[0], "gap", ...items.slice(items.length - (maxItems - 1))] : items;

  return (
    <MotionConfig reducedMotion="user">
      <nav aria-label="Breadcrumb" className={className} {...props}>
        <ol className="flex flex-wrap items-center">
          <AnimatePresence initial={false} mode="popLayout">
            {visible.flatMap((item, i) => {
              const last = i === visible.length - 1;
              const key = item === "gap" ? "gap" : `${item.label}-${i}`;
              const revealed = expanded && canCollapse && i >= revealedFrom && i < revealedTo;
              const delay = revealed ? Math.min(i - revealedFrom, 8) * 0.04 : 0;
              const enter = { opacity: 0, x: -6, filter: "blur(2px)" };
              const crumb = (
                <motion.li
                  key={key}
                  layout="position"
                  initial={enter}
                  animate={{ opacity: 1, x: 0, filter: "blur(0px)", transition: { ...ENTER, delay } }}
                  exit={{ opacity: 0, x: -4, filter: "blur(2px)", transition: { duration: 0.12, ease: "easeOut" } }}
                  transition={SETTLE}
                  className="peer flex items-center"
                >
                  {item === "gap" ? (
                    <button
                      type="button"
                      aria-label={`Show ${hidden.length} more: ${hidden.map((h) => h.label).join(", ")}`}
                      title={hidden.map((h) => h.label).join(", ")}
                      onClick={() => setExpanded(true)}
                      className={itemClass + " px-0.5 transition-[color,scale] active:scale-[0.94] motion-reduce:transition-none"}
                    >
                      …
                    </button>
                  ) : last ? (
                    <span aria-current="page" className="text-body font-medium text-ink transition-colors duration-150">
                      {item.label}
                    </span>
                  ) : item.href ? (
                    <a href={item.href} className={itemClass}>
                      {item.label}
                    </a>
                  ) : (
                    <span className="text-body text-muted-foreground">{item.label}</span>
                  )}
                </motion.li>
              );
              if (last) return [crumb];
              return [
                crumb,
                <motion.li
                  key={`${key}-sep`}
                  aria-hidden
                  layout="position"
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1, transition: { duration: 0.2, delay } }}
                  exit={{ opacity: 0, transition: { duration: 0.1 } }}
                  transition={SETTLE}
                  className="flex h-5 w-5 shrink-0 items-center justify-center text-placeholder [.peer:hover+&>svg]:translate-x-0.5"
                >
                  <Separator kind={separator} />
                </motion.li>,
              ];
            })}
          </AnimatePresence>
        </ol>
      </nav>
    </MotionConfig>
  );
}
