import type { ReactNode } from "react";
import { ChevronLeft } from "lucide-react";
import { cn } from "@/lib/utils";
import { BrandMark } from "@/components/joinery/app-shell/app-shell";
import { Button } from "@/components/joinery/button/button";
import { AppLogo, AppLogoMark, appLogoName } from "@/components/joinery/app-logo/app-logo";

/* Shared by Sign in and Sign up: the two-column auth page, its top bar and footer, provider buttons. */

const focusRing = "outline-none focus-visible:ring-2 focus-visible:ring-focus";

export type AuthLink = { label: string; href?: string; onClick?: () => void };

export type AuthLayoutProps = {
  /** Product name next to the mark */
  product?: string;
  /** "New to Harbor?" */
  question?: string;
  /** "Create account" or "Sign in", on the right of the top bar */
  switchAction?: AuthLink;
  /** "© 2026 Harbor" */
  copyright?: string;
  links?: AuthLink[];
  /** The form, centred in a 360 px column */
  children: ReactNode;
  /** The right panel: a product visual or a live preview */
  aside?: ReactNode;
  className?: string;
};

export const defaultAuthFooterLinks: AuthLink[] = [{ label: "Privacy", href: "#" }, { label: "Terms", href: "#" }, { label: "Help", href: "#" }];

/** Form on the left (top bar, centred form, footer), visual on the right in a grey tray. */
export function AuthLayout({ product = "Harbor", question, switchAction, copyright = `© 2026 ${product}`, links = defaultAuthFooterLinks, children, aside, className }: AuthLayoutProps) {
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
        <aside className="relative flex w-[784px] shrink-0 flex-col overflow-hidden rounded-xl bg-tray animate-in fade-in-0 duration-500 fill-mode-backwards [animation-delay:120ms] motion-reduce:animate-none">
          {aside}
        </aside>
      )}
    </div>
  );
}

/** Title and muted line at the top of a form */
export function AuthHead({ title, description, back, icon }: { title: ReactNode; description?: ReactNode; back?: () => void; icon?: ReactNode }) {
  return (
    <div className="flex flex-col gap-1.5">
      {back && (
        <Button variant="ghost" size="sm" icon={<ChevronLeft />} onClick={back} className="-ml-2 mb-3 w-fit text-muted-foreground">
          Back
        </Button>
      )}
      {icon && <div className="mb-3">{icon}</div>}
      <h1 className="text-heading text-ink">{title}</h1>
      {description && <p className="text-body text-muted-foreground">{description}</p>}
    </div>
  );
}

/** Brand mark of a provider (Google, Microsoft...). Unknown providers show their initial on a tile. */
export function ProviderMark({ name }: { name: string }) {
  if (appLogoName(name)) return <AppLogoMark app={name} />;
  return <AppLogo app={name} size={16} />;
}

export type AuthProvider = { id: string; label: string; /** Brand name for the mark; none hides it */ mark?: string };

/** Full-width secondary buttons, one per provider */
export function ProviderButtons({ providers, onSelect }: { providers: AuthProvider[]; onSelect?: (id: string) => void }) {
  return (
    <div className="flex flex-col gap-2">
      {providers.map((p) => (
        <Button key={p.id} size="lg" className="w-full" icon={p.mark ? <ProviderMark name={p.mark} /> : undefined} onClick={() => onSelect?.(p.id)}>
          {p.label}
        </Button>
      ))}
    </div>
  );
}

/** "or" between the providers and the email form */
export function AuthDivider({ label = "or" }: { label?: string }) {
  return (
    <div role="none" className="flex h-4 items-center gap-2.5">
      <span className="h-px flex-1 bg-border" />
      <span className="text-small text-muted-foreground">{label}</span>
      <span className="h-px flex-1 bg-border" />
    </div>
  );
}

/** Muted legal line with underlined links */
export function AuthLegal({ children }: { children: ReactNode }) {
  return <p className="text-small text-muted-foreground [&_a]:text-ink [&_a]:underline-offset-2 hover:[&_a]:underline">{children}</p>;
}

/** Head of the right panel: a headline and a muted body */
export function AuthAsideHead({ title, body, align = "start", className }: { title: ReactNode; body?: ReactNode; align?: "start" | "center"; className?: string }) {
  return (
    <div className={cn("flex flex-col gap-2", align === "center" && "items-center text-center", className)}>
      <h2 className="text-heading text-ink">{title}</h2>
      {body && <p className="text-body-lg text-muted-foreground">{body}</p>}
    </div>
  );
}
