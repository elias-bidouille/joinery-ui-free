"use client";

import { useState, type ReactNode } from "react";
import { ArrowLeft, Check, ChevronRight, Copy, Wrench, House, RotateCw, Search, ServerCrash, SignpostBig } from "lucide-react";
import { cn } from "@/lib/utils";
import { AppShell, BrandMark, type AppShellProps } from "@/components/joinery/app-shell/app-shell";
import { Button } from "@/components/joinery/button/button";
import { Input } from "@/components/joinery/input/input";
import { defaultErrorPagesData, type ErrorLink, type ErrorPageLayout, type ErrorPagesData, type ErrorPageVariant } from "./error-pages-data";

export * from "./error-pages-data";

const focusRing = "outline-none focus-visible:ring-2 focus-visible:ring-focus";

/** Direct children arrive one after the other (40 ms apart, capped at 8). */
const staggerChildren =
  "*:animate-in *:fade-in-0 *:slide-in-from-bottom-1 *:duration-300 *:fill-mode-backwards motion-reduce:*:animate-none " +
  "[&>*:nth-child(2)]:[animation-delay:40ms] [&>*:nth-child(3)]:[animation-delay:80ms] [&>*:nth-child(4)]:[animation-delay:120ms] " +
  "[&>*:nth-child(5)]:[animation-delay:160ms] [&>*:nth-child(n+6)]:[animation-delay:200ms]";

const icons: Record<ErrorPageVariant, ReactNode> = {
  "not-found": <SignpostBig />,
  "server-error": <ServerCrash />,
  maintenance: <Wrench />,
};

/* ------------------------------------------------------------------------------------------------
 * Parts
 * ----------------------------------------------------------------------------------------------*/

/** Grey tray with a title row and a white card of rows, the same as the settings sections */
function ErrorTray({ title, aside, children }: { title?: string; aside?: string; children: ReactNode }) {
  return (
    <section className="flex w-full flex-col rounded-xl bg-tray p-1 text-left">
      {title && (
        <div className="flex h-9 items-center gap-2 px-3">
          <h2 className="text-body font-medium text-ink">{title}</h2>
          {aside && <span className="ml-auto text-small text-muted-foreground">{aside}</span>}
        </div>
      )}
      <div className="flex flex-col gap-0.5 rounded-lg bg-surface p-1 shadow-card">{children}</div>
    </section>
  );
}

function CopyButton({ value }: { value: string }) {
  const [copied, setCopied] = useState(false);
  return (
    <Button
      variant="ghost"
      size="sm"
      iconOnly
      aria-label={copied ? "Copied" : "Copy"}
      icon={copied ? <Check className="animate-in zoom-in-50 fade-in-0 duration-200 motion-reduce:animate-none" /> : <Copy />}
      className="text-muted-foreground"
      onClick={() => {
        navigator.clipboard?.writeText(value).catch(() => {});
        setCopied(true);
        setTimeout(() => setCopied(false), 1500);
      }}
    />
  );
}

export type ErrorPageContentProps = {
  variant?: ErrorPageVariant;
  data?: ErrorPagesData;
  /** Go to Home (404) */
  onHome?: () => void;
  /** Go back (404) */
  onBack?: () => void;
  /** Try again (500, maintenance). The button spins until it resolves. */
  onRetry?: () => Promise<unknown> | void;
  /** Check status / View status page. Defaults to opening data.statusUrl. */
  onStatus?: () => void;
  /** Enter in the 404 search field */
  onSearch?: (query: string) => void;
  /** A suggested page on the 404 */
  onOpen?: (link: ErrorLink) => void;
  className?: string;
};

/** The message of one error page: icon, code, title, description, the way back and what helps next. */
export function ErrorPageContent({ variant = "not-found", data = defaultErrorPagesData, onHome, onBack, onRetry, onStatus, onSearch, onOpen, className }: ErrorPageContentProps) {
  const page = data.pages[variant];
  const [busy, setBusy] = useState(false);
  const [query, setQuery] = useState("");
  const status = onStatus ?? (() => window.open(data.statusUrl, "_blank", "noopener,noreferrer"));
  const retry = async () => {
    setBusy(true);
    try {
      await (onRetry?.() ?? new Promise((r) => setTimeout(r, 900)));
    } finally {
      setBusy(false);
    }
  };

  const actions =
    variant === "not-found" ? (
      <>
        <Button variant="primary" size="lg" icon={<House />} onClick={onHome}>
          {page.primaryLabel}
        </Button>
        <Button size="lg" icon={<ArrowLeft />} onClick={onBack ?? (() => window.history.back())}>
          {page.secondaryLabel}
        </Button>
      </>
    ) : (
      <>
        <Button variant="primary" size="lg" icon={<RotateCw />} loading={busy} onClick={retry}>
          {page.primaryLabel}
        </Button>
        <Button size="lg" onClick={status}>
          {page.secondaryLabel}
        </Button>
      </>
    );

  return (
    <div key={variant} className={cn("flex w-[440px] max-w-full flex-col items-center gap-6 text-center", staggerChildren, className)}>
      <span aria-hidden className="grid size-10 place-items-center rounded-lg bg-subtle text-muted-foreground [&_svg]:size-[18px]">
        {icons[variant]}
      </span>
      <div className="flex flex-col items-center gap-1.5">
        <p className="text-small font-medium text-muted-foreground">{page.code}</p>
        <h1 className="text-heading text-ink">{page.title}</h1>
        <p className="text-body text-muted-foreground">{page.description}</p>
        {variant === "not-found" && <p className="mt-1.5 max-w-full truncate rounded-md bg-subtle px-2 py-0.5 text-small text-muted-foreground">{data.path}</p>}
      </div>
      <div className="flex items-center justify-center gap-2">{actions}</div>

      {variant === "not-found" ? (
        <div className="flex w-full flex-col gap-3">
          <form
            onSubmit={(e) => {
              e.preventDefault();
              if (query.trim()) onSearch?.(query.trim());
            }}
          >
            <Input icon={<Search />} value={query} onChange={(e) => setQuery(e.target.value)} placeholder={data.searchPlaceholder} aria-label={data.searchPlaceholder} />
          </form>
          <ErrorTray title={page.detailsTitle} aside={page.detailsAside}>
            {data.suggestions.map((link) => (
              <button
                key={link.id}
                type="button"
                onClick={() => onOpen?.(link)}
                className={cn("group flex h-9 w-full items-center gap-3 rounded-md px-3 text-left transition-colors duration-150 hover:bg-subtle", focusRing)}
              >
                <span className="shrink-0 text-body font-medium text-ink">{link.label}</span>
                <span className="min-w-0 flex-1 truncate text-body text-muted-foreground">{link.description}</span>
                <ChevronRight aria-hidden className="size-4 shrink-0 text-muted-foreground transition-transform duration-150 group-hover:translate-x-0.5 motion-reduce:transition-none" />
              </button>
            ))}
          </ErrorTray>
        </div>
      ) : (
        page.details && (
          <ErrorTray title={page.detailsTitle} aside={page.detailsAside}>
            {page.details.map((d) => (
              <div key={d.label} className="flex h-9 items-center gap-3 rounded-md px-3">
                <span className="w-28 shrink-0 text-body text-muted-foreground">{d.label}</span>
                <span className="min-w-0 flex-1 truncate text-body text-ink">{d.value}</span>
                {d.copy && <CopyButton value={d.value} />}
              </div>
            ))}
          </ErrorTray>
        )
      )}
    </div>
  );
}

/* ------------------------------------------------------------------------------------------------
 * ErrorPage
 * ----------------------------------------------------------------------------------------------*/

export type ErrorPageProps = ErrorPageContentProps & {
  /** "in-app": inside the App shell, the sidebar still works. "standalone": a full page with the mark, for errors outside the app. */
  layout?: ErrorPageLayout;
  /** Props passed to the AppShell in the in-app layout */
  shell?: Partial<AppShellProps>;
};

const crumbs: Record<ErrorPageVariant, string> = { "not-found": "Page not found", "server-error": "Error", maintenance: "Maintenance" };

/** Page not found, server error and maintenance, in the app frame or on their own page, each with a clear way back. */
export function ErrorPage({ layout = "in-app", shell, className, ...content }: ErrorPageProps) {
  const data = content.data ?? defaultErrorPagesData;
  const variant = content.variant ?? "not-found";

  if (layout === "standalone") {
    return (
      <div className={"text-body " + cn("flex h-full w-full flex-col bg-background text-ink", className)}>
        <header className="flex h-[72px] shrink-0 items-center gap-2 px-8">
          <a href="#" onClick={content.onHome} className={cn("flex items-center gap-2 rounded-sm", focusRing)}>
            <BrandMark size={28} className="size-6 [&_svg]:h-[15px] [&_svg]:w-3" />
            <span className="text-title text-ink">{data.product}</span>
          </a>
        </header>
        <main className="flex min-h-0 flex-1 flex-col items-center justify-center overflow-y-auto px-6 pb-6">
          <ErrorPageContent {...content} />
        </main>
        <footer className="flex h-16 shrink-0 items-center gap-4 px-8 text-small text-muted-foreground">
          <span>© 2026 {data.product}</span>
          <span className="flex-1" />
          {data.footerLinks.map((l) => (
            <a key={l.label} href={l.href} className={cn("rounded-sm transition-colors hover:text-ink", focusRing)}>
              {l.label}
            </a>
          ))}
        </footer>
      </div>
    );
  }

  return (
    <AppShell active="" breadcrumb={[{ label: data.workspace, href: "#" }, { label: crumbs[variant] }]} contentClassName="flex flex-col items-center justify-center" className={className} {...shell}>
      <ErrorPageContent {...content} />
    </AppShell>
  );
}
