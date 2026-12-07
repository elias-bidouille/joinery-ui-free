"use client";

import { useId, useState, type FormEvent, type ReactNode } from "react";
import { Mail } from "lucide-react";
import { Button } from "@/components/joinery/button/button";
import { Field } from "@/components/joinery/field/field";
import { Input } from "@/components/joinery/input/input";
import { AuthAside, AuthFrame, AuthHead, AuthNote, AuthStep, StateIcon, TextLink, clock, fill, isEmail, useBusy, useCountdown, useStep } from "./auth-frame";
import { defaultForgotPasswordData, type ForgotPasswordData, type ForgotPasswordStep } from "./forgot-password-data";

export * from "./forgot-password-data";
export * from "./auth-frame";

/* ------------------------------------------------------------------------------------------------
 * ForgotPasswordForm: the left column, ask then sent
 * ----------------------------------------------------------------------------------------------*/

export type ForgotPasswordFormProps = {
  /** State on mount. The form moves between states on its own; pass onStepChange to follow. */
  step?: ForgotPasswordStep;
  onStepChange?: (step: ForgotPasswordStep) => void;
  data?: ForgotPasswordData;
  /** Send reset link and Resend link. The button spins until it resolves, then Check your email shows. */
  onSendLink?: (email: string) => Promise<unknown> | void;
  /** Back to sign in */
  onBack?: () => void;
};

export function ForgotPasswordForm({ step: stepProp = "form", onStepChange, data = defaultForgotPasswordData, onSendLink, onBack }: ForgotPasswordFormProps) {
  const id = useId();
  const [step, setStep] = useStep(stepProp, onStepChange);
  const [email, setEmail] = useState(data.email);
  const [touched, setTouched] = useState(false);
  const [busy, run] = useBusy();
  const [left, restart] = useCountdown(data.sent.resendSeconds);
  const valid = isEmail(email);

  if (step === "sent") {
    return (
      <AuthStep id="sent">
        <AuthHead
          icon={
            <StateIcon>
              <Mail />
            </StateIcon>
          }
          title={data.sent.title}
          description={fill(data.sent.description, { email })}
        />
        <div className="flex gap-2">
          {data.sent.mailApps.map((app) => (
            <Button key={app.id} size="lg" className="flex-1" onClick={() => window.open(app.href, "_blank", "noopener,noreferrer")}>
              {app.label}
            </Button>
          ))}
        </div>
        <ul className="flex flex-col gap-1.5 rounded-lg bg-subtle px-3 py-2.5">
          {data.sent.tips.map((tip) => (
            <li key={tip} className="text-small text-muted-foreground">
              {tip}
            </li>
          ))}
        </ul>
        <div className="flex items-center gap-3 text-small text-muted-foreground">
          {left > 0 ? (
            <span>
              Didn&apos;t get it? <span className="text-ink tabular-nums">Resend in {clock(left)}</span>
            </span>
          ) : (
            <span className="animate-in fade-in-0 duration-200 motion-reduce:animate-none">
              Didn&apos;t get it?{" "}
              <TextLink
                onClick={() => {
                  restart();
                  onSendLink?.(email);
                }}
              >
                {data.sent.resendLabel}
              </TextLink>
            </span>
          )}
          <span className="flex-1" />
          <TextLink onClick={() => setStep("form")}>{data.sent.differentEmailLabel}</TextLink>
        </div>
        <Button size="lg" className="w-full" onClick={onBack}>
          {data.sent.backLabel}
        </Button>
      </AuthStep>
    );
  }

  return (
    <AuthStep id="form">
      <AuthHead back={onBack ?? (() => {})} backLabel={data.form.backLabel} title={data.form.title} description={data.form.description} />
      <form
        className="flex flex-col gap-3"
        noValidate
        onSubmit={(e: FormEvent) => {
          e.preventDefault();
          setTouched(true);
          if (valid)
            run(onSendLink?.(email), () => {
              restart();
              setStep("sent");
            });
        }}
      >
        <Field label={data.form.emailLabel} hint={data.form.emailHint} error={touched && !valid ? "Enter a full email address, like name@company.com." : undefined}>
          <Input id={`${id}-email`} type="email" value={email} onChange={(e) => setEmail(e.target.value)} onBlur={() => setTouched(true)} placeholder="name@company.com" autoComplete="email" />
        </Field>
        <Button type="submit" variant="primary" size="lg" className="w-full" loading={busy}>
          {data.form.submitLabel}
        </Button>
      </form>
      <AuthNote>{data.form.ssoNote}</AuthNote>
    </AuthStep>
  );
}

/* ------------------------------------------------------------------------------------------------
 * ForgotPasswordBlock
 * ----------------------------------------------------------------------------------------------*/

export type ForgotPasswordBlockProps = ForgotPasswordFormProps & {
  /** The right panel. Defaults to the Members page of the product, cropped. null hides it. */
  visual?: ReactNode | null;
  className?: string;
};

/** The Forgot password page: ask for a reset link, then Check your email with resend, in the Sign in frame. */
export function ForgotPasswordBlock({ data = defaultForgotPasswordData, visual, className, ...form }: ForgotPasswordBlockProps) {
  return (
    <AuthFrame
      product={data.product}
      question="Remember it?"
      switchAction={{ label: "Sign in", onClick: form.onBack }}
      className={className}
      aside={visual === null ? undefined : (visual ?? <AuthAside title={data.aside.title} body={data.aside.body} />)}
    >
      <ForgotPasswordForm data={data} {...form} />
    </AuthFrame>
  );
}
