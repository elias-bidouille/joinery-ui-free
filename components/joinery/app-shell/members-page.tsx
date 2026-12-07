"use client";

import { useState, type ReactNode } from "react";
import { Ellipsis, ListFilter, Plus, Search } from "lucide-react";
import { Avatar } from "@/components/joinery/avatar/avatar";
import { Badge, type BadgeTone } from "@/components/joinery/badge/badge";
import { Button } from "@/components/joinery/button/button";
import { Checkbox } from "@/components/joinery/checkbox/checkbox";
import { EmptyState } from "@/components/joinery/empty-state/empty-state";
import { Input } from "@/components/joinery/input/input";
import { Pagination } from "@/components/joinery/pagination/pagination";
import { SegmentedControl } from "@/components/joinery/segmented-control/segmented-control";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/joinery/table/table";
import { defaultAppShellSidebar, defaultShellMembers, type ShellMember, type ShellMemberStatus } from "./app-shell-data";

const tones: Record<ShellMemberStatus, BadgeTone> = { Active: "success", Invited: "info", Suspended: "warning" };

/** The page heading used by the demo pages: title, muted line, actions on the right. */
function PageHeader({ title, description, actions }: { title: string; description?: string; actions?: ReactNode }) {
  return (
    <div className="flex items-start gap-4">
      <div className="flex min-w-0 flex-1 flex-col gap-0.5">
        <h1 className="text-heading text-ink">{title}</h1>
        {description && <p className="text-body text-muted-foreground">{description}</p>}
      </div>
      {actions && <div className="flex shrink-0 items-center gap-2 pt-3">{actions}</div>}
    </div>
  );
}

/** The Members page shown inside the App shell block (the full table is the Members table block). */
export function MembersPage({ members = defaultShellMembers, total = 64 }: { members?: ShellMember[]; total?: number }) {
  const [query, setQuery] = useState("");
  const [selected, setSelected] = useState<string[]>([]);
  const rows = members.filter((m) => m.name.toLowerCase().includes(query.trim().toLowerCase()));
  const all = rows.length > 0 && rows.every((r) => selected.includes(r.name));

  return (
    <div className="flex flex-col gap-4">
      <PageHeader
        title="Members"
        description={`${total} people in Northwind`}
        actions={
          <>
            <Button>Export</Button>
            <Button variant="primary" icon={<Plus />}>
              Invite members
            </Button>
          </>
        }
      />
      <SegmentedControl
        variant="underline"
        aria-label="Member views"
        items={[
          { value: "all", label: "All members" },
          { value: "admins", label: "Admins" },
          { value: "pending", label: "Pending invites" },
        ]}
        listClassName="gap-6"
      />
      <div className="rounded-xl bg-tray p-1">
        <div className="flex items-center gap-3 pb-1">
          <Input
            size="sm"
            icon={<Search />}
            placeholder="Search members"
            aria-label="Search members"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            className="w-60"
          />
          <Button size="md" icon={<ListFilter />}>
            Filters
          </Button>
          <p className="ml-auto pr-2 text-small text-muted-foreground">
            {selected.length ? `${selected.length} selected` : `${total} members`}
          </p>
        </div>
        <Table
          containerClassName="rounded-none bg-transparent p-0"
          footer={<Pagination total={total} defaultPageSize={8} pageSizes={[]} />}
        >
          <TableHeader>
            <TableRow>
              <TableHead className="w-10 pr-0 pl-3">
                <Checkbox
                  aria-label="Select all"
                  checked={all ? true : selected.length ? "indeterminate" : false}
                  onCheckedChange={() => setSelected(all ? [] : rows.map((r) => r.name))}
                />
              </TableHead>
              <TableHead sort="sortable">Name</TableHead>
              <TableHead>Status</TableHead>
              <TableHead sort="sortable">Role</TableHead>
              <TableHead sort="sortable">Last active</TableHead>
              <TableHead className="w-11" />
            </TableRow>
          </TableHeader>
          <TableBody>
            {rows.map((m, i) => {
              const isSel = selected.includes(m.name);
              return (
                <TableRow
                  key={m.name}
                  selected={isSel}
                  className="animate-in fade-in-0 slide-in-from-bottom-1 duration-300 fill-mode-backwards motion-reduce:animate-none"
                  style={{ animationDelay: `${Math.min(i, 8) * 40}ms` }}
                >
                  <TableCell content="checkbox">
                    <Checkbox
                      aria-label={`Select ${m.name}`}
                      checked={isSel}
                      onCheckedChange={() => setSelected((s) => (isSel ? s.filter((n) => n !== m.name) : [...s, m.name]))}
                    />
                  </TableCell>
                  <TableCell content="user">
                    <div>
                      <Avatar name={m.name} size="md" />
                      {m.name}
                    </div>
                  </TableCell>
                  <TableCell content="badge">
                    <Badge tone={tones[m.status]}>{m.status}</Badge>
                  </TableCell>
                  <TableCell content="muted">{m.role}</TableCell>
                  <TableCell content="muted">{m.lastActive}</TableCell>
                  <TableCell content="actions">
                    <Button variant="ghost" size="sm" iconOnly icon={<Ellipsis />} aria-label={`Actions for ${m.name}`} />
                  </TableCell>
                </TableRow>
              );
            })}
          </TableBody>
        </Table>
      </div>
    </div>
  );
}

/** Page for an id of the shell: Members, or a quiet placeholder for the other destinations. */
export function ShellPage({ id }: { id: string }) {
  if (id === "members") return <MembersPage />;
  const data = defaultAppShellSidebar;
  const item = [...data.nav, ...data.workspaceNav].find((i) => i.id === id);
  const agent = data.agents.find((a) => a.id === id);
  const title = item?.label ?? agent?.name ?? "Northwind";
  return (
    <div className="flex h-full flex-col gap-6">
      <PageHeader title={title} description={agent ? "Runs, schedule and approvals of this agent" : `${title} for the Northwind workspace`} />
      <div className="grid flex-1 place-items-center rounded-xl bg-tray p-1">
        <EmptyState
          framed={false}
          icon={item?.icon ?? <Search />}
          title={`${title} renders here`}
          description="The shell keeps the sidebar, top bar and command menu; each page is passed as children."
        />
      </div>
    </div>
  );
}
