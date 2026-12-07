"use client";

import { useEffect, useId, useState, type FormEvent, type ReactNode } from "react";
import { Check, Clock, Mail } from "lucide-react";
import { cn } from "@/lib/utils";
import { Button } from "@/components/joinery/button/button";
import { Checkbox } from "@/components/joinery/checkbox/checkbox";
import { Field } from "@/components/joinery/field/field";
import { Input } from "@/components/joinery/input/input";
import { OtpInput } from "@/components/joinery/otp-input/otp-input";
import { AuthAsideHead, AuthDivider, AuthHead, AuthLayout, AuthLegal, ProviderButtons } from "./auth-layout";
import { defaultSignInData, type SignInData, type SignInStep } from "./sign-in-data";
import { ProductVisual } from "./product-visual";

export * from "./sign-in-data";
export * from "./auth-layout";
export { ProductVisual } from "./product-visual";

const focusRing = "outline-none focus-visible:ring-2 focus-visible:ring-focus";

/** Direct children arrive one after the other (40 ms apart, capped at 8). */
const staggerChildren =
  "*:animate-in *:fade-in-0 *:slide-in-from-bottom-1 *:duration-300 *:fill-mode-backwards motion-reduce:*:animate-none " +
  "[&>*:nth-child(2)]:[animation-delay:40ms] [&>*:nth-child(3)]:[animation-delay:80ms] [&>*:nth-child(4)]:[animation-delay:120ms] " +
  "[&>*:nth-child(5)]:[animation-delay:160ms] [&>*:nth-child(6)]:[animation-delay:200ms] [&>*:nth-child(7)]:[animation-delay:240ms] " +
  "[&>*:nth-child(n+8)]:[animation-delay:280ms]";

/** One state of the form: keyed on the step, so moving between states replays a short staggered arrival. */
function Step({ id, children }: { id: string; children: ReactNode }) {
  return (
    <div key={id} className={cn("contents", staggerChildren)}>
      {children}
    </div>
  );
}
const fill = (text: string, values: Record<string, string>) => text.replace(/\{(\w+)\}/g, (_, k: string) => values[k] ?? "");
const clock = (s: number) => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;

/** Seconds left before a resend, ticking down; restart() starts again. */
function useCountdown(seconds: number) {
  const [left, setLeft] = useState(seconds);
  useEffect(() => {
    if (left <= 0) return;
    const t = setTimeout(() => setLeft((s) => s - 1), 1000);
    return () => clearTimeout(t);
  }, [left]);
  return [left, () => setLeft(seconds)] as const;
}

/** Soft 40 px tile above a state title */
function StateIcon({ children, tone = "neutral" }: { children: ReactNode; tone?: "neutral" | "warning" }) {
  return (
    <span aria-hidden className={cn("grid size-10 place-items-center rounded-lg [&_svg]:size-[18px]", tone === "warning" ? "bg-warning-soft text-warning" : "bg-subtle text-muted-foreground")}>
      {children}
    </span>
  );
}

function TextLink({ children, onClick }: { children: ReactNode; onClick?: () => void }) {
  return (
    <button type="button" onClick={onClick} className={cn("rounded-sm font-medium text-ink underline-offset-2 hover:underline", focusRing)}>
      {children}
    </button>
  );
}

/* ------------------------------------------------------------------------------------------------
 * SignInForm: every state of the left column
 * ----------------------------------------------------------------------------------------------*/

export type SignInFormProps = {
  /** State shown on mount. The form moves between states on its own; pass onStepChange to follow. */
  step?: SignInStep;
  onStepChange?: (step: SignInStep) => void;
  data?: SignInData;
  /** A provider button: "google", "microsoft" */
  onProvider?: (id: string) => void;
  /** Continue with email or Send a new link: send the magic link and code */
  onSendLink?: (email: string) => Promise<unknown> | void;
  /** All six digits typed, or Verify and sign in */
  onVerify?: (code: string, trustDevice: boolean) => Promise<unknown> | void;
  /** Continue with SSO: redirect to the identity provider */
  onSso?: (domain: string) => Promise<unknown> | void;
};

export function SignInForm({ step: stepProp = "default", onStepChange, data = defaultSignInData, onProvider, onSendLink, onVerify, onSso }: SignInFormProps) {
  const id = useId();
  const [step, setStepState] = useState(stepProp);
  const [prev, setPrev] = useState(stepProp);
  if (prev !== stepProp) {
    setPrev(stepProp);
    setStepState(stepProp);
  }
  const setStep = (s: SignInStep) => {
    setStepState(s);
    onStepChange?.(s);
  };
  const [email, setEmail] = useState(data.email);
  const [domain, setDomain] = useState(data.sso.domain);
  const [code, setCode] = useState(data.otp.prefill);
  const [trust, setTrust] = useState(true);
  const [busy, setBusy] = useState(false);
  const [sentLeft, restartSent] = useCountdown(data.sent.resendSeconds);

  const run = async (task: Promise<unknown> | void, next?: SignInStep) => {
    setBusy(true);
    try {
      await (task ?? new Promise((r) => setTimeout(r, 500)));
      if (next) setStep(next);
    } finally {
      setBusy(false);
    }
  };
  const emailValid = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
  const values = { email, domain };

  if (step === "magic-link-sent") {
    return (
      <Step id="magic-link-sent">
        <AuthHead
          icon={
            <StateIcon>
              <Mail />
            </StateIcon>
          }
          title={data.sent.title}
          description={fill(data.sent.description, values)}
        />
        <div className="flex gap-2">
          {data.sent.mailApps.map((app) => (
            <Button key={app.id} size="lg" className="flex-1" onClick={() => window.open(app.href, "_blank", "noopener,noreferrer")}>
              {app.label}
            </Button>
          ))}
        </div>
        <div className="flex items-center gap-3 rounded-lg bg-subtle px-3 py-2.5">
          <p className="min-w-0 flex-1 text-small text-muted-foreground">{data.sent.codeHint}</p>
          <Button size="sm" onClick={() => setStep("otp")}>
            {data.sent.codeLabel}
          </Button>
        </div>
        <div className="flex items-center gap-3 text-small text-muted-foreground">
          {sentLeft > 0 ? (
            <span>
              Didn&apos;t get it? <span className="text-ink tabular-nums">Resend in {clock(sentLeft)}</span>
            </span>
          ) : (
            <span>
              Didn&apos;t get it?{" "}
              <TextLink
                onClick={() => {
                  restartSent();
                  onSendLink?.(email);
                }}
              >
                Resend link
              </TextLink>
            </span>
          )}
          <span className="flex-1" />
          <TextLink onClick={() => setStep("default")}>{data.sent.differentEmailLabel}</TextLink>
        </div>
      </Step>
    );
  }

  if (step === "otp") {
    const complete = code.length === 6;
    const verify = () => complete && run(onVerify?.(code, trust));
    return (
      <Step id="otp">
        <AuthHead back={() => setStep("default")} title={data.otp.title} description={fill(data.otp.description, values)} />
        <OtpInput defaultValue={data.otp.prefill} onValueChange={setCode} onComplete={(c) => run(onVerify?.(c, trust))} resendSeconds={data.otp.resendSeconds} onResend={() => onSendLink?.(email)} autoFocus={false} />
        <div className="flex flex-col gap-4">
          <Button variant="primary" size="lg" className="w-full" disabled={!complete} loading={busy} onClick={verify}>
            {data.otp.submitLabel}
          </Button>
          <Checkbox label={data.otp.trustLabel} checked={trust} onCheckedChange={(v) => setTrust(v === true)} />
        </div>
      </Step>
    );
  }

  if (step === "error") {
    return (
      <Step id="error">
        <AuthHead
          back={() => setStep("default")}
          icon={
            <StateIcon tone="warning">
              <Clock />
            </StateIcon>
          }
          title={data.expired.title}
          description={data.expired.description}
        />
        <form
          className="flex flex-col gap-3"
          onSubmit={(e: FormEvent) => {
            e.preventDefault();
            if (emailValid) run(onSendLink?.(email), "magic-link-sent");
          }}
        >
          <Field label={data.form.emailLabel} hint={data.expired.hint}>
            <Input id={`${id}-email-again`} type="email" value={email} onChange={(e) => setEmail(e.target.value)} autoComplete="email" />
          </Field>
          <Button type="submit" variant="primary" size="lg" className="w-full" loading={busy} disabled={!emailValid}>
            {data.expired.submitLabel}
          </Button>
          <Button size="lg" className="w-full" onClick={() => setStep("otp")}>
            {data.expired.codeLabel}
          </Button>
        </form>
      </Step>
    );
  }

  if (step === "sso") {
    const found = /^[a-z0-9-]+(\.[a-z0-9-]+)+$/i.test(domain.trim());
    return (
      <Step id="sso">
        <AuthHead back={() => setStep("default")} title={data.sso.title} description={data.sso.description} />
        <form
          className="flex flex-col gap-3"
          onSubmit={(e: FormEvent) => {
            e.preventDefault();
            if (found) run(onSso?.(domain.trim()));
          }}
        >
          <Field
            label={data.sso.domainLabel}
            hint={
              found ? (
                <span className="flex items-center gap-1.5">
                  <Check aria-hidden className="size-3.5 text-success animate-in zoom-in-50 fade-in-0 duration-200 motion-reduce:animate-none" />
                  {fill(data.sso.found, { domain: domain.trim() })}
                </span>
              ) : undefined
            }
          >
            <Input id={`${id}-domain`} value={domain} onChange={(e) => setDomain(e.target.value.toLowerCase())} placeholder="company.com" autoComplete="off" />
          </Field>
          <Button type="submit" variant="primary" size="lg" className="w-full" loading={busy} disabled={!found}>
            {data.sso.submitLabel}
          </Button>
        </form>
        <AuthLegal>{data.sso.help}</AuthLegal>
      </Step>
    );
  }

  return (
    <Step id="default">
      <AuthHead title={data.form.title} description={data.form.description} />
      <div className="flex flex-col gap-2">
        <ProviderButtons providers={data.providers} onSelect={onProvider} />
        <Button size="lg" className="w-full" onClick={() => setStep("sso")}>
          {data.ssoLabel}
        </Button>
      </div>
      <AuthDivider />
      <form
        className="flex flex-col gap-3"
        onSubmit={(e: FormEvent) => {
          e.preventDefault();
          if (emailValid) {
            restartSent();
            run(onSendLink?.(email), "magic-link-sent");
          }
        }}
      >
        <Field label={data.form.emailLabel} hint={data.form.emailHint}>
          <Input id={`${id}-email`} type="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="name@company.com" autoComplete="email" />
        </Field>
        <Button type="submit" variant="primary" size="lg" className="w-full" loading={busy} disabled={!emailValid}>
          {data.form.submitLabel}
        </Button>
      </form>
      <AuthLegal>{data.form.legal}</AuthLegal>
    </Step>
  );
}

/* ------------------------------------------------------------------------------------------------
 * SignInBlock
 * ----------------------------------------------------------------------------------------------*/

export type SignInBlockProps = SignInFormProps & {
  /** "Create account" in the top bar */
  onCreateAccount?: () => void;
  /** The right panel. Defaults to the Members page of the product, cropped. null hides it. */
  visual?: ReactNode | null;
  className?: string;
};

/** The Sign in page: SSO buttons, magic link and code, expired link and SSO domain states, product visual on the right. */
export function SignInBlock({ data = defaultSignInData, onCreateAccount, visual, className, ...form }: SignInBlockProps) {
  return (
    <AuthLayout
      product={data.product}
      question={`New to ${data.product}?`}
      switchAction={{ label: "Create account", onClick: onCreateAccount }}
      className={className}
      aside={
        visual === null
          ? undefined
          : (visual ?? (
              <>
                <AuthAsideHead title={data.visual.title} body={data.visual.body} className="max-w-[560px] shrink-0 pt-14 pl-14 [&_p]:max-w-[520px]" />
                <div className="flex min-h-0 flex-1 flex-col pt-10 pl-14">
                  <ProductVisual />
                </div>
              </>
            ))
      }
    >
      <SignInForm data={data} {...form} />
    </AuthLayout>
  );
}
