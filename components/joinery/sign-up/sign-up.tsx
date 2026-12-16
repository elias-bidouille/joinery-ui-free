"use client";

import { useId, useState, type FormEvent, type ReactNode } from "react";
import { Building2, Check, ChevronLeft, ChevronRight, Eye, EyeOff } from "lucide-react";
import { motion } from "motion/react";
import { cn } from "@/lib/utils";
import { BrandMark } from "@/components/joinery/app-shell/app-shell";
import { AuthAsideHead, AuthDivider, AuthHead, AuthLayout, AuthLegal, ProviderButtons } from "@/components/joinery/sign-in/auth-layout";
import { Avatar } from "@/components/joinery/avatar/avatar";
import { Badge } from "@/components/joinery/badge/badge";
import { Button } from "@/components/joinery/button/button";
import { Field } from "@/components/joinery/field/field";
import { FieldSuggestion } from "@/components/joinery/field-suggestion/field-suggestion";
import { Input, controlClassName } from "@/components/joinery/input/input";
import { SegmentedControl } from "@/components/joinery/segmented-control/segmented-control";
import { Select } from "@/components/joinery/select/select";
import { Switch } from "@/components/joinery/switch/switch";
import { TagInput } from "@/components/joinery/tag-input/tag-input";
import { defaultSignUpData, defaultSignUpValues, type SignUpData, type SignUpStep, type SignUpValues } from "./sign-up-data";

export * from "./sign-up-data";

const focusRing = "outline-none focus-visible:ring-2 focus-visible:ring-focus";
const EASE = "ease-[cubic-bezier(0.22,1,0.36,1)]";

/** Direct children arrive one after the other (40 ms apart, capped at 8). */
const staggerChildren =
  "*:animate-in *:fade-in-0 *:slide-in-from-bottom-1 *:duration-300 *:fill-mode-backwards motion-reduce:*:animate-none " +
  "[&>*:nth-child(2)]:[animation-delay:40ms] [&>*:nth-child(3)]:[animation-delay:80ms] [&>*:nth-child(4)]:[animation-delay:120ms] " +
  "[&>*:nth-child(5)]:[animation-delay:160ms] [&>*:nth-child(6)]:[animation-delay:200ms] [&>*:nth-child(7)]:[animation-delay:240ms] " +
  "[&>*:nth-child(n+8)]:[animation-delay:280ms]";
const fill = (text: string, values: Record<string, string>) => text.replace(/\{(\w+)\}/g, (_, k: string) => values[k] ?? "");
const capitalize = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);
const slugify = (s: string) => s.toLowerCase().trim().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
const listNames = (names: string[]) => (names.length <= 1 ? (names[0] ?? "") : `${names.slice(0, -1).join(", ")} and ${names[names.length - 1]}`);

/* ------------------------------------------------------------------------------------------------
 * Parts
 * ----------------------------------------------------------------------------------------------*/

/** "Step 2 of 4" with the step name and four bars */
export function SignUpSteps({ steps, current }: { steps: { id: string; label: string }[]; current: number }) {
  return (
    <div className="flex flex-col gap-2">
      <div className="flex items-center justify-between text-small text-muted-foreground">
        <span>
          Step {current + 1} of {steps.length}
        </span>
        <span>{steps[current]?.label}</span>
      </div>
      <div className="flex gap-1" role="progressbar" aria-label="Sign up progress" aria-valuemin={1} aria-valuemax={steps.length} aria-valuenow={current + 1}>
        {steps.map((s, i) => (
          <span key={s.id} className="h-1 flex-1 overflow-hidden rounded-full bg-border">
            <span
              className={cn(
                "block h-full origin-left rounded-full bg-primary transition-transform duration-500 motion-reduce:transition-none",
                EASE,
                i <= current ? "scale-x-100" : "scale-x-0",
              )}
              style={{ transitionDelay: i <= current ? `${Math.max(0, i - current + 1) * 80}ms` : "0ms" }}
            />
          </span>
        ))}
      </div>
    </div>
  );
}

export type PasswordStrength = "empty" | "weak" | "fair" | "strong";

/** 0 to 4: 12+ characters, a number, a symbol, 16+ characters or mixed case */
export function passwordScore(value: string) {
  if (!value) return 0;
  let score = 0;
  if (value.length >= 12) score++;
  if (/\d/.test(value)) score++;
  if (/[^A-Za-z0-9]/.test(value)) score++;
  if (value.length >= 16 || (/[a-z]/.test(value) && /[A-Z]/.test(value))) score++;
  return Math.max(1, score);
}

const strengthOf = (score: number): PasswordStrength => (score === 0 ? "empty" : score <= 2 ? "weak" : score === 3 ? "fair" : "strong");

export const passwordMessages: Record<PasswordStrength, string> = {
  empty: "Use 12 or more characters with a number or a symbol.",
  weak: "Weak: add a number or a symbol.",
  fair: "Fair: add a symbol or a few more characters.",
  strong: "Strong password.",
};

/** Password input with a show toggle, a four-bar meter and what to add */
export function PasswordField({ value, onChange, label = "Password", placeholder = "At least 12 characters", messages = passwordMessages }: { value: string; onChange: (v: string) => void; label?: string; placeholder?: string; messages?: Record<PasswordStrength, string> }) {
  const id = useId();
  const [shown, setShown] = useState(false);
  const score = passwordScore(value);
  const strength = strengthOf(score);
  return (
    <div className="flex flex-col gap-1.5">
      <label htmlFor={id} className="w-fit text-body font-medium text-ink">
        {label}
      </label>
      <div className={"text-body " + cn(controlClassName, "flex h-8 items-center gap-1.5 pr-1 pl-2.5")}>
        <input
          id={id}
          type={shown ? "text" : "password"}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          placeholder={placeholder}
          autoComplete="new-password"
          aria-describedby={`${id}-help`}
          className="h-full min-w-0 flex-1 bg-transparent text-body text-ink outline-none placeholder:text-placeholder"
        />
        <Button variant="ghost" size="sm" iconOnly icon={shown ? <EyeOff /> : <Eye />} aria-label={shown ? "Hide password" : "Show password"} aria-pressed={shown} onClick={() => setShown(!shown)} />
      </div>
      <div aria-hidden className="flex gap-1 pt-0.5">
        {[0, 1, 2, 3].map((i) => (
          <span key={i} className="h-1 flex-1 overflow-hidden rounded-full bg-border">
            <span
              className={cn("block h-full origin-left rounded-full bg-ink transition-transform duration-300 motion-reduce:transition-none", EASE, i < score ? "scale-x-100" : "scale-x-0")}
            />
          </span>
        ))}
      </div>
      <p key={strength} id={`${id}-help`} aria-live="polite" className="text-small text-muted-foreground animate-in fade-in-0 duration-200 motion-reduce:animate-none">
        {messages[strength]}
      </p>
    </div>
  );
}

function FormActions({ onBack, children }: { onBack: () => void; children: ReactNode }) {
  return (
    <div className="flex gap-2 pt-1">
      <Button size="lg" icon={<ChevronLeft />} onClick={onBack}>
        Back
      </Button>
      {children}
    </div>
  );
}

/* ------------------------------------------------------------------------------------------------
 * Preview: the workspace card that fills in step by step
 * ----------------------------------------------------------------------------------------------*/

export type SignUpPreviewProps = {
  data?: SignUpData;
  values: SignUpValues;
  /** Workspace name and URL to show while the fields are empty (the suggestions) */
  suggested?: { workspace?: string; url?: string };
  /** Show the invites as members */
  showInvites?: boolean;
};

export function SignUpPreview({ data = defaultSignUpData, values, suggested, showInvites }: SignUpPreviewProps) {
  const name = values.workspace || suggested?.workspace || "";
  const url = values.url || suggested?.url || "";
  const invites = showInvites ? values.invites : [];
  const nameOf = (email: string) => data.people[email] ?? capitalize(email.split("@")[0]);
  return (
    <div className="flex flex-1 flex-col items-center justify-center gap-8 px-10 pb-10">
      <AuthAsideHead align="center" title={data.preview.title} body={data.preview.body} />
      <div className="flex w-[440px] flex-col rounded-lg bg-surface shadow-card">
        <div className="flex items-center gap-3 px-5 pt-5 pb-4">
          {name ? (
            <BrandMark size={40} className="animate-in fade-in-0 zoom-in-90 duration-300 motion-reduce:animate-none" />
          ) : (
            <span aria-hidden className="grid size-10 shrink-0 place-items-center rounded-lg bg-tray text-muted-foreground">
              <Building2 className="size-[18px]" />
            </span>
          )}
          <div className="flex min-w-0 flex-1 flex-col gap-0.5">
            <p className={cn("truncate text-title", name ? "text-ink" : "text-placeholder")}>{name || "Your workspace"}</p>
            <p className={cn("truncate text-small", url ? "text-muted-foreground" : "text-placeholder")}>{url || `${data.host}your-workspace`}</p>
          </div>
          <Badge>{data.preview.badge}</Badge>
        </div>
        <div className="flex flex-col px-5 pt-1 pb-3.5">
          <div className="flex h-7 items-center justify-between text-small">
            <span className="font-medium text-muted-foreground">Members</span>
            <span className="text-muted-foreground">
              1 member{invites.length ? `, ${invites.length} invited` : ""}
            </span>
          </div>
          <ul className="flex flex-col">
            <li className="flex h-8 items-center gap-2.5 animate-in fade-in-0">
              <Avatar name={values.name || "You"} size="md" />
              <span className="truncate text-body text-ink">{values.name || "You"}</span>
              <span className="truncate text-small text-muted-foreground">{values.email}</span>
              <span className="ml-auto shrink-0 text-small text-muted-foreground">{data.preview.owner}</span>
            </li>
            {invites.map((email) => (
              <li key={email} className="flex h-8 items-center gap-2.5 animate-in fade-in-0 slide-in-from-top-1">
                <Avatar name={nameOf(email)} size="md" />
                <span className="truncate text-body text-ink">{nameOf(email)}</span>
                <span className="truncate text-small text-muted-foreground">{email}</span>
                <Badge className="ml-auto shrink-0">{data.preview.invited}</Badge>
              </li>
            ))}
          </ul>
        </div>
      </div>
      <p className="text-small text-muted-foreground">{data.preview.trial}</p>
    </div>
  );
}

/* ------------------------------------------------------------------------------------------------
 * SignUpBlock
 * ----------------------------------------------------------------------------------------------*/

export type SignUpBlockProps = {
  /** Step on mount: account, workspace, invite or done. The form moves on its own. */
  step?: SignUpStep;
  onStepChange?: (step: SignUpStep) => void;
  data?: SignUpData;
  /** Starting values. Steps after "workspace" start with Northwind filled in. */
  values?: Partial<SignUpValues>;
  onProvider?: (id: string) => void;
  /** Create account: called with name, email and password */
  onCreateAccount?: (values: SignUpValues) => Promise<unknown> | void;
  /** Continue on the workspace step */
  onCreateWorkspace?: (values: SignUpValues) => Promise<unknown> | void;
  /** Send invites (or Continue with none) */
  onInvite?: (emails: string[], role: string, openDomain: boolean) => Promise<unknown> | void;
  /** Open Northwind, or a next step row */
  onFinish?: (nextStepId?: string) => void;
  onSignIn?: () => void;
  className?: string;
};

const order: SignUpStep[] = ["account", "workspace", "invite", "done"];

/** Eight short rays that leave the badge and fade, once, when the workspace is created (under 700 ms). Hidden with reduced motion. */
const rayTones = ["bg-success", "bg-info", "bg-warning", "bg-success", "bg-info", "bg-warning", "bg-success", "bg-info"];
function Sparks() {
  return (
    <span aria-hidden className="pointer-events-none absolute inset-0 motion-reduce:hidden">
      {rayTones.map((tone, i) => (
        <span key={i} className="absolute top-1/2 left-1/2 h-0 w-0" style={{ transform: `rotate(${i * 45 + 22}deg)` }}>
          <motion.span
            className={cn("absolute -left-px h-2 w-0.5 rounded-full", tone)}
            initial={{ y: -16, opacity: 0, scaleY: 1 }}
            animate={{ y: [-16, -30], opacity: [0, 1, 0], scaleY: [1, 1, 0.3] }}
            transition={{ duration: 0.6, delay: 0.18 + (i % 2) * 0.04, ease: [0.22, 1, 0.36, 1], times: [0, 0.3, 1] }}
          />
        </span>
      ))}
    </span>
  );
}

/** The success badge of the last step: the tile pops, the tick draws itself, rays leave it. */
function ReadyBadge() {
  return (
    <span className="relative grid size-10 place-items-center">
      <motion.span
        aria-hidden
        className="grid size-10 place-items-center rounded-lg bg-success-soft text-success"
        initial={{ scale: 0.6, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        transition={{ type: "spring", stiffness: 520, damping: 24, mass: 0.7 }}
      >
        <svg viewBox="0 0 24 24" className="size-[18px]" fill="none" stroke="currentColor" strokeWidth={2.5} strokeLinecap="round" strokeLinejoin="round">
          <motion.path d="M5 12.5l4.5 4.5L19 7.5" initial={{ pathLength: 0 }} animate={{ pathLength: 1 }} transition={{ duration: 0.35, delay: 0.12, ease: "easeOut" }} />
        </svg>
      </motion.span>
      <Sparks />
    </span>
  );
}

/** Four steps (account, workspace, invite, done) with a live preview of the workspace on the right. */
export function SignUpBlock({
  step: stepProp = "workspace",
  onStepChange,
  data = defaultSignUpData,
  values: initialValues,
  onProvider,
  onCreateAccount,
  onCreateWorkspace,
  onInvite,
  onFinish,
  onSignIn,
  className,
}: SignUpBlockProps) {
  const id = useId();
  const [step, setStepState] = useState(stepProp);
  const [prevStep, setPrevStep] = useState(stepProp);
  const later = order.indexOf(stepProp) > 1;
  const [values, setValues] = useState<SignUpValues>(() => ({
    ...defaultSignUpValues,
    ...(later ? { workspace: "Northwind", url: "harbor.app/northwind" } : null),
    ...initialValues,
  }));
  const [busy, setBusy] = useState(false);
  if (prevStep !== stepProp) {
    setPrevStep(stepProp);
    setStepState(stepProp);
  }
  const setStep = (s: SignUpStep) => {
    setStepState(s);
    onStepChange?.(s);
  };
  const set = <K extends keyof SignUpValues>(key: K, value: SignUpValues[K]) => setValues((v) => ({ ...v, [key]: value }));
  const run = async (task: Promise<unknown> | void, next: SignUpStep) => {
    setBusy(true);
    try {
      await (task ?? new Promise((r) => setTimeout(r, 400)));
      setStep(next);
    } finally {
      setBusy(false);
    }
  };

  const index = order.indexOf(step);
  const domain = values.email.split("@")[1] ?? "";
  const nameSuggestion = capitalize(domain.split(".")[0] ?? "");
  const urlSuggestion = data.host + slugify(values.workspace || nameSuggestion);
  const workspaceName = values.workspace || nameSuggestion;
  const nameOf = (email: string) => data.people[email] ?? capitalize(email.split("@")[0]);
  const vars = {
    domain,
    workspace: workspaceName,
    url: values.url || urlSuggestion,
    invitees: listNames(values.invites.map((e) => nameOf(e).split(" ")[0])),
  };
  const emailValid = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(values.email);

  let form: ReactNode;
  if (step === "account") {
    const ready = values.name.trim() && emailValid && passwordScore(values.password) >= 3;
    form = (
      <>
        <AuthHead title={data.account.title} description={data.account.description} />
        <ProviderButtons providers={data.providers} onSelect={onProvider} />
        <AuthDivider />
        <form
          className="flex flex-col gap-4"
          onSubmit={(e: FormEvent) => {
            e.preventDefault();
            if (ready) run(onCreateAccount?.(values), "workspace");
          }}
        >
          <Field label="Full name">
            <Input id={`${id}-name`} value={values.name} onChange={(e) => set("name", e.target.value)} autoComplete="name" />
          </Field>
          <Field label="Work email">
            <Input id={`${id}-email`} type="email" value={values.email} onChange={(e) => set("email", e.target.value)} autoComplete="email" />
          </Field>
          <PasswordField value={values.password} onChange={(v) => set("password", v)} />
          <Button type="submit" variant="primary" size="lg" className="mt-2 w-full" disabled={!ready} loading={busy}>
            {data.account.submitLabel}
          </Button>
        </form>
        <AuthLegal>{data.account.legal}</AuthLegal>
      </>
    );
  } else if (step === "workspace") {
    form = (
      <>
        <AuthHead title={data.workspace.title} description={data.workspace.description} />
        <div className="flex flex-col gap-4">
          <FieldSuggestion
            key={`name-${nameSuggestion}`}
            label="Workspace name"
            className="max-w-none"
            suggestion={nameSuggestion}
            source={fill(data.workspace.nameSource, vars)}
            placeholder="Acme Inc."
            defaultValue={values.workspace}
            onValueChange={(v) => set("workspace", v)}
          />
          <FieldSuggestion
            key={`url-${urlSuggestion}`}
            label="Workspace URL"
            className="max-w-none"
            suggestion={urlSuggestion}
            source={data.workspace.urlSource}
            placeholder={`${data.host}acme`}
            defaultValue={values.url === urlSuggestion ? values.url : ""}
            onValueChange={(v) => set("url", v)}
          />
          <div className="flex flex-col gap-1.5">
            <p id={`${id}-size`} className="text-body font-medium text-ink">
              Team size
            </p>
            <SegmentedControl
              aria-labelledby={`${id}-size`}
              value={values.teamSize}
              onValueChange={(v) => set("teamSize", v)}
              items={data.workspace.teamSizes.map((s) => ({ value: s, label: s }))}
              listClassName="flex w-full [&>button]:h-7 [&>button]:flex-1 [&>button]:px-1 [&>button]:whitespace-nowrap"
            />
          </div>
          <Field label="Your role">
            <Select id={`${id}-role`} options={data.workspace.roles.map((r) => ({ value: r, label: r }))} value={values.role} onValueChange={(v) => set("role", v)} className="w-full" />
          </Field>
        </div>
        <FormActions onBack={() => setStep("account")}>
          <Button
            variant="primary"
            size="lg"
            className="flex-1"
            loading={busy}
            onClick={() => {
              const next = { ...values, workspace: workspaceName, url: values.url || urlSuggestion };
              setValues(next);
              run(onCreateWorkspace?.(next), "invite");
            }}
          >
            Continue
          </Button>
        </FormActions>
      </>
    );
  } else if (step === "invite") {
    const n = values.invites.length;
    form = (
      <>
        <AuthHead title={data.invite.title} description={fill(data.invite.description, vars)} />
        <div className="flex flex-col gap-4">
          <TagInput label="Email addresses" optional hint={data.invite.hint} value={values.invites} onValueChange={(v) => set("invites", v)} className="w-full" />
          <Field label="Invite as">
            <Select id={`${id}-invite-role`} options={data.invite.roles.map((r) => ({ value: r, label: r }))} value={values.inviteRole} onValueChange={(v) => set("inviteRole", v)} className="w-full" />
          </Field>
          <label className="flex cursor-pointer items-center gap-3 rounded-lg bg-surface px-3 py-2.5 shadow-card">
            <span className="flex min-w-0 flex-1 flex-col">
              <span className="text-body font-medium text-ink">{fill(data.invite.domainTitle, vars)}</span>
              <span className="text-small text-muted-foreground">{fill(data.invite.domainDescription, vars)}</span>
            </span>
            <Switch checked={values.openDomain} onCheckedChange={(v) => set("openDomain", v)} aria-label={fill(data.invite.domainTitle, vars)} />
          </label>
        </div>
        <FormActions onBack={() => setStep("workspace")}>
          <Button variant="primary" size="lg" className="flex-1" loading={busy} onClick={() => run(onInvite?.(values.invites, values.inviteRole, values.openDomain), "done")}>
            {n ? `Send ${n} ${n === 1 ? "invite" : "invites"}` : "Continue"}
          </Button>
        </FormActions>
        <p className="-mt-2 text-small text-muted-foreground">{data.invite.skipNote}</p>
      </>
    );
  } else {
    const steps = data.done.nextSteps.map((s) => ({ ...s, done: s.id === "invite" ? values.invites.length > 0 : s.done }));
    const doneCount = steps.filter((s) => s.done).length;
    form = (
      <>
        <AuthHead icon={<ReadyBadge />} title={fill(data.done.title, vars)} description={fill(data.done.description, vars)} />
        <section className="flex flex-col rounded-xl bg-tray p-1">
          <div className="flex h-9 items-center justify-between px-3">
            <h2 className="text-body font-medium text-ink">{data.done.nextTitle}</h2>
            <span className="text-small text-muted-foreground">
              {doneCount} of {steps.length} done
            </span>
          </div>
          <ul className={cn("flex flex-col gap-0.5 rounded-lg bg-surface p-1 shadow-card", staggerChildren)}>
            {steps.map((s) => (
              <li key={s.id}>
                <button type="button" onClick={() => onFinish?.(s.id)} className={cn(
                    "group flex w-full items-center gap-3 rounded-md px-2.5 py-2 text-left transition-[background-color,scale] duration-150 hover:bg-subtle active:scale-[0.99] motion-reduce:transition-none",
                    focusRing,
                  )}
                >
                  <span
                    aria-hidden
                    className={cn("grid size-4 shrink-0 place-items-center rounded-full", s.done ? "bg-info text-on-primary" : "border-[1.5px] border-border-strong")}
                  >
                    {s.done && <Check strokeWidth={3} className="size-2.5 animate-in zoom-in-50 duration-200 motion-reduce:animate-none" />}
                  </span>
                  <span className="flex min-w-0 flex-1 flex-col">
                    <span className={cn("truncate text-body font-medium", s.done ? "text-muted-foreground" : "text-ink")}>{s.title}</span>
                    <span className="truncate text-small text-muted-foreground">{fill(s.description, vars)}</span>
                  </span>
                  {s.done ? <Badge tone="success">Done</Badge> : <ChevronRight
                      aria-hidden
                      className="size-4 shrink-0 text-muted-foreground transition-transform duration-150 group-hover:translate-x-0.5 motion-reduce:transition-none"
                    />}
                </button>
              </li>
            ))}
          </ul>
        </section>
        <Button variant="primary" size="lg" className="w-full" onClick={() => onFinish?.()}>
          {fill(data.done.openLabel, vars)}
        </Button>
      </>
    );
  }

  return (
    <AuthLayout
      product={data.product}
      question="Already have an account?"
      switchAction={{ label: "Sign in", onClick: onSignIn }}
      className={className}
      aside={<SignUpPreview data={data} values={values} suggested={step === "workspace" ? { workspace: nameSuggestion, url: urlSuggestion } : undefined} showInvites={index >= 2} />}
    >
      <SignUpSteps steps={data.steps} current={index} />
      {/* Keyed on the step: each step arrives with a short stagger */}
      <div key={step} className={cn("contents", staggerChildren)}>
        {form}
      </div>
    </AuthLayout>
  );
}
