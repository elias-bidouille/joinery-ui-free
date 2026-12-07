"use client";

import { useId, useState, type FormEvent, type ReactNode } from "react";
import { Check, CircleCheck, Clock } from "lucide-react";
import { AuthAside, AuthFrame, AuthHead, AuthNote, AuthStep, StateIcon, fill, isEmail, useBusy, useStep } from "@/components/joinery/forgot-password/auth-frame";
import { Button } from "@/components/joinery/button/button";
import { Checkbox } from "@/components/joinery/checkbox/checkbox";
import { Field } from "@/components/joinery/field/field";
import { Input } from "@/components/joinery/input/input";
import { PasswordInput } from "@/components/joinery/password-input/password-input";
import { defaultResetPasswordData, defaultResetPasswordValues, type ResetPasswordData, type ResetPasswordStep, type ResetPasswordValues } from "./reset-password-data";

export * from "./reset-password-data";

/* ------------------------------------------------------------------------------------------------
 * ResetPasswordForm: new password, success, expired link
 * ----------------------------------------------------------------------------------------------*/

export type ResetPasswordFormProps = {
  /** State on mount. The form moves between states on its own; pass onStepChange to follow. */
  step?: ResetPasswordStep;
  onStepChange?: (step: ResetPasswordStep) => void;
  data?: ResetPasswordData;
  /** Starting values: password, confirm, signOutOthers */
  values?: Partial<ResetPasswordValues>;
  /** Update password, once every rule is met and both fields match. The button spins until it resolves. */
  onReset?: (password: string, signOutOthers: boolean) => Promise<unknown> | void;
  /** Continue to Northwind, on the success state */
  onContinue?: () => void;
  /** Send a new link, on the expired state */
  onSendLink?: (email: string) => Promise<unknown> | void;
  /** Back to sign in */
  onBack?: () => void;
};

export function ResetPasswordForm({ step: stepProp = "form", onStepChange, data = defaultResetPasswordData, values: initial, onReset, onContinue, onSendLink, onBack }: ResetPasswordFormProps) {
  const id = useId();
  const [step, setStep] = useStep(stepProp, onStepChange);
  const [values, setValues] = useState<ResetPasswordValues>({ ...defaultResetPasswordValues, ...initial });
  const [confirmTouched, setConfirmTouched] = useState(!!initial?.confirm);
  const [email, setEmail] = useState(data.email);
  const [sent, setSent] = useState(false);
  const [busy, run] = useBusy();
  const back = onBack ?? (() => {});
  const set = <K extends keyof ResetPasswordValues>(key: K, value: ResetPasswordValues[K]) => setValues((v) => ({ ...v, [key]: value }));
  const vars = { email: data.email, count: String(data.form.otherSessions) };

  if (step === "success") {
    return (
      <AuthStep id="success">
        <AuthHead
          icon={
            <StateIcon tone="success">
              <CircleCheck />
            </StateIcon>
          }
          title={data.success.title}
          description={fill(values.signOutOthers ? data.success.description : data.success.descriptionKept, vars)}
        />
        <Button variant="primary" size="lg" className="w-full" onClick={onContinue}>
          {data.success.submitLabel}
        </Button>
        <AuthNote>{data.success.note}</AuthNote>
      </AuthStep>
    );
  }

  if (step === "expired") {
    const valid = isEmail(email);
    return (
      <AuthStep id="expired">
        <AuthHead
          back={back}
          backLabel={data.expired.backLabel}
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
            if (valid && !sent) run(onSendLink?.(email), () => setSent(true));
          }}
        >
          <Field label={data.expired.emailLabel} hint={data.expired.hint}>
            <Input id={`${id}-email`} type="email" value={email} onChange={(e) => setEmail(e.target.value)} autoComplete="email" />
          </Field>
          <Button
            type="submit"
            variant="primary"
            size="lg"
            className="w-full"
            loading={busy}
            disabled={!valid || sent}
            icon={sent ? <Check className="animate-in zoom-in-50 fade-in-0 duration-200 motion-reduce:animate-none" /> : undefined}
          >
            {sent ? data.expired.sentLabel : data.expired.submitLabel}
          </Button>
        </form>
      </AuthStep>
    );
  }

  const rulesMet = data.rules.every((r) => r.test(values.password));
  const match = values.password === values.confirm;
  const mismatch = confirmTouched && values.confirm.length > 0 && !match;
  const ready = rulesMet && match;

  return (
    <AuthStep id="form">
      <AuthHead back={back} backLabel={data.form.backLabel} title={data.form.title} description={fill(data.form.description, vars)} />
      <form
        className="flex flex-col gap-4"
        onSubmit={(e: FormEvent) => {
          e.preventDefault();
          setConfirmTouched(true);
          if (ready) run(onReset?.(values.password, values.signOutOthers), () => setStep("success"));
        }}
      >
        <Field label={data.form.passwordLabel}>
          <PasswordInput id={`${id}-password`} value={values.password} onValueChange={(v) => set("password", v)} rules={data.rules} showStrength ruleList="all" placeholder="At least 12 characters" />
        </Field>
        <Field label={data.form.confirmLabel} error={mismatch ? data.form.mismatch : undefined}>
          <PasswordInput id={`${id}-confirm`} value={values.confirm} onValueChange={(v) => set("confirm", v)} onBlur={() => setConfirmTouched(true)} autoComplete="new-password" />
        </Field>
        <div className="flex flex-col gap-1 rounded-lg bg-subtle px-3 py-2.5">
          <Checkbox label={data.form.signOutLabel} checked={values.signOutOthers} onCheckedChange={(v) => set("signOutOthers", v === true)} />
          <p className="pl-7 text-small text-muted-foreground">{fill(data.form.signOutHint, vars)}</p>
        </div>
        <Button type="submit" variant="primary" size="lg" className="w-full" loading={busy} disabled={!ready}>
          {data.form.submitLabel}
        </Button>
      </form>
    </AuthStep>
  );
}

/* ------------------------------------------------------------------------------------------------
 * ResetPasswordBlock
 * ----------------------------------------------------------------------------------------------*/

export type ResetPasswordBlockProps = ResetPasswordFormProps & {
  /** The right panel. Defaults to the Members page of the product, cropped. null hides it. */
  visual?: ReactNode | null;
  className?: string;
};

/** The Reset password page: a new password with its rules and a confirm field, then success, or the expired link. */
export function ResetPasswordBlock({ data = defaultResetPasswordData, visual, className, ...form }: ResetPasswordBlockProps) {
  return (
    <AuthFrame
      product={data.product}
      question="Remember it?"
      switchAction={{ label: "Sign in", onClick: form.onBack }}
      className={className}
      aside={visual === null ? undefined : (visual ?? <AuthAside title={data.aside.title} body={data.aside.body} />)}
    >
      <ResetPasswordForm data={data} {...form} />
    </AuthFrame>
  );
}
