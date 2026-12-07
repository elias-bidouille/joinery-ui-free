"use client";

import { RadioGroup as RadioGroupPrimitive } from "radix-ui";
import { cn } from "@/lib/utils";
import { Badge } from "@/components/joinery/badge/badge";
import { Field } from "@/components/joinery/field/field";
import { Input } from "@/components/joinery/input/input";
import { RadioItem } from "@/components/joinery/radio-group/radio-group";
import { TagInput } from "@/components/joinery/tag-input/tag-input";
import type { StepperStep } from "./stepper-form";

export type OnboardingValues = {
  name: string;
  slug: string;
  invites: string[];
  plan: string;
};

export type PlanChoice = { value: string; name: string; price: string; description: string; badge?: string };

export const onboardingPlans: PlanChoice[] = [
  { value: "free", name: "Free", price: "$0", description: "Up to 3 members and 5 projects" },
  { value: "team", name: "Team", price: "$12 per seat", description: "Unlimited projects, guests and history", badge: "Popular" },
  { value: "business", name: "Business", price: "$24 per seat", description: "SSO, audit log and priority support" },
];

export const defaultOnboardingValues: OnboardingValues = {
  name: "Northwind",
  slug: "northwind",
  invites: ["sofia@northwind.io", "noah@northwind.io"],
  plan: "team",
};

const slugPattern = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

/** Harbor's workspace setup: name and URL, invites, plan, review. */
export const defaultOnboardingSteps: StepperStep<OnboardingValues>[] = [
  {
    id: "workspace",
    label: "Workspace",
    title: "Name your workspace",
    description: "This is where your team's projects live.",
    isValid: (v) => v.name.trim().length > 0 && slugPattern.test(v.slug),
    content: ({ values, setValue }) => (
      <>
        <Field label="Workspace name">
          <Input value={values.name} onChange={(e) => setValue("name", e.target.value)} placeholder="Northwind" autoComplete="organization" />
        </Field>
        <Field
          label="Workspace URL"
          hint="Lowercase letters, numbers and dashes"
          error={values.slug && !slugPattern.test(values.slug) ? "Use lowercase letters, numbers and single dashes." : undefined}
        >
          <Input
            value={values.slug}
            onChange={(e) => setValue("slug", e.target.value)}
            icon={<span className="text-body">harbor.app/</span>}
            className="gap-0"
            inputClassName="pl-px"
            spellCheck={false}
          />
        </Field>
      </>
    ),
  },
  {
    id: "team",
    label: "Team",
    title: "Invite your team",
    description: "They get an email to join Northwind. You can skip this for now.",
    isValid: (v) => v.invites.every((x) => /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(x)),
    content: ({ values, setValue }) => (
      <TagInput label="Email addresses" value={values.invites} onValueChange={(v) => setValue("invites", v)} max={80} className="w-full" />
    ),
  },
  {
    id: "plan",
    label: "Plan",
    title: "Pick a plan",
    description: "Every plan starts with a 14-day trial.",
    content: ({ values, setValue }) => (
      <RadioGroupPrimitive.Root aria-label="Plan" value={values.plan} onValueChange={(v) => setValue("plan", v)} className="flex flex-col gap-2">
        {onboardingPlans.map((p) => {
          const on = values.plan === p.value;
          return (
            <label
              key={p.value}
              className={cn(
                "flex cursor-pointer items-start gap-3 rounded-lg border px-3 py-2.5 transition-[background-color,border-color,box-shadow,scale] duration-200 ease-out active:scale-[0.99] motion-reduce:transition-none",
                on ? "border-info bg-info-soft shadow-[0_0_0_0.5px_var(--info)]" : "border-border hover:bg-subtle",
              )}
            >
              <RadioItem value={p.value} aria-label={p.name} className="mt-0.5" />
              <span className="flex min-w-0 flex-1 flex-col">
                <span className="flex items-center gap-2">
                  <span className="text-body font-medium text-ink">{p.name}</span>
                  {p.badge ? <Badge tone="info">{p.badge}</Badge> : null}
                  <span className="text-body ml-auto font-medium text-ink tabular-nums">{p.price}</span>
                </span>
                <span className="text-body text-muted-foreground">{p.description}</span>
              </span>
            </label>
          );
        })}
      </RadioGroupPrimitive.Root>
    ),
  },
  {
    id: "review",
    label: "Review",
    title: "Check and create",
    description: "You can change all of this later in Settings.",
    content: ({ values, goTo }) => {
      const plan = onboardingPlans.find((p) => p.value === values.plan);
      const rows: [string, string, number][] = [
        ["Workspace", values.name, 0],
        ["URL", `harbor.app/${values.slug}`, 0],
        ["Invites", values.invites.length ? `${values.invites.length} ${values.invites.length === 1 ? "person" : "people"}` : "None yet", 1],
        ["Plan", plan ? `${plan.name}, ${plan.price}` : "None", 2],
      ];
      return (
        <dl className="flex flex-col">
          {rows.map(([term, detail, step], i) => (
            <div
              key={term}
              style={{ animationDelay: `${Math.min(i, 8) * 40}ms` }}
              className="group flex h-8 items-center gap-3 animate-in fade-in-0 slide-in-from-bottom-1 fill-mode-backwards duration-300 motion-reduce:animate-none"
            >
              <dt className="text-body w-24 shrink-0 text-muted-foreground">{term}</dt>
              <dd className="text-body min-w-0 flex-1 truncate text-ink">{detail}</dd>
              <button
                type="button"
                onClick={() => goTo(step)}
                className="text-small rounded-sm px-1 font-medium text-muted-foreground outline-none transition-[color,opacity,scale] duration-150 group-hover:text-ink hover:text-ink focus-visible:ring-2 focus-visible:ring-focus active:scale-[0.97]"
              >
                Edit
              </button>
            </div>
          ))}
        </dl>
      );
    },
  },
];
