"use client";

import { useId, useState, type ReactNode } from "react";
import { Check, Clock, Monitor, Smartphone, Sparkles } from "lucide-react";
import { cn } from "@/lib/utils";
import { AppShell, type AppShellProps } from "@/components/joinery/app-shell/app-shell";
import { ShellPage } from "@/components/joinery/app-shell/members-page";
import { SettingsLayout, SettingsSection, settingsBreadcrumb, useSettingsForm } from "@/components/joinery/settings-layout/settings-layout";
import { ProviderMark } from "@/components/joinery/sign-in/auth-layout";
import { PasswordField, passwordMessages } from "@/components/joinery/sign-up/sign-up";
import { Avatar } from "@/components/joinery/avatar/avatar";
import { Badge } from "@/components/joinery/badge/badge";
import { Button } from "@/components/joinery/button/button";
import { Input } from "@/components/joinery/input/input";
import { Select } from "@/components/joinery/select/select";
import { Switch } from "@/components/joinery/switch/switch";
import {
  askWhenOptions,
  defaultAccountData,
  defaultProfileCopy,
  defaultProfileValues,
  profileLanguages,
  profileTimezones,
  type ProfileValues,
} from "./profile-settings-data";

export * from "./profile-settings-data";

const isEmail = (v: string) => /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v);

/** Direct children arrive one after the other (40 ms apart, capped at 8). */
const staggerChildren =
  "*:animate-in *:fade-in-0 *:slide-in-from-bottom-1 *:duration-300 *:fill-mode-backwards motion-reduce:*:animate-none " +
  "[&>*:nth-child(2)]:[animation-delay:40ms] [&>*:nth-child(3)]:[animation-delay:80ms] [&>*:nth-child(4)]:[animation-delay:120ms] " +
  "[&>*:nth-child(5)]:[animation-delay:160ms] [&>*:nth-child(6)]:[animation-delay:200ms] [&>*:nth-child(7)]:[animation-delay:240ms] " +
  "[&>*:nth-child(n+8)]:[animation-delay:280ms]";

const popIn = "animate-in zoom-in-50 fade-in-0 duration-200 motion-reduce:animate-none";
const slideIn = "animate-in fade-in-0 slide-in-from-top-1 duration-200 motion-reduce:animate-none";

/* ------------------------------------------------------------------------------------------------
 * Parts
 * ----------------------------------------------------------------------------------------------*/

/** Label (168 px) and control (fills), for the narrower profile column */
export function ProfileRow({ label, description, htmlFor, children, className }: { label: ReactNode; description?: ReactNode; htmlFor?: string; children: ReactNode; className?: string }) {
  return (
    <div className={cn("flex items-start gap-6 px-4 py-3", className)}>
      <div className="flex w-[168px] shrink-0 flex-col gap-0.5 pt-1.5">
        {htmlFor ? (
          <label htmlFor={htmlFor} className="text-body font-medium text-ink">
            {label}
          </label>
        ) : (
          <p className="text-body font-medium text-ink">{label}</p>
        )}
        {description && <p className="text-small text-muted-foreground">{description}</p>}
      </div>
      <div className="flex min-w-0 flex-1 flex-col gap-2">{children}</div>
    </div>
  );
}

function TrayTitle({ title, aside }: { title: string; aside?: string }) {
  return (
    <>
      {title}
      {aside && <span className="ml-2 font-normal text-muted-foreground">{aside}</span>}
    </>
  );
}

/* ------------------------------------------------------------------------------------------------
 * Profile section
 * ----------------------------------------------------------------------------------------------*/

export type ProfileSectionProps = {
  values: ProfileValues;
  saved?: ProfileValues;
  onChange: <K extends keyof ProfileValues>(key: K, value: ProfileValues[K]) => void;
  /** Owner, Admin or Member, shown in the teammates preview */
  role?: string;
  avatarSrc?: string;
  onUploadPhoto?: () => void;
  onRemovePhoto?: () => void;
  copy?: typeof defaultProfileCopy;
};

/** Personal details on the left, personal agent preferences and the teammate preview on the right. */
export function ProfileSection({ values, saved = values, onChange, role = defaultProfileCopy.preview.role, avatarSrc, onUploadPhoto, onRemovePhoto, copy = defaultProfileCopy }: ProfileSectionProps) {
  const id = useId();
  const emailChanged = values.email !== saved.email;
  const emailBad = !isEmail(values.email);
  return (
    <div className="flex items-start gap-8">
      <SettingsSection className="min-w-0 flex-1" title={<TrayTitle title={copy.details.title} aside={copy.details.aside} />}>
        <ProfileRow label={copy.photo.label} description={copy.photo.description}>
          <div className="flex items-center gap-4">
            <Avatar name={values.name} src={avatarSrc} size="lg" className="size-14" />
            <div className="flex flex-col gap-2">
              <div className="flex items-center gap-2">
                <Button size="sm" onClick={onUploadPhoto}>
                  {copy.photo.upload}
                </Button>
                <Button size="sm" variant="ghost" className="text-muted-foreground" onClick={onRemovePhoto}>
                  {copy.photo.remove}
                </Button>
              </div>
              <p className="text-small text-muted-foreground">{copy.photo.hint}</p>
            </div>
          </div>
        </ProfileRow>
        <ProfileRow label="Full name" htmlFor={`${id}-name`}>
          <Input id={`${id}-name`} value={values.name} onChange={(e) => onChange("name", e.target.value)} autoComplete="name" />
        </ProfileRow>
        <ProfileRow label="Email" description={emailChanged ? copy.email.changing : copy.email.description} htmlFor={`${id}-email`}>
          <div className="flex items-center gap-2">
            <Input
              id={`${id}-email`}
              type="email"
              value={values.email}
              invalid={emailBad}
              aria-describedby={emailBad ? `${id}-email-error` : undefined}
              onChange={(e) => onChange("email", e.target.value)}
              autoComplete="email"
            />
            {!emailChanged && (
              <Badge tone="success" className={cn("shrink-0", popIn)}>
                {copy.email.verified}
              </Badge>
            )}
          </div>
          {emailBad && (
            <p id={`${id}-email-error`} className={"text-small " + cn("text-danger", slideIn)}>
              {copy.email.invalid}
            </p>
          )}
        </ProfileRow>
        <ProfileRow label="Job title" htmlFor={`${id}-title`}>
          <Input id={`${id}-title`} value={values.jobTitle} onChange={(e) => onChange("jobTitle", e.target.value)} autoComplete="organization-title" />
        </ProfileRow>
        <ProfileRow label="Timezone" description={copy.timezoneDescription} htmlFor={`${id}-tz`}>
          <Select id={`${id}-tz`} options={profileTimezones} value={values.timezone} onValueChange={(v) => onChange("timezone", v)} className="w-full" />
        </ProfileRow>
        <ProfileRow label="Language" htmlFor={`${id}-lang`}>
          <Select id={`${id}-lang`} options={profileLanguages} value={values.language} onValueChange={(v) => onChange("language", v)} className="w-full" />
        </ProfileRow>
      </SettingsSection>

      <div className={cn("flex w-[320px] shrink-0 flex-col gap-6", staggerChildren)}>
        <SettingsSection
          title={
            <span className="flex items-center gap-2">
              <Sparkles aria-hidden className="size-4 text-muted-foreground" />
              {copy.agents.title}
            </span>
          }
          footer={copy.agents.footer}
          contentClassName="gap-4 p-4"
        >
          <div className="flex flex-col gap-1.5">
            <label htmlFor={`${id}-address`} className="text-body font-medium text-ink">
              How agents address you
            </label>
            <Input id={`${id}-address`} value={values.addressAs} onChange={(e) => onChange("addressAs", e.target.value)} />
            <p className="text-small text-muted-foreground">{copy.agents.addressHint}</p>
          </div>
          <div className="flex flex-col gap-1.5">
            <label htmlFor={`${id}-ask`} className="text-body font-medium text-ink">
              When to ask you
            </label>
            <Select id={`${id}-ask`} options={askWhenOptions} value={values.askWhen} onValueChange={(v) => onChange("askWhen", v)} className="w-full" />
            <p className="text-small text-muted-foreground">{copy.agents.askHint}</p>
          </div>
          <div className="flex flex-col gap-1.5">
            <div className="flex items-center justify-between gap-2">
              <span id={`${id}-quiet`} className="text-body font-medium text-ink">
                {copy.agents.quietTitle}
              </span>
              <Switch aria-labelledby={`${id}-quiet`} checked={values.quietHours} onCheckedChange={(v) => onChange("quietHours", v)} />
            </div>
            <p className="text-small text-muted-foreground">{copy.agents.quietHint}</p>
          </div>
        </SettingsSection>

        <SettingsSection title={copy.preview.title} contentClassName="p-3">
          <div className="flex items-center gap-2.5">
            <Avatar name={values.name} src={avatarSrc} size="lg" />
            <div className="flex min-w-0 flex-1 flex-col">
              <span className="truncate text-body font-medium text-ink">{values.name || "Your name"}</span>
              <span className="truncate text-small text-muted-foreground">{[values.jobTitle, role].filter(Boolean).join(", ")}</span>
            </div>
            <span className="flex shrink-0 items-center gap-1 text-small text-muted-foreground">
              <Clock aria-hidden className="size-3.5" />
              {copy.preview.localTime}
            </span>
          </div>
        </SettingsSection>
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------------------------------------
 * Account section: sign-in and security
 * ----------------------------------------------------------------------------------------------*/

export type AccountSectionProps = {
  data?: typeof defaultAccountData;
  onUpdatePassword?: (current: string, next: string) => Promise<unknown> | void;
  onSignOutSession?: (id: string) => void;
  onManageTwoFactor?: () => void;
  onDisconnect?: (id: string) => void;
};

/** Password with a strength meter, sessions, two-factor and login methods. */
export function AccountSection({ data = defaultAccountData, onUpdatePassword, onSignOutSession, onManageTwoFactor, onDisconnect }: AccountSectionProps) {
  const id = useId();
  const [current, setCurrent] = useState(data.password.current);
  const [next, setNext] = useState(data.password.next);
  const [confirm, setConfirm] = useState(data.password.next);
  const [sessions, setSessions] = useState(data.sessions.items);
  const [logins, setLogins] = useState(data.logins.items);
  const [busy, setBusy] = useState(false);
  const [updated, setUpdated] = useState(false);
  const matches = confirm.length > 0 && confirm === next;

  return (
    <div className="flex items-start gap-8">
      <div className={cn("flex min-w-0 flex-1 flex-col gap-6", staggerChildren)}>
        <SettingsSection
          title={<TrayTitle title={data.password.title} aside={data.password.aside} />}
          contentClassName="gap-4 p-4"
          footer={
            <>
              <span className="flex-1">{data.password.footer}</span>
              <Button
                variant="primary"
                size="sm"
                loading={busy}
                disabled={!matches || !current}
                onClick={async () => {
                  setBusy(true);
                  try {
                    await (onUpdatePassword?.(current, next) ?? new Promise((r) => setTimeout(r, 600)));
                    setUpdated(true);
                    setTimeout(() => setUpdated(false), 1500);
                  } finally {
                    setBusy(false);
                  }
                }}
              >
                {updated ? (
                  <span key="updated" className={"flex items-center gap-1 " + slideIn}>
                    <Check aria-hidden className={cn("size-3.5", popIn)} />
                    Updated
                  </span>
                ) : (
                  data.password.submit
                )}
              </Button>
            </>
          }
        >
          <div className="flex flex-col gap-1.5">
            <label htmlFor={`${id}-current`} className="text-body font-medium text-ink">
              Current password
            </label>
            <Input id={`${id}-current`} type="password" value={current} onChange={(e) => setCurrent(e.target.value)} autoComplete="current-password" />
          </div>
          <PasswordField label="New password" value={next} onChange={setNext} messages={{ ...passwordMessages, strong: data.password.strongMessage }} />
          <div className="flex flex-col gap-1.5">
            <label htmlFor={`${id}-confirm`} className="text-body font-medium text-ink">
              Confirm new password
            </label>
            <Input id={`${id}-confirm`} type="password" value={confirm} invalid={confirm.length > 0 && !matches} onChange={(e) => setConfirm(e.target.value)} autoComplete="new-password" />
            {confirm.length > 0 && (
              <p key={matches ? "match" : "mismatch"} className={"text-small " + cn(matches ? "flex items-center gap-1 text-muted-foreground" : "text-danger", slideIn)}>
                {matches ? (
                  <>
                    <Check aria-hidden className={cn("size-3.5 text-success", popIn)} />
                    {data.password.match}
                  </>
                ) : (
                  "Does not match the new password"
                )}
              </p>
            )}
          </div>
        </SettingsSection>

        <SettingsSection
          title={<TrayTitle title={data.sessions.title} aside={`${sessions.length} active`} />}
          aside={
            <Button variant="ghost" size="sm" className="-my-1 text-muted-foreground">
              {data.sessions.action}
            </Button>
          }
        >
          {sessions.map((s) => (
            <div key={s.id} className="flex h-12 items-center gap-3 rounded-md px-3 transition-colors duration-150 hover:bg-subtle">
              <span aria-hidden className="grid size-7 shrink-0 place-items-center rounded-md bg-subtle text-muted-foreground">
                {s.device === "phone" ? <Smartphone className="size-4" /> : <Monitor className="size-4" />}
              </span>
              <div className="flex min-w-0 flex-1 flex-col">
                <span className="truncate text-body font-medium text-ink">{s.name}</span>
                <span className="truncate text-small text-muted-foreground">{s.place}</span>
              </div>
              {s.current ? (
                <Badge tone="success">{s.when}</Badge>
              ) : (
                <>
                  <span className="text-small text-muted-foreground">{s.when}</span>
                  <Button
                    size="sm"
                    variant="ghost"
                    className="text-muted-foreground"
                    onClick={() => {
                      setSessions((all) => all.filter((x) => x.id !== s.id));
                      onSignOutSession?.(s.id);
                    }}
                  >
                    Sign out
                  </Button>
                </>
              )}
            </div>
          ))}
        </SettingsSection>
      </div>

      <div className={cn("flex w-[320px] shrink-0 flex-col gap-6", staggerChildren)}>
        <SettingsSection
          title={data.twoFactor.title}
          aside={<Badge tone="success">{data.twoFactor.status}</Badge>}
          footer={
            <>
              <span className="flex-1">{data.twoFactor.footer}</span>
              <Button variant="ghost" size="sm" className="text-muted-foreground" onClick={onManageTwoFactor}>
                {data.twoFactor.action}
              </Button>
            </>
          }
        >
          {data.twoFactor.rows.map((r) => (
            <div key={r.id} className="flex flex-col px-3 py-2">
              <span className="text-body font-medium text-ink">{r.name}</span>
              <span className="text-small text-muted-foreground">{r.detail}</span>
            </div>
          ))}
        </SettingsSection>

        <SettingsSection title={<TrayTitle title={data.logins.title} aside={`${logins.length} connected`} />} footer={data.logins.footer}>
          {logins.map((m) => (
            <div key={m.id} className="flex items-center gap-2.5 px-3 py-2">
              {m.mark ? <ProviderMark name={m.mark} /> : null}
              <div className="flex min-w-0 flex-1 flex-col">
                <span className="truncate text-body font-medium text-ink">{m.name}</span>
                {m.detail && <span className="truncate text-small text-muted-foreground">{m.detail}</span>}
              </div>
              {m.primary ? (
                <Badge>Primary</Badge>
              ) : (
                <Button
                  size="sm"
                  variant="ghost"
                  className="text-muted-foreground"
                  disabled={logins.length < 2}
                  onClick={() => {
                    setLogins((all) => all.filter((x) => x.id !== m.id));
                    onDisconnect?.(m.id);
                  }}
                >
                  Disconnect
                </Button>
              )}
            </div>
          ))}
        </SettingsSection>
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------------------------------------
 * ProfileSettingsBlock
 * ----------------------------------------------------------------------------------------------*/

export type ProfileSettingsBlockView = "profile" | "account" | "editing";

export type ProfileSettingsBlockProps = {
  /** The Figma variant: Profile, Account (sign-in and security), or Profile with unsaved and invalid changes */
  view?: ProfileSettingsBlockView;
  /** Saved profile values */
  values?: ProfileValues;
  onSave?: (values: ProfileValues) => Promise<unknown> | void;
  shell?: Partial<AppShellProps>;
};

/** The Profile settings block: SettingsLayout on Profile (or Account) inside the AppShell with Settings active. */
export function ProfileSettingsBlock({ view = "profile", values = defaultProfileValues, onSave, shell }: ProfileSettingsBlockProps) {
  const [section, setSection] = useState<string>(view === "account" ? "account" : "profile");
  const form = useSettingsForm(values, view === "editing" ? { ...values, email: "elena@northwind", jobTitle: "VP of Operations" } : values);
  const n = form.dirty.length;
  const emailOk = isEmail(form.values.email);
  const copy = defaultProfileCopy;

  const header = section === "account" ? defaultAccountData.header : section === "profile" ? copy.header : undefined;
  const content =
    section === "profile" ? (
      <ProfileSection values={form.values} saved={form.saved} onChange={form.set} />
    ) : section === "account" ? (
      <AccountSection />
    ) : (
      <div className="rounded-xl bg-tray p-1">
        <div className="rounded-lg bg-surface p-10 text-center text-body text-muted-foreground shadow-card">This section has its own block.</div>
      </div>
    );

  return (
    <AppShell active="settings" breadcrumb={settingsBreadcrumb(section)} {...shell}>
      {(active) =>
        active === "settings" ? (
          <SettingsLayout
            section={section}
            onSectionChange={setSection}
            header={header}
            saveBar={
              section === "profile" && n > 0
                ? {
                    title: copy.saveBar.title,
                    detail: `${n} ${n === 1 ? "change" : "changes"}${emailOk ? "" : `, ${copy.saveBar.fixEmail}`}`,
                    saving: form.saving,
                    onDiscard: form.discard,
                    onSave: () => {
                      if (emailOk) form.save(onSave);
                    },
                  }
                : null
            }
          >
            {content}
          </SettingsLayout>
        ) : (
          <ShellPage id={active} />
        )
      }
    </AppShell>
  );
}
