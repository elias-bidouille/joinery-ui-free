"use client";

import { useEffect, useLayoutEffect, useRef, useState, type ReactNode } from "react";
import { Dialog as DialogPrimitive } from "radix-ui";
import { Bell, PanelLeft, Sparkles } from "lucide-react";
import { cn } from "@/lib/utils";
import { Breadcrumb, type BreadcrumbItem } from "@/components/joinery/breadcrumb/breadcrumb";
import { Button } from "@/components/joinery/button/button";
import { CommandMenu, type CommandGroup, type CommandItem } from "@/components/joinery/command-menu/command-menu";
import { Kbd } from "@/components/joinery/kbd/kbd";
import type { ProfileMenuProps } from "@/components/joinery/profile-menu/profile-menu";
import { RunningNow, type BackgroundRun } from "@/components/joinery/running-now/running-now";
import type { SetupGroup } from "@/components/joinery/setup-guide/setup-guide";
import { Sidebar } from "@/components/joinery/sidebar/sidebar";
import { Tooltip } from "@/components/joinery/tooltip/tooltip";
import {
  defaultAppShellCommands,
  defaultAppShellRuns,
  defaultAppShellSetup,
  defaultAppShellSidebar,
  type AppShellSidebarData,
  type AppShellWorkspace,
} from "./app-shell-data";
import { ShellPage } from "./members-page";

export * from "./app-shell-data";
/** BrandMark (Northwind logo tile) and AgentFace (20 px agent tile) live with the Sidebar; other blocks import them from here. */
export { AgentFace, BrandMark } from "@/components/joinery/sidebar/sidebar";

/* ------------------------------------------------------------------------------------------------
 * State helpers
 * ----------------------------------------------------------------------------------------------*/

/** Local state that starts from a prop and follows it when the prop changes. */
function useFollow<T>(value: T) {
  const [state, setState] = useState(value);
  const [prev, setPrev] = useState(value);
  if (!Object.is(prev, value)) {
    setPrev(value);
    setState(value);
  }
  return [state, setState] as const;
}

/**
 * Keeps the page where it is while a child mounts: the command menu scrolls its active row into
 * view on mount, which would otherwise jump the page to a shell opened on mount.
 * Layout effect (before the child's effects) saves the scroll positions, the passive effect
 * (after the child's effects) puts them back.
 */
function KeepScroll({ children }: { children: ReactNode }) {
  const ref = useRef<HTMLDivElement>(null);
  const saved = useRef<[Element, number, number][]>([]);
  useLayoutEffect(() => {
    const list: [Element, number, number][] = [];
    for (let el = ref.current?.parentElement; el; el = el.parentElement) list.push([el, el.scrollTop, el.scrollLeft]);
    const doc = document.scrollingElement;
    if (doc) list.push([doc, doc.scrollTop, doc.scrollLeft]);
    saved.current = list;
  }, []);
  useEffect(() => {
    for (const [el, top, left] of saved.current) el.scrollTo({ top, left, behavior: "instant" });
    saved.current = [];
  }, []);
  return <div ref={ref}>{children}</div>;
}

/** Default breadcrumb from the active id: Northwind > group > page. */
export function appShellBreadcrumb(active: string, data: AppShellSidebarData = defaultAppShellSidebar): BreadcrumbItem[] {
  const root = { label: data.workspace.name, href: "#" };
  const main = data.nav.find((i) => i.id === active);
  if (main) return [root, { label: main.label }];
  const ws = data.workspaceNav.find((i) => i.id === active);
  if (ws) return [root, { label: data.workspaceLabel, href: "#" }, { label: ws.label }];
  const agent = data.agents.find((a) => a.id === active);
  if (agent) return [root, { label: data.agentsLabel, href: "#" }, { label: agent.name }];
  return [root];
}

/* ------------------------------------------------------------------------------------------------
 * AppShell
 * ----------------------------------------------------------------------------------------------*/

export type AppShellProps = {
  /** Id of the current page: a nav, workspace nav or agent id ("members", "settings", "billing-agent"...). Clicks update it locally. */
  active?: string;
  /** Called when a nav item, an agent or a "Go to" command is picked */
  onNavigate?: (id: string) => void;
  /** Top bar breadcrumb. Defaults to Northwind > group > page from `active`. */
  breadcrumb?: BreadcrumbItem[];
  /** Extra controls in the top bar, before the Running now pill */
  topBarActions?: ReactNode;
  /** The page. A function receives the current active id, so one shell can switch pages. */
  children?: ReactNode | ((active: string) => ReactNode);
  /** Sidebar data, merged over the Northwind defaults */
  sidebar?: Partial<AppShellSidebarData>;
  /** Docks the Setup guide in the sidebar in place of the credits card, until dismissed. null or omitted hides it. */
  setupGuide?: SetupGroup[] | null;
  /** Command menu groups. "Go to" items whose id matches a nav id navigate there. */
  commands?: CommandGroup[];
  /** Command menu open on mount. With onCommandOpenChange it is controlled. ⌘K toggles it. */
  commandOpen?: boolean;
  onCommandOpenChange?: (open: boolean) => void;
  /** Called for every command picked (navigation included) */
  onCommand?: (item: CommandItem) => void;
  /** Sidebar reduced to icons. The top bar toggle flips it. */
  collapsed?: boolean;
  onCollapsedChange?: (collapsed: boolean) => void;
  /** Profile menu open on mount */
  profileOpen?: boolean;
  /** Workspace menu open on mount */
  workspaceMenuOpen?: boolean;
  /** Extra props for the Profile menu (items, setup, onSelect, onLogout) */
  profileMenu?: Partial<ProfileMenuProps>;
  /** Runs behind the Running now pill. null hides the pill. */
  runs?: BackgroundRun[] | null;
  /** The Ask button. null hides it. */
  ask?: { label: string; shortcut?: string } | null;
  onAsk?: () => void;
  onNotifications?: () => void;
  onSwitchWorkspace?: (workspace: AppShellWorkspace) => void;
  onNewAgent?: () => void;
  onUpgrade?: () => void;
  /** Listen to ⌘K (command menu) and ⌘J (Ask) on the window. Turn off when several shells share a page. */
  hotkeys?: boolean;
  /** Class of the scrolling page area (default padding 24 px top and bottom, 32 px sides) */
  contentClassName?: string;
  className?: string;
};

/**
 * The frame of every signed-in page. The window is a grey tray; the sidebar sits on it and the page
 * sits in a white card with a top bar. Fills its parent: give the parent a height.
 */
export function AppShell({
  active: activeProp = "home",
  onNavigate,
  breadcrumb,
  topBarActions,
  children,
  sidebar,
  setupGuide = null,
  commands = defaultAppShellCommands,
  commandOpen = false,
  onCommandOpenChange,
  onCommand,
  collapsed: collapsedProp = false,
  onCollapsedChange,
  profileOpen = false,
  workspaceMenuOpen = false,
  profileMenu,
  runs = defaultAppShellRuns,
  ask = { label: "Ask Northwind", shortcut: "⌘J" },
  onAsk,
  onNotifications,
  onSwitchWorkspace,
  onNewAgent,
  onUpgrade,
  hotkeys = true,
  contentClassName,
  className,
}: AppShellProps) {
  const data: AppShellSidebarData = { ...defaultAppShellSidebar, ...sidebar };
  const [active, setActive] = useFollow(activeProp);
  const [collapsed, setCollapsedState] = useFollow(collapsedProp);
  const [cmdOpen, setCmdOpenState] = useFollow(commandOpen);
  const [workspace, setWorkspace] = useFollow(data.workspace);
  const [root, setRoot] = useState<HTMLDivElement | null>(null);
  // An open-on-mount command menu must not steal focus (or scroll) from the page around it
  const userOpened = useRef(false);

  const setCollapsed = (v: boolean) => {
    setCollapsedState(v);
    onCollapsedChange?.(v);
  };
  const setCmdOpen = (v: boolean) => {
    if (v) userOpened.current = true;
    setCmdOpenState(v);
    onCommandOpenChange?.(v);
  };
  const navigate = (id: string) => {
    setActive(id);
    onNavigate?.(id);
  };
  const isNavId = (id: string) => [...data.nav, ...data.workspaceNav].some((i) => i.id === id) || data.agents.some((a) => a.id === id);

  const latest = useRef({ cmdOpen, setCmdOpen, onAsk });
  useEffect(() => {
    latest.current = { cmdOpen, setCmdOpen, onAsk };
  });
  useEffect(() => {
    if (!hotkeys) return;
    const onKey = (e: KeyboardEvent) => {
      if (!(e.metaKey || e.ctrlKey)) return;
      const key = e.key.toLowerCase();
      if (key === "k") {
        e.preventDefault();
        latest.current.setCmdOpen(!latest.current.cmdOpen);
      } else if (key === "j" && latest.current.onAsk) {
        e.preventDefault();
        latest.current.onAsk();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [hotkeys]);

  const crumbs = breadcrumb ?? appShellBreadcrumb(active, { ...data, workspace });
  const page = typeof children === "function" ? children(active) : children;

  return (
    <div ref={setRoot} className={"text-body " + cn("relative isolate flex h-full w-full overflow-hidden bg-tray py-2 pr-2 text-ink", className)}>
      <Sidebar
        data={data}
        active={active}
        onNavigate={navigate}
        collapsed={collapsed}
        onSearch={() => setCmdOpen(true)}
        setupGuide={setupGuide}
        profileOpen={profileOpen}
        workspaceMenuOpen={workspaceMenuOpen}
        profileMenu={profileMenu}
        onSwitchWorkspace={(ws) => {
          setWorkspace(ws);
          onSwitchWorkspace?.(ws);
        }}
        onNewAgent={onNewAgent}
        onUpgrade={onUpgrade}
      />

      {/* Main card */}
      <div className="flex min-w-0 flex-1 flex-col overflow-hidden rounded-lg bg-surface shadow-card">
        <header className="flex h-12 shrink-0 items-center gap-3 border-b border-border px-3">
          <Tooltip content={collapsed ? "Expand sidebar" : "Collapse sidebar"}>
            <Button
              variant="ghost"
              iconOnly
              icon={<PanelLeft />}
              aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"}
              aria-expanded={!collapsed}
              onClick={() => setCollapsed(!collapsed)}
            />
          </Tooltip>
          <Breadcrumb items={crumbs} className="min-w-0" />
          <div className="flex-1" />
          {topBarActions}
          {runs && <RunningNow key={runs.map((r) => r.id + r.status).join()} runs={runs} />}
          {ask && (
            <div className="flex items-center gap-1.5">
              <Button size="sm" icon={<Sparkles />} onClick={onAsk}>
                {ask.label}
              </Button>
              {ask.shortcut && <Kbd>{ask.shortcut}</Kbd>}
            </div>
          )}
          <Button variant="ghost" iconOnly icon={<Bell />} aria-label="Notifications" onClick={onNotifications} />
        </header>
        {/* A page given as a function changes with the active id: remount it so each view fades in */}
        <main
          key={typeof children === "function" ? active : undefined}
          className={cn("min-h-0 flex-1 overflow-y-auto px-8 py-6 animate-in fade-in-0 duration-300 motion-reduce:animate-none", contentClassName)}
        >
          {page}
        </main>
      </div>

      {/* Command menu: a non-modal dialog inside the frame, over a scrim */}
      <DialogPrimitive.Root open={cmdOpen} onOpenChange={setCmdOpen} modal={false}>
        <DialogPrimitive.Portal container={root}>
          <div aria-hidden onClick={() => setCmdOpen(false)} className={cn("absolute inset-0 z-40 bg-scrim duration-200 motion-reduce:animate-none", cmdOpen ? "animate-in fade-in-0" : "animate-out fade-out-0 duration-150")} />
          <DialogPrimitive.Content
            aria-describedby={undefined}
            onOpenAutoFocus={(e) => {
              if (!userOpened.current) e.preventDefault();
            }}
            onEscapeKeyDown={(e) => {
              // Escape first clears the query (the menu handles it), then closes
              if ((e.target as HTMLInputElement | null)?.value) e.preventDefault();
            }}
            className="absolute top-[120px] left-1/2 z-50 w-[480px] max-w-[calc(100%-32px)] -translate-x-1/2 outline-none duration-200 ease-[cubic-bezier(0.22,1,0.36,1)] motion-reduce:animate-none data-[state=open]:animate-in data-[state=open]:fade-in-0 data-[state=open]:zoom-in-95 data-[state=open]:slide-in-from-top-1 data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=closed]:zoom-out-[0.98] data-[state=closed]:duration-150 data-[state=closed]:ease-in"
          >
            <DialogPrimitive.Title className="sr-only">Command menu</DialogPrimitive.Title>
            <KeepScroll>
              <CommandMenu
                groups={commands}
                onClose={() => setCmdOpen(false)}
                onSelect={(item) => {
                  onCommand?.(item);
                  if (isNavId(item.id)) navigate(item.id);
                  setCmdOpen(false);
                }}
              />
            </KeepScroll>
          </DialogPrimitive.Content>
        </DialogPrimitive.Portal>
      </DialogPrimitive.Root>
    </div>
  );
}

/* ------------------------------------------------------------------------------------------------
 * AppShellBlock: the Figma block, with its views
 * ----------------------------------------------------------------------------------------------*/

export type AppShellBlockView = "default" | "collapsed" | "command-menu" | "user-menu" | "workspace-menu" | "setup-guide";

export type AppShellBlockProps = Omit<AppShellProps, "children"> & {
  /** The Figma variant to show on mount. Everything stays interactive. */
  view?: AppShellBlockView;
  /** The page. Defaults to the Members page for "members" and a quiet placeholder elsewhere. */
  children?: AppShellProps["children"];
};

/** The App shell block: the shell around the Members page, in one of its Figma views. */
export function AppShellBlock({ view = "default", active = "members", children, sidebar, ...props }: AppShellBlockProps) {
  return (
    <AppShell
      // The 1240 x 720 Figma block shows the five main destinations (Customers lives in the 1440 x 900 shell)
      sidebar={{ nav: defaultAppShellSidebar.nav.filter((i) => i.id !== "customers"), ...sidebar }}
      active={active}
      collapsed={view === "collapsed"}
      commandOpen={view === "command-menu"}
      profileOpen={view === "user-menu"}
      workspaceMenuOpen={view === "workspace-menu"}
      setupGuide={view === "setup-guide" ? defaultAppShellSetup : null}
      {...props}
    >
      {children ?? ((id) => <ShellPage id={id} />)}
    </AppShell>
  );
}

