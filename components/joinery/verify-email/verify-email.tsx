"use client";

import { useId, useState, type FormEvent, type ReactNode } from "react";
import { ArrowRight, Mail, MailCheck } from "lucide-react";
import { AuthAside, AuthFrame, AuthHead, AuthNote, AuthStep, StateIcon, TextLink, fill, isEmail, useBusy, useStep } from "@/components/joinery/forgot-password/auth-frame";
import { Button } from "@/components/joinery/button/button";
import { Field } from "@/components/joinery/field/field";
import { Input } from "@/components/joinery/input/input";
import { OtpInput } from "@/components/joinery/otp-input/otp-input";
import { defaultVerifyEmailData, type VerifyEmailData, type VerifyEmailStep } from "./verify-email-data";

export * from "./verify-email-data";

/* ------------------------------------------------------------------------------------------------
 * VerifyEmailForm: code, wrong code, verified, change email
 * ----------------------------------------------------------------------------------------------*/

export type VerifyEmailFormProps = {
  /** State on mount. The form moves between states on its own; pass onStepChange to follow. */
  step?: VerifyEmailStep;
  onStepChange?: (step: VerifyEmailStep) => void;
  data?: VerifyEmailData;
  /**
   * The sixth digit or Verify email. Resolve false (or throw) for a wrong code: the boxes shake and
   * the error shows. Without it the demo accepts data.demoCode.
   */
  onVerify?: (code: string) => Promise<boolean | void> | boolean | void;
  /** Resend code, once the countdown ends, and Send code after a change of email */
  onResend?: (email: string) => Promise<unknown> | void;
  /** Continue to Northwind, once verified */
  onContinue?: () => void;
};

export function VerifyEmailForm({ step: stepProp = "code", onStepChange, data = defaultVerifyEmailData, onVerify, onResend, onContinue }: VerifyEmailFormProps) {
  const id = useId();
  const [step, setStep] = useStep(stepProp, onStepChange);
  const [email, setEmail] = useState(data.email);
  const [draft, setDraft] = useState(data.email);
  const [code, setCode] = useState(stepProp === "error" ? data.error.prefill : stepProp === "verified" ? data.demoCode : data.code.prefill);
  const [tries, setTries] = useState(data.error.tries);
  const [resends, setResends] = useState(0);
  const [busy, run] = useBusy();

  const verify = (value: string) =>
    run(
      (async () => {
        try {
          const ok = onVerify ? await onVerify(value) : (await new Promise((r) => setTimeout(r, 500)), value === data.demoCode);
          if (ok === false) throw new Error("wrong code");
          setStep("verified");
        } catch {
          setTries((t) => Math.max(0, t - 1));
          setStep("error");
        }
      })(),
    );

  if (step === "change-email") {
    const valid = isEmail(draft);
    return (
      <AuthStep id="change-email">
        <AuthHead back={() => setStep("code")} backLabel={data.changeEmail.backLabel} title={data.changeEmail.title} description={data.changeEmail.description} />
        <form
          className="flex flex-col gap-3"
          onSubmit={(e: FormEvent) => {
            e.preventDefault();
            if (valid)
              run(onResend?.(draft), () => {
                setEmail(draft);
                setCode("");
                setResends((n) => n + 1);
                setStep("code");
              });
          }}
        >
          <Field label={data.changeEmail.emailLabel} hint={data.changeEmail.hint}>
            <Input id={`${id}-email`} type="email" value={draft} onChange={(e) => setDraft(e.target.value)} autoComplete="email" />
          </Field>
          <Button type="submit" variant="primary" size="lg" className="w-full" loading={busy} disabled={!valid}>
            {data.changeEmail.submitLabel}
          </Button>
        </form>
      </AuthStep>
    );
  }

  const verified = step === "verified";
  const status = verified ? "verified" : step === "error" ? "error" : "idle";
  return (
    <AuthStep id="code">
      {/* Keyed on verified: the head swaps with a short fade when the code is accepted */}
      <div key={verified ? "done" : "ask"} className="animate-in fade-in-0 slide-in-from-bottom-1 duration-300 motion-reduce:animate-none">
        <AuthHead
          icon={<StateIcon tone={verified ? "success" : "neutral"}>{verified ? <MailCheck /> : <Mail />}</StateIcon>}
          title={verified ? data.verified.title : data.code.title}
          description={verified ? fill(data.verified.description, { email }) : fill(data.code.description, { email })}
        />
      </div>
      <OtpInput
        key={resends}
        value={code}
        onValueChange={(v) => {
          setCode(v);
          if (step === "error") setStep("code");
        }}
        onComplete={verify}
        status={status}
        errorMessage={fill(data.error.message, { tries: String(tries) })}
        verifiedLabel={data.verified.chipLabel}
        resendSeconds={data.code.resendSeconds}
        onResend={() => onResend?.(email)}
        disabled={busy}
        autoFocus={false}
      />
      {verified ? (
        <Button variant="primary" size="lg" className="w-full" trailingIcon={<ArrowRight />} onClick={onContinue}>
          {data.verified.submitLabel}
        </Button>
      ) : (
        <>
          <Button variant="primary" size="lg" className="w-full" loading={busy} disabled={code.length < 6 || step === "error"} onClick={() => verify(code)}>
            {data.code.submitLabel}
          </Button>
          <div className="flex items-start gap-3">
            <AuthNote className="min-w-0 flex-1">{data.code.hint}</AuthNote>
            <span className="shrink-0 text-small">
              <TextLink
                onClick={() => {
                  setDraft(email);
                  setStep("change-email");
                }}
              >
                {data.code.changeEmailLabel}
              </TextLink>
            </span>
          </div>
        </>
      )}
    </AuthStep>
  );
}

/* ------------------------------------------------------------------------------------------------
 * VerifyEmailBlock
 * ----------------------------------------------------------------------------------------------*/

export type VerifyEmailBlockProps = VerifyEmailFormProps & {
  /** "Sign out" in the top bar */
  onSignOut?: () => void;
  /** The right panel. Defaults to the Members page of the product, cropped. null hides it. */
  visual?: ReactNode | null;
  className?: string;
};

/** The Verify email page: a 6-digit code with resend, the wrong code error, verified, and change email. */
export function VerifyEmailBlock({ data = defaultVerifyEmailData, onSignOut, visual, className, ...form }: VerifyEmailBlockProps) {
  return (
    <AuthFrame
      product={data.product}
      question={`Signed in as ${data.email}`}
      switchAction={{ label: "Sign out", onClick: onSignOut }}
      className={className}
      aside={visual === null ? undefined : (visual ?? <AuthAside title={data.aside.title} body={data.aside.body} />)}
    >
      <VerifyEmailForm data={data} {...form} />
    </AuthFrame>
  );
}
