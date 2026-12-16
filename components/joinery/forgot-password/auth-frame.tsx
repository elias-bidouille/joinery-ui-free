"use client";

import { useEffect, useState, type ReactNode } from "react";
import { ChevronLeft } from "lucide-react";
import { cn } from "@/lib/utils";
import { AppShell, BrandMark } from "@/components/joinery/app-shell/app-shell";
import { MembersPage } from "@/components/joinery/app-shell/members-page";
import { Button } from "@/components/joinery/button/button";

/*
 * The page frame of Forgot password, Reset password and Verify email. Same layout, top bar, footer
 * and right panel as Sign in (AuthLayout), kept here so these free screens install without the
 * Sign in block.
 */

export const focusRing = "outline-none focus-visible:ring-2 focus-visible:ring-focus";

/** Direct children arrive one after the other (40 ms apart, capped at 8). */
export const staggerChildren =
  "*:animate-in *:fade-in-0 *:slide-in-from-bottom-1 *:duration-300 *:fill-mode-backwards motion-reduce:*:animate-none " +
  "[&>*:nth-child(2)]:[animation-delay:40ms] [&>*:nth-child(3)]:[animation-delay:80ms] [&>*:nth-child(4)]:[animation-delay:120ms] " +
  "[&>*:nth-child(5)]:[animation-delay:160ms] [&>*:nth-child(6)]:[animation-delay:200ms] [&>*:nth-child(7)]:[animation-delay:240ms] " +
  "[&>*:nth-child(n+8)]:[animation-delay:280ms]";

/** "{email}" and friends filled in from values */
export const fill = (text: string, values: Record<string, string>) => text.replace(/\{(\w+)\}/g, (_, k: string) => values[k] ?? "");
/** 42 to "0:42" */
export const clock = (s: number) => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;
export const isEmail = (v: string) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v);

/** Seconds left before a resend, ticking down; restart() starts again. */
export function useCountdown(seconds: number) {
  const [left, setLeft] = useState(seconds);
  useEffect(() => {
    if (left <= 0) return;
    const t = setTimeout(() => setLeft((s) => s - 1), 1000);
    return () => clearTimeout(t);
  }, [left]);
  return [left, () => setLeft(seconds)] as const;
}

/** Local state that starts from a prop and follows it when the prop changes. */
export function useStep<T>(value: T, onChange?: (v: T) => void) {
  const [state, setState] = useState(value);
  const [prev, setPrev] = useState(value);
  if (!Object.is(prev, value)) {
    setPrev(value);
    setState(value);
  }
  const set = (v: T) => {
    setState(v);
    onChange?.(v);
  };
  return [state, set] as const;
}

/** Runs a task with a busy flag; without a task it waits 500 ms, so the demo shows the spinner. */
export function useBusy() {
  const [busy, setBusy] = useState(false);
  const run = async (task: Promise<unknown> | void, then?: () => void) => {
    setBusy(true);
    try {
      await (task ?? new Promise((r) => setTimeout(r, 500)));
      then?.();
    } finally {
      setBusy(false);
    }
  };
  return [busy, run] as const;
}

export type AuthFrameLink = { label: string; href?: string; onClick?: () => void };

export const defaultAuthFrameLinks: AuthFrameLink[] = [
  { label: "Privacy", href: "#" },
  { label: "Terms", href: "#" },
  { label: "Help", href: "#" },
];

export type AuthFrameProps = {
  /** Product name next to the mark */
  product?: string;
  /** Muted question before the top bar action: "Remember it?" */
  question?: string;
  /** The button on the right of the top bar: "Sign in" */
  switchAction?: AuthFrameLink;
  copyright?: string;
  links?: AuthFrameLink[];
  /** The form, centred in a 360 px column */
  children: ReactNode;
  /** The right panel. Omit for a form alone. */
  aside?: ReactNode;
  className?: string;
};

/** Form on the left (top bar, centred form, footer), visual on the right in a grey tray. */
export function AuthFrame({ product = "Harbor", question, switchAction, copyright = `© 2026 ${product}`, links = defaultAuthFrameLinks, children, aside, className }: AuthFrameProps) {
  return (
    <div className={"text-body " + cn("flex h-full w-full gap-2 overflow-hidden bg-background p-2 text-ink", className)}>
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="flex h-[72px] shrink-0 items-center gap-3 px-8">
          <a href="#" className={cn("flex items-center gap-2 rounded-sm", focusRing)}>
            <BrandMark size={28} className="size-6 [&_svg]:h-[15px] [&_svg]:w-3" />
            <span className="text-title text-ink">{product}</span>
          </a>
          <span className="flex-1" />
          {question && <span className="text-body text-muted-foreground">{question}</span>}
          {switchAction && (
            <Button size="sm" onClick={switchAction.onClick ?? (switchAction.href ? () => window.location.assign(switchAction.href!) : undefined)}>
              {switchAction.label}
            </Button>
          )}
        </header>
        <main className="flex min-h-0 flex-1 flex-col items-center justify-center overflow-y-auto pb-6">
          <div className="flex w-[360px] max-w-full flex-col gap-6 py-2">{children}</div>
        </main>
        <footer className="flex h-16 shrink-0 items-center gap-4 px-8 text-small text-muted-foreground">
          <span>{copyright}</span>
          <span className="flex-1" />
          {links.map((l) => (
            <a key={l.label} href={l.href ?? "#"} onClick={l.onClick} className={cn("rounded-sm transition-colors hover:text-ink", focusRing)}>
              {l.label}
            </a>
          ))}
        </footer>
      </div>
      {aside && (
        <aside className="relative flex w-[784px] max-w-[56%] shrink-0 flex-col overflow-hidden rounded-xl bg-tray animate-in fade-in-0 duration-500 fill-mode-backwards [animation-delay:120ms] motion-reduce:animate-none">
          {aside}
        </aside>
      )}
    </div>
  );
}

/** Title and muted line at the top of a form, with an optional Back button or state icon above */
export function AuthHead({ title, description, back, backLabel = "Back", icon }: { title: ReactNode; description?: ReactNode; back?: () => void; backLabel?: string; icon?: ReactNode }) {
  return (
    <div className="flex flex-col gap-1.5">
      {back && (
        <Button variant="ghost" size="sm" icon={<ChevronLeft />} onClick={back} className="-ml-2 mb-3 w-fit text-muted-foreground">
          {backLabel}
        </Button>
      )}
      {icon && <div className="mb-3">{icon}</div>}
      <h1 className="text-heading text-ink">{title}</h1>
      {description && <p className="text-body text-muted-foreground">{description}</p>}
    </div>
  );
}

/** Soft 40 px tile above a state title */
export function StateIcon({ children, tone = "neutral" }: { children: ReactNode; tone?: "neutral" | "warning" | "success" }) {
  return (
    <span
      aria-hidden
      className={cn(
        "grid size-10 place-items-center rounded-lg [&_svg]:size-[18px] animate-in zoom-in-90 fade-in-0 duration-300 motion-reduce:animate-none",
        tone === "warning" ? "bg-warning-soft text-warning" : tone === "success" ? "bg-success-soft text-success" : "bg-subtle text-muted-foreground",
      )}
    >
      {children}
    </span>
  );
}

/** An inline text button in ink, underlined on hover */
export function TextLink({ children, onClick }: { children: ReactNode; onClick?: () => void }) {
  return (
    <button type="button" onClick={onClick} className={cn("rounded-sm font-medium text-ink underline-offset-2 hover:underline", focusRing)}>
      {children}
    </button>
  );
}

/** Muted small line, links in ink */
export function AuthNote({ children, className }: { children: ReactNode; className?: string }) {
  return <p className={cn("text-small text-muted-foreground [&_a]:text-ink [&_a]:underline-offset-2 hover:[&_a]:underline", className)}>{children}</p>;
}

/** One state of a form: keyed on the step, so moving between states replays a short staggered arrival. */
export function AuthStep({ id, children }: { id: string; children: ReactNode }) {
  return (
    <div key={id} className={cn("contents", staggerChildren)}>
      {children}
    </div>
  );
}

/**
 * The product at 1:1 in the right panel: the Members page inside the App shell, laid out at 1040 px
 * so Name and Status show whole, cropped by the panel. Inert and hidden from assistive tech: it is a picture, not a second app.
 */
export function AuthProductVisual() {
  return (
    <div aria-hidden inert className="pointer-events-none relative min-h-0 flex-1 select-none overflow-hidden rounded-tl-lg shadow-card">
      <div className="absolute top-0 left-0 h-[900px] w-[1040px] -translate-x-2 -translate-y-2">
        <AppShell active="members" hotkeys={false} runs={null} ask={null}>
          <MembersPage />
        </AppShell>
      </div>
    </div>
  );
}

/** The right panel: a headline, a muted body and the product under it */
export function AuthAside({ title, body, visual }: { title: ReactNode; body?: ReactNode; /** Replaces the product visual */ visual?: ReactNode }) {
  return (
    <>
      <div className="flex max-w-[560px] shrink-0 flex-col gap-2 pt-14 pr-10 pl-14">
        <h2 className="text-heading text-ink">{title}</h2>
        {body && <p className="max-w-[520px] text-body-lg text-muted-foreground">{body}</p>}
      </div>
      <div className="flex min-h-0 flex-1 flex-col pt-10 pl-14">{visual ?? <AuthProductVisual />}</div>
    </>
  );
}
