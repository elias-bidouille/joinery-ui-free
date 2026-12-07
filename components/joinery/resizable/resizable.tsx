"use client";

import {
  Children,
  createContext,
  isValidElement,
  useContext,
  useRef,
  useState,
  type ComponentProps,
  type KeyboardEvent,
  type PointerEvent,
  type ReactElement,
  type ReactNode,
} from "react";
import { cn } from "@/lib/utils";

// Motion: dragging follows the pointer 1:1 with no easing. A keyboard step, a double click or Enter
// (collapse and expand) glides to the new size on a 220 ms ease-out. The handle line darkens under
// the pointer and while dragging; the optional grip lifts a hair. Reduced motion: sizes jump.

export type ResizableDirection = "horizontal" | "vertical";

export type ResizablePanelProps = Omit<ComponentProps<"div">, "children"> & {
  /** Starting size in % of the group. Panels without one share what is left. */
  defaultSize?: number;
  /** Smallest size in %, when expanded */
  minSize?: number;
  /** Largest size in % */
  maxSize?: number;
  /** Dragging well below minSize (or Enter on the handle) snaps the panel to collapsedSize */
  collapsible?: boolean;
  /** Size in % when collapsed */
  collapsedSize?: number;
  children?: ReactNode;
};

export type ResizablePanelGroupProps = Omit<ComponentProps<"div">, "children"> & {
  /** "horizontal": panels side by side. "vertical": stacked. */
  direction?: ResizableDirection;
  /** Called with the sizes in % after each change */
  onLayout?: (sizes: number[]) => void;
  /** Keyboard step in %, Shift steps ten times smaller for fine moves */
  keyboardStep?: number;
  /** ResizablePanel and ResizableHandle, as direct children */
  children: ReactNode;
};

export type ResizableHandleProps = Omit<ComponentProps<"div">, "children"> & {
  /** Shows a small grip on the line */
  withHandle?: boolean;
};

type PanelSpec = { min: number; max: number; collapsible: boolean; collapsed: number; def?: number };

type GroupCtx = {
  direction: ResizableDirection;
  sizes: number[];
  specs: PanelSpec[];
  dragging: number | null;
  startDrag: (handle: number, e: PointerEvent<HTMLDivElement>) => void;
  onHandleKey: (handle: number, e: KeyboardEvent<HTMLDivElement>) => void;
  toggle: (handle: number) => void;
};

const Group = createContext<GroupCtx | null>(null);
const Index = createContext(-1);

function useGroup(part: string) {
  const ctx = useContext(Group);
  if (!ctx) throw new Error(`${part} must be inside ResizablePanelGroup`);
  return ctx;
}

const isPanel = (c: ReactNode): c is ReactElement<ResizablePanelProps> => isValidElement(c) && c.type === ResizablePanel;
const isHandle = (c: ReactNode): c is ReactElement<ResizableHandleProps> => isValidElement(c) && c.type === ResizableHandle;

function initialSizes(specs: PanelSpec[]) {
  const given = specs.reduce((n, s) => n + (s.def ?? 0), 0);
  const free = specs.filter((s) => s.def == null).length;
  const share = free ? Math.max(0, 100 - given) / free : 0;
  const sizes = specs.map((s) => s.def ?? share);
  const total = sizes.reduce((a, b) => a + b, 0) || 1;
  return sizes.map((s) => (s / total) * 100);
}

/** Clamps a size to a panel's bounds; a collapsible panel dragged under half its min snaps shut. */
function constrain(size: number, s: PanelSpec) {
  if (s.collapsible && size < s.min / 2) return s.collapsed;
  return Math.min(s.max, Math.max(s.min, size));
}

/** Moves the border between panel i and i + 1 by delta %, keeping both inside their bounds. */
function moveBorder(start: number[], i: number, delta: number, specs: PanelSpec[]) {
  const total = start[i] + start[i + 1];
  let a = constrain(start[i] + delta, specs[i]);
  let b = constrain(total - a, specs[i + 1]);
  a = total - b;
  // the second panel may have refused: settle the first one again
  const a2 = constrain(a, specs[i]);
  if (a2 !== a) {
    a = a2;
    b = total - a;
  }
  const next = [...start];
  next[i] = a;
  next[i + 1] = b;
  return next;
}

/** Panels split by handles you drag, side by side or stacked. Pointer, touch and keyboard. */
export function ResizablePanelGroup({ direction = "horizontal", onLayout, keyboardStep = 5, className, children, ...props }: ResizablePanelGroupProps) {
  const items = Children.toArray(children);
  const specs: PanelSpec[] = items.filter(isPanel).map((p) => ({
    min: p.props.minSize ?? 10,
    max: p.props.maxSize ?? 100,
    collapsible: !!p.props.collapsible,
    collapsed: p.props.collapsedSize ?? 0,
    def: p.props.defaultSize,
  }));
  const [sizes, setSizes] = useState(() => initialSizes(specs));
  // the size each collapsible panel had before it was collapsed, to expand back to it
  const before = useRef<Record<number, number>>({});
  const [dragging, setDragging] = useState<number | null>(null);
  const root = useRef<HTMLDivElement>(null);

  function commit(next: number[]) {
    setSizes(next);
    onLayout?.(next);
  }

  function startDrag(h: number, e: PointerEvent<HTMLDivElement>) {
    if (e.button !== 0 || !root.current) return;
    e.preventDefault();
    const el = e.currentTarget;
    el.setPointerCapture(e.pointerId);
    el.focus({ preventScroll: true });
    const rect = root.current.getBoundingClientRect();
    // the panels share the length left once the handles have taken theirs
    const handles = root.current.querySelectorAll(":scope > [data-slot=resizable-handle]");
    let handlePx = 0;
    handles.forEach((x) => (handlePx += direction === "horizontal" ? (x as HTMLElement).offsetWidth : (x as HTMLElement).offsetHeight));
    const length = (direction === "horizontal" ? rect.width : rect.height) - handlePx;
    const origin = direction === "horizontal" ? e.clientX : e.clientY;
    const start = sizes;
    setDragging(h);
    const move = (ev: globalThis.PointerEvent) => {
      const pos = direction === "horizontal" ? ev.clientX : ev.clientY;
      commit(moveBorder(start, h, ((pos - origin) / length) * 100, specs));
    };
    const up = () => {
      setDragging(null);
      el.removeEventListener("pointermove", move);
      el.removeEventListener("pointerup", up);
      el.removeEventListener("pointercancel", up);
    };
    el.addEventListener("pointermove", move);
    el.addEventListener("pointerup", up);
    el.addEventListener("pointercancel", up);
  }

  function toggle(h: number) {
    // collapse or expand the collapsible side of this handle, the first panel first
    const i = specs[h].collapsible ? h : specs[h + 1]?.collapsible ? h + 1 : -1;
    if (i === -1) {
      // nothing to collapse: back to the starting split
      const init = initialSizes(specs);
      return commit(moveBorder(sizes, h, init[h] - sizes[h], specs));
    }
    const s = specs[i];
    const isCollapsed = sizes[i] <= s.collapsed + 0.01;
    const target = isCollapsed ? (before.current[i] ?? s.def ?? s.min) : s.collapsed;
    if (!isCollapsed) before.current[i] = sizes[i];
    const delta = i === h ? target - sizes[i] : sizes[i] - target;
    // collapsing ignores the min: snap straight to the collapsed size
    const loose = specs.map((x, k) => (k === i ? { ...x, min: Math.min(x.min, target), collapsible: false } : x));
    commit(moveBorder(sizes, h, delta, loose));
  }

  function onHandleKey(h: number, e: KeyboardEvent<HTMLDivElement>) {
    const step = e.shiftKey ? keyboardStep / 5 : keyboardStep;
    const back = direction === "horizontal" ? "ArrowLeft" : "ArrowUp";
    const fwd = direction === "horizontal" ? "ArrowRight" : "ArrowDown";
    let next: number[] | null = null;
    if (e.key === back) next = moveBorder(sizes, h, -step, specs.map((s) => ({ ...s, collapsible: false })));
    else if (e.key === fwd) next = moveBorder(sizes, h, step, specs.map((s) => ({ ...s, collapsible: false })));
    else if (e.key === "Home") next = moveBorder(sizes, h, -100, specs.map((s) => ({ ...s, collapsible: false })));
    else if (e.key === "End") next = moveBorder(sizes, h, 100, specs.map((s) => ({ ...s, collapsible: false })));
    else if (e.key === "Enter") {
      e.preventDefault();
      return toggle(h);
    }
    if (next) {
      e.preventDefault();
      commit(next);
    }
  }

  // a handle drives the border after the last panel before it
  const indices: number[] = [];
  let seen = -1;
  for (const c of items) {
    if (isPanel(c)) seen += 1;
    indices.push(isPanel(c) || isHandle(c) ? seen : -1);
  }
  return (
    <Group.Provider value={{ direction, sizes, specs, dragging, startDrag, onHandleKey, toggle }}>
      <div
        ref={root}
        data-slot="resizable-group"
        data-direction={direction}
        data-dragging={dragging !== null || undefined}
        className={cn("flex size-full min-h-0 min-w-0 overflow-hidden", direction === "vertical" && "flex-col", dragging !== null && "select-none", className)}
        {...props}
      >
        {items.map((child, k) => {
          return (
            <Index.Provider key={isValidElement(child) ? (child.key ?? k) : k} value={indices[k]}>
              {child}
            </Index.Provider>
          );
        })}
      </div>
    </Group.Provider>
  );
}

/** One panel of a ResizablePanelGroup. Its content clips; scroll inside it if it can overflow. */
export function ResizablePanel({ defaultSize, minSize, maxSize, collapsible, collapsedSize, className, style, children, ...props }: ResizablePanelProps) {
  // read by the group from the element props; kept off the DOM here
  void [defaultSize, minSize, maxSize, collapsible, collapsedSize];
  const g = useGroup("ResizablePanel");
  const i = useContext(Index);
  const size = g.sizes[i] ?? 0;
  const spec = g.specs[i];
  const collapsed = !!spec?.collapsible && size <= spec.collapsed + 0.01;
  return (
    <div
      data-slot="resizable-panel"
      data-collapsed={collapsed || undefined}
      aria-hidden={collapsed && spec?.collapsed === 0 ? true : undefined}
      style={{ flex: `${size} 1 0px`, ...style }}
      className={cn(
        "min-h-0 min-w-0 overflow-hidden",
        g.dragging === null && "transition-[flex-grow] duration-[220ms] ease-[cubic-bezier(0.22,1,0.36,1)] motion-reduce:transition-none",
        className,
      )}
      {...props}
    >
      {children}
    </div>
  );
}

/** The line between two panels. Drag it, or focus it and use the arrows, Home, End and Enter (collapse). */
export function ResizableHandle({ withHandle = false, className, "aria-label": ariaLabel, ...props }: ResizableHandleProps) {
  const g = useGroup("ResizableHandle");
  const h = useContext(Index);
  const horizontal = g.direction === "horizontal";
  const size = g.sizes[h] ?? 0;
  const spec = g.specs[h];
  const active = g.dragging === h;
  return (
    <div
      role="separator"
      tabIndex={0}
      aria-label={ariaLabel ?? "Resize panels"}
      aria-orientation={horizontal ? "vertical" : "horizontal"}
      aria-valuenow={Math.round(size)}
      aria-valuemin={spec ? Math.round(spec.collapsible ? spec.collapsed : spec.min) : undefined}
      aria-valuemax={spec ? Math.round(spec.max) : undefined}
      data-slot="resizable-handle"
      data-active={active || undefined}
      onPointerDown={(e) => g.startDrag(h, e)}
      onKeyDown={(e) => g.onHandleKey(h, e)}
      onDoubleClick={() => g.toggle(h)}
      className={cn(
        "group/handle relative z-10 flex shrink-0 touch-none items-center justify-center bg-border outline-none transition-colors duration-150",
        "hover:bg-border-strong data-[active]:bg-focus focus-visible:bg-focus",
        // a wider invisible hit area on both sides of the 1 px line
        horizontal ? "w-px cursor-col-resize after:absolute after:inset-y-0 after:-left-1 after:-right-1" : "h-px cursor-row-resize after:absolute after:inset-x-0 after:-top-1 after:-bottom-1",
        className,
      )}
      {...props}
    >
      {withHandle ? (
        <span
          aria-hidden
          className={cn(
            "relative z-10 rounded-full bg-border-strong transition-[scale,background-color] duration-150 ease-out group-hover/handle:scale-110 group-data-[active]/handle:scale-110 group-data-[active]/handle:bg-focus group-focus-visible/handle:bg-focus motion-reduce:transition-none",
            horizontal ? "h-6 w-1.5" : "h-1.5 w-6",
          )}
        />
      ) : null}
    </div>
  );
}
