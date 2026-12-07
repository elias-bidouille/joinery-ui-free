"use client";

import { AppShell } from "@/components/joinery/app-shell/app-shell";
import { MembersPage } from "@/components/joinery/app-shell/members-page";

/**
 * The product at 1:1 behind the sign-in form: the Members page inside the App shell, laid out at 1040 px so Name and Status show whole, cropped by the
 * panel. Free items only, so the free Sign in block installs with a free token. Inert and hidden
 * from assistive tech: it is a picture, not a second app.
 */
export function ProductVisual() {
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
