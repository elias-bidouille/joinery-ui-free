import type { ComponentProps, ReactNode } from "react";
import { cn } from "@/lib/utils";

export type CardProps = Omit<ComponentProps<"div">, "title"> & {
  /** Heading of the card */
  title?: ReactNode;
  /** Muted text under the title */
  description?: ReactNode;
  /** Controls on the right of the header (a button, a menu) */
  actions?: ReactNode;
  /** Row on the tray under the card, usually buttons with the primary last */
  footer?: ReactNode;
  /** Class of the inner white card */
  contentClassName?: string;
};

/** Tray and card: a grey tray carrying a white card, the footer row sits on the tray. */
export function Card({ title, description, actions, footer, children, className, contentClassName, ...props }: CardProps) {
  const hasHeader = title || description || actions;
  return (
    <div data-slot="card" className={cn("w-full rounded-xl bg-tray p-1", className)} {...props}>
      <div className={cn("flex flex-col gap-3 rounded-lg bg-surface p-4 shadow-card", contentClassName)}>
        {hasHeader ? (
          <div className="flex items-start gap-3">
            <div className="flex min-w-0 flex-1 flex-col gap-0.5">
              {title ? <h3 className="text-body font-medium text-ink">{title}</h3> : null}
              {description ? <p className="text-body text-muted-foreground">{description}</p> : null}
            </div>
            {actions ? <div className="flex shrink-0 items-center gap-1">{actions}</div> : null}
          </div>
        ) : null}
        {children ? <div className="text-body text-ink">{children}</div> : null}
      </div>
      {footer ? <div className="flex items-center justify-end gap-2 pt-1.5 pr-0.5 pb-0.5 pl-3">{footer}</div> : null}
    </div>
  );
}
