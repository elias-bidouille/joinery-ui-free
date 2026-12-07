"use client";

import { useEffect, useLayoutEffect, useRef, useState, type ReactNode } from "react";
import { DropdownMenu as DropdownMenuPrimitive, Popover as PopoverPrimitive } from "radix-ui";
import { Check, ChevronsUpDown, Clock, LifeBuoy, Pause, Plus, Receipt, Search, Sparkles, Wrench, X } from "lucide-react";
import { cn } from "@/lib/utils";
import { Button } from "@/components/joinery/button/button";
import { Kbd } from "@/components/joinery/kbd/kbd";
import { ProfileMenu, type ProfileMenuProps } from "@/components/joinery/profile-menu/profile-menu";
import { SetupGuide, type SetupGroup, type SetupTask } from "@/components/joinery/setup-guide/setup-guide";
import { Spinner } from "@/components/joinery/spinner/spinner";
import { Tooltip } from "@/components/joinery/tooltip/tooltip";
import { defaultSidebarData, type SidebarAgent, type SidebarAgentKind, type SidebarData, type SidebarNavItem, type SidebarWorkspace } from "./sidebar-data";

export * from "./sidebar-data";

/* ------------------------------------------------------------------------------------------------
 * Small parts, exported so other components and blocks draw the same marks
 * ----------------------------------------------------------------------------------------------*/

const EASE = "ease-[cubic-bezier(0.22,1,0.36,1)]";

const markSizes = { 20: "size-5 rounded-sm [&_svg]:h-3 [&_svg]:w-2.5", 28: "size-7 rounded-sm [&_svg]:h-[17px] [&_svg]:w-3.5", 40: "size-10 rounded-md [&_svg]:h-6 [&_svg]:w-5" };

/** The Northwind logo tile: a near-black square with the mark. 20, 28 or 40 px. */
export function BrandMark({ size = 28, className }: { size?: 20 | 28 | 40; className?: string }) {
  return (
    <span aria-hidden className={cn("grid shrink-0 place-items-center bg-primary text-on-primary", markSizes[size], className)}>
      <svg viewBox="0 0 14 17" fill="none">
        <path d="M2.2 15.2V3.4c0-.9 1.1-1.3 1.7-.6l6.2 8.4c.6.8 1.8.4 1.8-.6V1.8" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
    </span>
  );
}

function WorkspaceLogo({ workspace, size }: { workspace: SidebarWorkspace; size: 20 | 28 }) {
  if (workspace.logo) return <>{workspace.logo}</>;
  if (workspace.name.startsWith("Northwind")) return <BrandMark size={size} />;
  return (
    <span
      aria-hidden
      className={
        (size === 20 ? "text-small " : "text-body ") +
        cn("grid shrink-0 place-items-center rounded-sm bg-subtle font-medium text-muted-foreground", size === 20 ? "size-5" : "size-7")
      }
    >
      {workspace.name.charAt(0)}
    </span>
  );
}

const faceIcons: Record<SidebarAgentKind, ReactNode> = {
  billing: <Receipt />,
  ops: <Wrench />,
  support: <LifeBuoy />,
  assistant: <Sparkles />,
};

/** The 20 px agent tile: a soft square with the agent glyph. */
export function AgentFace({ agent, className }: { agent: SidebarAgentKind; className?: string }) {
  return (
    <span aria-hidden className={cn("grid size-5 shrink-0 place-items-center rounded-sm bg-subtle text-muted-foreground [&_svg]:size-3", className)}>
      {faceIcons[agent]}
    </span>
  );
}

const statusLabel = { scheduled: "Scheduled", running: "Running", paused: "Paused", idle: "Idle" } as const;

function AgentStatusIcon({ status }: { status: SidebarAgent["status"] }) {
  if (status === "idle") return null;
  return (
    <span title={statusLabel[status]} className="flex size-3.5 shrink-0 items-center justify-center text-muted-foreground [&_svg]:size-3">
      {status === "running" ? <Spinner size="sm" label={statusLabel.running} /> : status === "paused" ? <Pause aria-label={statusLabel.paused} /> : <Clock aria-label={statusLabel.scheduled} />}
    </span>
  );
}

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

/** False on the first paint, true right after: lets bars fill from 0 on mount. */
function useMounted() {
  const [mounted, setMounted] = useState(false);
  useEffect(() => {
    // A frame after mount so the bar grows from 0; the timeout covers background tabs and
    // captures, where animation frames are paused and the bar would stay empty
    const show = () => setMounted(true);
    const id = requestAnimationFrame(show);
    const t = setTimeout(show, 100);
    return () => {
      cancelAnimationFrame(id);
      clearTimeout(t);
    };
  }, []);
  return mounted;
}

type IndicatorBox = { top: number; left: number; width: number; height: number };

/**
 * Measures the active row (aria-current="page") inside the nav, so one indicator can slide from
 * row to row. Follows the sidebar while it collapses or expands.
 */
function useActiveIndicator(nav: HTMLElement | null, key: string) {
  const [box, setBox] = useState<IndicatorBox | null>(null);
  const [animate, setAnimate] = useState(false);
  useLayoutEffect(() => {
    if (!nav) return;
    const measure = () => {
      const row = nav.querySelector<HTMLElement>('[aria-current="page"]');
      setBox(row ? { top: row.offsetTop, left: row.offsetLeft, width: row.offsetWidth, height: row.offsetHeight } : null);
    };
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(nav);
    for (const row of nav.querySelectorAll("button, a")) ro.observe(row);
    // Slide only after the first placement, so the indicator does not fly in on mount
    const id = requestAnimationFrame(() => setAnimate(true));
    return () => {
      ro.disconnect();
      cancelAnimationFrame(id);
    };
  }, [nav, key]);
  return { box, animate };
}

/* ------------------------------------------------------------------------------------------------
 * Sidebar rows
 * ----------------------------------------------------------------------------------------------*/

const rowFocus = "outline-none focus-visible:ring-2 focus-visible:ring-focus";

/** Press and colour feedback shared by the sidebar rows. */
const rowMotion = "relative transition-[background-color,color,box-shadow,scale] duration-150 active:scale-[0.98] motion-reduce:transition-none";

function NavRow({
  item,
  active,
  collapsed,
  indicator,
  onSelect,
}: {
  item: SidebarNavItem;
  active: boolean;
  collapsed: boolean;
  /** The sliding indicator draws the active fill; until it is measured the row draws its own. */
  indicator: boolean;
  onSelect: (id: string) => void;
}) {
  const className =
    "text-body " +
    cn(
      "flex h-7 shrink-0 items-center rounded-md [&_svg]:size-4 [&_svg]:shrink-0",
      rowMotion,
      rowFocus,
      collapsed ? "w-7 justify-center" : "w-full gap-2 px-2 text-left",
      active ? cn("font-medium text-ink", !indicator && "bg-surface shadow-card") : "text-muted-foreground hover:bg-subtle hover:text-ink",
    );
  const inner = (
    <>
      <span className={cn("flex transition-colors duration-150", active ? "text-ink" : "text-muted-foreground")}>{item.icon}</span>
      {!collapsed && <span className="min-w-0 flex-1 truncate">{item.label}</span>}
      {!collapsed && item.count !== undefined && <span className="text-small font-normal text-muted-foreground tabular-nums">{item.count}</span>}
    </>
  );
  const props = {
    "aria-current": active ? ("page" as const) : undefined,
    "aria-label": collapsed ? item.label : undefined,
    className,
    onClick: () => onSelect(item.id),
  };
  const row = item.href ? (
    <a href={item.href} {...props}>
      {inner}
    </a>
  ) : (
    <button type="button" {...props}>
      {inner}
    </button>
  );
  return collapsed ? (
    <Tooltip content={item.count !== undefined ? `${item.label}, ${item.count}` : item.label} side="right">
      {row}
    </Tooltip>
  ) : (
    row
  );
}

function AgentRow({
  agent,
  active,
  collapsed,
  indicator,
  onSelect,
}: {
  agent: SidebarAgent;
  active: boolean;
  collapsed: boolean;
  indicator: boolean;
  onSelect: (id: string) => void;
}) {
  const row = (
    <button
      type="button"
      aria-current={active ? "page" : undefined}
      aria-label={collapsed ? `${agent.name}, ${statusLabel[agent.status].toLowerCase()}` : undefined}
      onClick={() => onSelect(agent.id)}
      className={
        "text-body " +
        cn(
          "flex h-7 shrink-0 items-center rounded-md text-ink",
          rowMotion,
          rowFocus,
          collapsed ? "w-7 justify-center" : "w-full gap-2.5 px-2 text-left",
          active ? cn("font-medium", !indicator && "bg-surface shadow-card") : "hover:bg-subtle",
        )
      }
    >
      <AgentFace agent={agent.agent} />
      {!collapsed && <span className="min-w-0 flex-1 truncate">{agent.name}</span>}
      {!collapsed && <AgentStatusIcon status={agent.status} />}
    </button>
  );
  return collapsed ? (
    <Tooltip content={`${agent.name}, ${statusLabel[agent.status].toLowerCase()}`} side="right">
      {row}
    </Tooltip>
  ) : (
    row
  );
}

function GroupLabel({ label, action }: { label: string; action?: ReactNode }) {
  return (
    <div className="flex h-8 shrink-0 items-end gap-2 px-2 pb-1">
      <p className="min-w-0 flex-1 truncate text-small text-muted-foreground">{label}</p>
      {action}
    </div>
  );
}

function Divider() {
  return (
    <div aria-hidden className="flex h-1.5 shrink-0 items-center">
      <span className="h-px w-full bg-border" />
    </div>
  );
}

/* ------------------------------------------------------------------------------------------------
 * Workspace switcher and menu
 * ----------------------------------------------------------------------------------------------*/

function WorkspaceSwitcher({
  workspace,
  workspaces,
  email,
  collapsed,
  open,
  onOpenChange,
  onSwitch,
  onNewWorkspace,
  onManageWorkspaces,
}: {
  workspace: SidebarWorkspace;
  workspaces: SidebarWorkspace[];
  email: string;
  collapsed: boolean;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSwitch: (ws: SidebarWorkspace) => void;
  onNewWorkspace?: () => void;
  onManageWorkspaces?: () => void;
}) {
  return (
    <DropdownMenuPrimitive.Root open={open} onOpenChange={onOpenChange} modal={false}>
      <DropdownMenuPrimitive.Trigger
        aria-label={`Switch workspace, current ${workspace.name}`}
        className={cn(
          "flex h-12 shrink-0 items-center rounded-md transition-colors hover:bg-subtle data-[state=open]:bg-subtle",
          rowFocus,
          collapsed ? "w-7 justify-center" : "w-full gap-2.5 pr-2 pl-1.5 text-left",
        )}
      >
        <WorkspaceLogo workspace={workspace} size={28} />
        {!collapsed && (
          <>
            <span className="flex min-w-0 flex-1 flex-col">
              <span className="truncate text-body font-medium text-ink">{workspace.name}</span>
              <span className="truncate text-small text-muted-foreground">{workspace.plan}</span>
            </span>
            <ChevronsUpDown aria-hidden className="size-3.5 shrink-0 text-muted-foreground" />
          </>
        )}
      </DropdownMenuPrimitive.Trigger>
      {/* No portal: the menu stays inside the shell frame, so it scales and clips with it */}
      <DropdownMenuPrimitive.Content
        align="start"
        sideOffset={4}
        alignOffset={-4}
        className="z-50 flex w-[232px] flex-col rounded-xl bg-tray p-1 shadow-popover outline-none data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=closed]:zoom-out-95 data-[state=open]:animate-in data-[state=open]:fade-in-0 data-[state=open]:zoom-in-95"
      >
        <div className="flex items-center gap-2 pt-1.5 pr-2 pb-2 pl-2.5">
          <DropdownMenuPrimitive.Label className="text-small font-medium text-ink">Workspaces</DropdownMenuPrimitive.Label>
          <span className="ml-auto truncate text-small text-muted-foreground">{email}</span>
        </div>
        <DropdownMenuPrimitive.RadioGroup
          value={workspace.id}
          onValueChange={(id) => {
            const ws = workspaces.find((w) => w.id === id);
            if (ws) onSwitch(ws);
          }}
          className="flex flex-col gap-px rounded-lg bg-surface p-1 shadow-card"
        >
          {workspaces.map((ws) => (
            <DropdownMenuPrimitive.RadioItem
              key={ws.id}
              value={ws.id}
              className="flex h-12 cursor-default items-center gap-2.5 rounded-md px-2 py-1.5 outline-none select-none data-highlighted:bg-subtle"
            >
              <WorkspaceLogo workspace={ws} size={20} />
              <span className="flex min-w-0 flex-1 flex-col">
                <span className="truncate text-body font-medium text-ink">{ws.name}</span>
                <span className="truncate text-small text-muted-foreground">{ws.meta ?? ws.plan}</span>
              </span>
              {ws.id === workspace.id ? (
                <DropdownMenuPrimitive.ItemIndicator>
                  <Check aria-hidden className="size-4 text-ink" />
                </DropdownMenuPrimitive.ItemIndicator>
              ) : (
                ws.shortcut && <span className="text-small text-placeholder">{ws.shortcut}</span>
              )}
            </DropdownMenuPrimitive.RadioItem>
          ))}
        </DropdownMenuPrimitive.RadioGroup>
        <div className="flex items-center justify-between px-0.5 pt-1.5 pb-0.5">
          <DropdownMenuPrimitive.Item asChild onSelect={onNewWorkspace}>
            <Button variant="ghost" size="sm" icon={<Plus />} className="data-highlighted:before:bg-subtle">
              New workspace
            </Button>
          </DropdownMenuPrimitive.Item>
          <DropdownMenuPrimitive.Item asChild onSelect={onManageWorkspaces}>
            <Button variant="ghost" size="sm" className="data-highlighted:before:bg-subtle">
              Manage
            </Button>
          </DropdownMenuPrimitive.Item>
        </div>
      </DropdownMenuPrimitive.Content>
    </DropdownMenuPrimitive.Root>
  );
}

/* ------------------------------------------------------------------------------------------------
 * Credits card and docked setup guide
 * ----------------------------------------------------------------------------------------------*/

function CreditsCard({ credits, onAction }: { credits: NonNullable<SidebarData["credits"]>; onAction?: () => void }) {
  const pct = Math.round((Math.min(credits.used, credits.total) / Math.max(credits.total, 1)) * 100);
  const shown = useMounted();
  return (
    <div className="flex flex-col gap-2 rounded-lg bg-surface px-3 pt-2.5 pb-3 shadow-card">
      <div className="flex items-center justify-between">
        <p className="text-small font-medium text-ink">{credits.label}</p>
        <p className="text-small text-muted-foreground tabular-nums">{pct}%</p>
      </div>
      <div
        role="progressbar"
        aria-label={credits.label}
        aria-valuemin={0}
        aria-valuemax={credits.total}
        aria-valuenow={credits.used}
        className="h-1 overflow-hidden rounded-full bg-border"
      >
        <div className={cn("h-full rounded-full bg-ink transition-[width] duration-700 motion-reduce:transition-none", EASE)} style={{ width: shown ? `${pct}%` : 0 }} />
      </div>
      <p className="text-small text-muted-foreground">{credits.note}</p>
      {credits.actionLabel && (
        <Button size="sm" className="w-full" onClick={onAction}>
          {credits.actionLabel}
        </Button>
      )}
    </div>
  );
}

function SetupDock({ groups, onGroupsChange, onDismiss }: { groups: SetupGroup[]; onGroupsChange: (g: SetupGroup[]) => void; onDismiss: () => void }) {
  const [open, setOpen] = useState(false);
  const all = groups.flatMap((g) => g.tasks.map((t) => ({ ...t, group: g.id })));
  const done = all.filter((t) => t.done).length;
  const next = all.find((t) => !t.done);
  const setTask = (groupId: string, task: SetupTask, value: boolean) =>
    onGroupsChange(groups.map((g) => (g.id === groupId ? { ...g, tasks: g.tasks.map((t) => (t.id === task.id ? { ...t, done: value } : t)) } : g)));

  return (
    <PopoverPrimitive.Root open={open} onOpenChange={setOpen}>
      <PopoverPrimitive.Anchor asChild>
        <div className="flex flex-col rounded-xl bg-tray p-1 shadow-card">
          <div className="flex h-[34px] items-center gap-2 pt-1 pr-1 pb-1.5 pl-3">
            <PopoverPrimitive.Trigger className={"text-body font-medium " + cn("rounded-sm text-ink hover:underline", rowFocus)}>Setup guide</PopoverPrimitive.Trigger>
            <p className="flex-1 text-small text-muted-foreground tabular-nums">
              {done} of {all.length} done
            </p>
            <Button variant="ghost" size="sm" iconOnly icon={<X />} aria-label="Hide setup guide" onClick={onDismiss} />
          </div>
          <div className="flex flex-col gap-0.5 rounded-lg bg-surface p-1.5 shadow-card">
            <div className="px-1.5 pt-1.5 pb-2">
              <div role="progressbar" aria-label="Setup guide" aria-valuemin={0} aria-valuemax={all.length} aria-valuenow={done} className="h-1 overflow-hidden rounded-full bg-border">
                <div className={cn("h-full rounded-full bg-info transition-[width] duration-500 motion-reduce:transition-none", EASE)} style={{ width: `${(done / Math.max(all.length, 1)) * 100}%` }} />
              </div>
            </div>
            <div className="flex h-[30px] items-center gap-2.5 rounded-md bg-subtle px-2.5">
              {next ? (
                <>
                  <button
                    type="button"
                    role="checkbox"
                    aria-checked={false}
                    aria-label={`Mark "${next.label}" done`}
                    onClick={() => setTask(next.group, next, true)}
                    className={cn("size-4 shrink-0 rounded-full border-[1.5px] border-ink transition-colors hover:bg-surface", rowFocus)}
                  />
                  <button
                    key={next.id}
                    type="button"
                    onClick={() => setOpen(true)}
                    className={"text-body " + cn("min-w-0 flex-1 truncate rounded-sm text-left text-ink animate-in fade-in-0 slide-in-from-bottom-1 duration-300 motion-reduce:animate-none", EASE, rowFocus)}
                  >
                    {next.label}
                  </button>
                </>
              ) : (
                <>
                  <span aria-hidden className="grid size-4 shrink-0 place-items-center rounded-full bg-info text-on-primary animate-in zoom-in-50 fade-in-0 duration-200 motion-reduce:animate-none">
                    <Check strokeWidth={3} className="size-2.5" />
                  </span>
                  <span className="min-w-0 flex-1 truncate text-body text-muted-foreground">All set</span>
                </>
              )}
            </div>
          </div>
        </div>
      </PopoverPrimitive.Anchor>
      <PopoverPrimitive.Content
        side="right"
        align="end"
        sideOffset={12}
        className="z-50 w-[320px] rounded-xl shadow-popover outline-none data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=open]:animate-in data-[state=open]:fade-in-0 data-[state=open]:slide-in-from-left-1"
      >
        <SetupGuide
          groups={groups}
          onTaskChange={(task, value) => {
            const group = groups.find((g) => g.tasks.some((t) => t.id === task.id));
            if (group) setTask(group.id, task, value);
          }}
          onClose={() => setOpen(false)}
        />
      </PopoverPrimitive.Content>
    </PopoverPrimitive.Root>
  );
}

/* ------------------------------------------------------------------------------------------------
 * User row with the Profile menu
 * ----------------------------------------------------------------------------------------------*/

function UserRow({
  user,
  collapsed,
  open,
  onOpenChange,
  profileMenu,
}: {
  user: SidebarData["user"];
  collapsed: boolean;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  profileMenu?: Partial<ProfileMenuProps>;
}) {
  // The avatar is the menu trigger; the rest of the row toggles it too.
  const wasOpen = useRef(false);
  const menu = (
    <ProfileMenu
      name={user.name}
      email={user.email}
      avatarSrc={user.avatarSrc}
      side="top"
      align="start"
      {...profileMenu}
      open={open}
      onOpenChange={onOpenChange}
    />
  );
  if (collapsed) return <div className="flex h-11 shrink-0 items-center justify-center">{menu}</div>;
  return (
    <div className="flex h-12 shrink-0 items-center gap-2 rounded-md px-2 py-1.5 transition-colors hover:bg-subtle has-[[data-state=open]]:bg-subtle">
      {menu}
      <button
        type="button"
        tabIndex={-1}
        aria-hidden
        onPointerDown={() => (wasOpen.current = open)}
        onClick={() => onOpenChange(!wasOpen.current)}
        className="flex min-w-0 flex-1 items-center gap-2 self-stretch text-left outline-none"
      >
        <span className="flex min-w-0 flex-1 flex-col">
          <span className="truncate text-body font-medium text-ink">{user.name}</span>
          <span className="truncate text-small text-muted-foreground">{user.email}</span>
        </span>
        <ChevronsUpDown className="size-3.5 shrink-0 text-muted-foreground" />
      </button>
    </div>
  );
}

/* ------------------------------------------------------------------------------------------------
 * Sidebar
 * ----------------------------------------------------------------------------------------------*/

export type SidebarProps = {
  /** Sidebar data, merged over the Northwind defaults */
  data?: Partial<SidebarData>;
  /** Id of the current page: a nav, workspace nav or agent id. Controlled; pair it with onNavigate. */
  active?: string;
  /** Starting page when `active` is not passed. Clicks then update it locally. */
  defaultActive?: string;
  /** Called when a nav row, an agent or a Profile menu link whose id is a nav id is picked */
  onNavigate?: (id: string) => void;
  /** Reduced to 44 px of icons with tooltips. Controlled: the sidebar has no toggle of its own. */
  collapsed?: boolean;
  /** Starting state when `collapsed` is not passed */
  defaultCollapsed?: boolean;
  /** The search field (or the search icon when collapsed) was clicked: open your command menu */
  onSearch?: () => void;
  /** Hint in the search field and its tooltip. null hides it. */
  searchShortcut?: string | null;
  /** Docks the Setup guide in place of the credits card, until dismissed. null or omitted hides it. */
  setupGuide?: SetupGroup[] | null;
  /** Profile menu open on mount */
  profileOpen?: boolean;
  /** Workspace menu open on mount */
  workspaceMenuOpen?: boolean;
  /** Extra props for the Profile menu (items, setup, onSelect, onLogout) */
  profileMenu?: Partial<ProfileMenuProps>;
  onSwitchWorkspace?: (workspace: SidebarWorkspace) => void;
  onNewWorkspace?: () => void;
  onManageWorkspaces?: () => void;
  onNewAgent?: () => void;
  onUpgrade?: () => void;
  className?: string;
};

/**
 * The navigation column of a signed-in product: workspace switcher, search, main nav with a sliding
 * active fill, agents with their status, workspace pages, credits or setup guide, and the user row.
 * Transparent: it sits on the tray of the app. Fills its parent's height.
 */
export function Sidebar({
  data: dataProp,
  active: activeProp,
  defaultActive = "home",
  onNavigate,
  collapsed: collapsedProp,
  defaultCollapsed = false,
  onSearch,
  searchShortcut = "⌘K",
  setupGuide = null,
  profileOpen = false,
  workspaceMenuOpen = false,
  profileMenu,
  onSwitchWorkspace,
  onNewWorkspace,
  onManageWorkspaces,
  onNewAgent,
  onUpgrade,
  className,
}: SidebarProps) {
  const data: SidebarData = { ...defaultSidebarData, ...dataProp };
  const [activeState, setActiveState] = useState(defaultActive);
  const active = activeProp ?? activeState;
  const collapsed = collapsedProp ?? defaultCollapsed;
  const [profile, setProfile] = useFollow(profileOpen);
  const [wsMenu, setWsMenu] = useFollow(workspaceMenuOpen);
  const [workspace, setWorkspace] = useFollow(data.workspace);
  const [setup, setSetup] = useFollow(setupGuide);
  const [nav, setNav] = useState<HTMLElement | null>(null);
  const indicator = useActiveIndicator(nav, `${active}|${collapsed}|${data.nav.length}|${data.agents.length}|${data.workspaceNav.length}`);
  const hasIndicator = indicator.box !== null;

  const navigate = (id: string) => {
    setActiveState(id);
    onNavigate?.(id);
  };
  const isNavId = (id: string) => [...data.nav, ...data.workspaceNav].some((i) => i.id === id) || data.agents.some((a) => a.id === id);

  return (
    <aside
      aria-label="Sidebar"
      // text-body outside cn: tailwind-merge would read it as a colour and drop it against text-ink
      className={"text-body " + cn("flex h-full shrink-0 flex-col gap-0.5 px-2 text-ink transition-[width] duration-200 ease-out", collapsed ? "w-11" : "w-60", className)}
    >
      <WorkspaceSwitcher
        workspace={workspace}
        workspaces={data.workspaces}
        email={data.user.email}
        collapsed={collapsed}
        open={wsMenu}
        onOpenChange={setWsMenu}
        onSwitch={(ws) => {
          setWorkspace(ws);
          onSwitchWorkspace?.(ws);
        }}
        onNewWorkspace={onNewWorkspace}
        onManageWorkspaces={onManageWorkspaces}
      />

      {!collapsed && (
        <div className="shrink-0 pt-0.5 pb-1.5">
          <button
            type="button"
            onClick={onSearch}
            aria-haspopup="dialog"
            className={cn("flex h-[30px] w-full items-center gap-2 rounded-md bg-surface pr-1.5 pl-2 text-left shadow-card transition-colors hover:bg-subtle", rowFocus)}
          >
            <Search aria-hidden className="size-3.5 shrink-0 text-muted-foreground" />
            <span className="min-w-0 flex-1 truncate text-body text-placeholder">Search</span>
            {searchShortcut && <Kbd>{searchShortcut}</Kbd>}
          </button>
        </div>
      )}

      <nav ref={setNav} aria-label="Main" className="relative -mx-2 flex min-h-0 flex-1 flex-col gap-0.5 overflow-y-auto px-2 [scrollbar-width:none]">
        {/* The active fill: one surface that slides between rows */}
        {indicator.box && (
          <span
            aria-hidden
            className={cn(
              "pointer-events-none absolute rounded-md bg-surface shadow-card",
              indicator.animate && "transition-[top,left,width,height] duration-300 motion-reduce:transition-none",
              EASE,
            )}
            style={indicator.box}
          />
        )}
        <div className={cn("flex shrink-0 flex-col gap-0.5", collapsed ? "pt-2" : "pt-1")}>
          {collapsed && (
            <Tooltip content="Search" shortcut={searchShortcut ?? undefined} side="right">
              <button
                type="button"
                aria-label="Search"
                onClick={onSearch}
                className={cn("flex size-7 shrink-0 items-center justify-center rounded-md text-muted-foreground transition-colors hover:bg-subtle hover:text-ink", rowFocus)}
              >
                <Search className="size-4" />
              </button>
            </Tooltip>
          )}
          {data.nav.map((item) => (
            <NavRow key={item.id} item={item} active={active === item.id} collapsed={collapsed} indicator={hasIndicator} onSelect={navigate} />
          ))}
        </div>

        {data.agents.length > 0 && (
          <div className="flex shrink-0 flex-col gap-0.5">
            {collapsed ? (
              <Divider />
            ) : (
              <GroupLabel
                label={data.agentsLabel}
                action={
                  <button
                    type="button"
                    aria-label="New agent"
                    onClick={onNewAgent}
                    className={cn("-mr-1 grid size-5 place-items-center rounded-sm text-muted-foreground transition-colors hover:bg-subtle hover:text-ink", rowFocus)}
                  >
                    <Plus className="size-3" />
                  </button>
                }
              />
            )}
            {data.agents.map((agent) => (
              <AgentRow key={agent.id} agent={agent} active={active === agent.id} collapsed={collapsed} indicator={hasIndicator} onSelect={navigate} />
            ))}
          </div>
        )}

        {data.workspaceNav.length > 0 && (
          <div className={cn("flex shrink-0 flex-col gap-0.5", collapsed && "pt-2")}>
            {collapsed ? <Divider /> : <GroupLabel label={data.workspaceLabel} />}
            {data.workspaceNav.map((item) => (
              <NavRow key={item.id} item={item} active={active === item.id} collapsed={collapsed} indicator={hasIndicator} onSelect={navigate} />
            ))}
          </div>
        )}
      </nav>

      {!collapsed && (setup ? (
        <div className="shrink-0 pb-2">
          <SetupDock groups={setup} onGroupsChange={setSetup} onDismiss={() => setSetup(null)} />
        </div>
      ) : data.credits ? (
        <div className="shrink-0 pb-2">
          <CreditsCard credits={data.credits} onAction={onUpgrade} />
        </div>
      ) : null)}

      <UserRow user={data.user} collapsed={collapsed} open={profile} onOpenChange={setProfile} profileMenu={{ onSelect: (item) => isNavId(item.id) && navigate(item.id), ...profileMenu }} />
    </aside>
  );
}
