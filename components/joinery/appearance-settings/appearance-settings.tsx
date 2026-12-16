"use client";

import { useEffect, useState } from "react";
import { RadioGroup as RadioGroupPrimitive } from "radix-ui";
import { Check } from "lucide-react";
import { cn } from "@/lib/utils";
import { AppShell, type AppShellProps } from "@/components/joinery/app-shell/app-shell";
import { ShellPage } from "@/components/joinery/app-shell/members-page";
import { SettingsLayout, SettingsRow, SettingsSection, settingsBreadcrumb } from "@/components/joinery/settings-layout/settings-layout";
import { SegmentedControl } from "@/components/joinery/segmented-control/segmented-control";
import { Switch } from "@/components/joinery/switch/switch";
import {
  defaultAppearanceData,
  defaultAppearanceValues,
  type AppearanceAccent,
  type AppearanceData,
  type AppearanceDensity,
  type AppearanceFontSize,
  type AppearanceTheme,
  type AppearanceValues,
} from "./appearance-settings-data";

export * from "./appearance-settings-data";

const focusRing = "outline-none focus-visible:ring-2 focus-visible:ring-focus";
const EASE = "ease-[cubic-bezier(0.22,1,0.36,1)]";

/* ------------------------------------------------------------------------------------------------
 * ThemePreview: a small drawing of the app, made of the tokens of one mode
 * ----------------------------------------------------------------------------------------------*/

function Drawing({ accent, density }: { accent: string; density: AppearanceDensity }) {
  const rows = density === "compact" ? 5 : 4;
  return (
    <div className="flex h-full w-full gap-1.5 bg-tray p-1.5">
      <div className="flex w-[30%] flex-col gap-1.5 pt-1 pl-0.5">
        <span className="flex items-center gap-1">
          <span className="size-2.5 rounded-[3px] bg-ink" />
          <span className="h-1.5 w-8 rounded-full bg-border-strong" />
        </span>
        <span className="mt-1 h-3 rounded-sm bg-surface shadow-card" />
        {[10, 8, 9, 7].map((w, i) => (
          <span key={i} className="h-1.5 rounded-full bg-border" style={{ width: `${w * 4}px` }} />
        ))}
      </div>
      <div className={cn("flex min-w-0 flex-1 flex-col rounded-md bg-surface p-2 shadow-card transition-[gap] duration-300 motion-reduce:transition-none", density === "compact" ? "gap-1" : "gap-1.5")}>
        <span className="flex items-center justify-between">
          <span className="h-2 w-12 rounded-full bg-ink" />
          <span className={cn("h-3 w-7 rounded-sm transition-colors duration-300 motion-reduce:transition-none", accent)} />
        </span>
        <span className="h-1.5 w-20 rounded-full bg-border" />
        <span className="mt-1 flex flex-col gap-1 rounded-sm bg-tray p-0.5">
          {Array.from({ length: rows }, (_, i) => (
            <span key={i} className={cn("flex items-center gap-1 rounded-[3px] bg-surface px-1 transition-[height] duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] motion-reduce:transition-none", density === "compact" ? "h-2" : "h-2.5", i >= 4 && "animate-in fade-in-0 duration-300 motion-reduce:animate-none")}>
              <span className="size-1.5 rounded-full bg-border-strong" />
              <span className="h-1 flex-1 rounded-full bg-border" />
            </span>
          ))}
        </span>
      </div>
    </div>
  );
}

export type ThemePreviewProps = { theme: AppearanceTheme; accent?: string; density?: AppearanceDensity; className?: string };

/** The app in one theme: Light and Dark set their own token scope, System shows both halves. */
export function ThemePreview({ theme, accent = "bg-ink", density = "comfortable", className }: ThemePreviewProps) {
  return (
    <div aria-hidden className={cn("relative h-[104px] overflow-hidden rounded-md", className)}>
      <div className={cn("absolute inset-0", theme === "dark" ? "dark" : "light")}>
        <Drawing accent={accent} density={density} />
      </div>
      {theme === "system" && (
        <div className="dark absolute inset-0 [clip-path:inset(0_0_0_50%)]">
          <Drawing accent={accent} density={density} />
        </div>
      )}
    </div>
  );
}

/* ------------------------------------------------------------------------------------------------
 * Pickers
 * ----------------------------------------------------------------------------------------------*/

/** A 16 px radio mark, filled with a check when selected */
function RadioMark({ checked }: { checked: boolean }) {
  return (
    <span
      aria-hidden
      className={cn(
        "grid size-4 shrink-0 place-items-center rounded-full transition-colors duration-150",
        checked ? "bg-primary text-on-primary" : "border-[1.5px] border-border-strong",
      )}
    >
      {checked && <Check strokeWidth={3} className="size-2.5 animate-in zoom-in-50 duration-200 motion-reduce:animate-none" />}
    </span>
  );
}

export type ThemePickerProps = {
  value: AppearanceTheme;
  onValueChange: (value: AppearanceTheme) => void;
  options?: AppearanceData["themes"];
  accent?: string;
  density?: AppearanceDensity;
};

/** Light, Dark and System as preview cards. Radix radio group: arrows move, Space selects. */
export function ThemePicker({ value, onValueChange, options = defaultAppearanceData.themes, accent, density }: ThemePickerProps) {
  return (
    <RadioGroupPrimitive.Root aria-label="Theme" value={value} onValueChange={(v) => onValueChange(v as AppearanceTheme)} orientation="horizontal" className="grid grid-cols-3 gap-1">
      {options.map((o) => {
        const checked = o.value === value;
        return (
          <RadioGroupPrimitive.Item
            key={o.value}
            value={o.value}
            className={cn(
              "group flex flex-col gap-2.5 rounded-lg p-1.5 pb-2.5 text-left transition-[background-color,box-shadow,scale] duration-150 active:scale-[0.99] motion-reduce:transition-none",
              EASE,
              focusRing,
              checked ? "bg-subtle" : "hover:bg-subtle",
            )}
          >
            <ThemePreview
              theme={o.value}
              accent={accent}
              density={density}
              className={cn("outline outline-1 transition-[outline-color] duration-150", checked ? "outline-border-strong" : "outline-border")}
            />
            <span className="flex items-start gap-2 px-1">
              <RadioMark checked={checked} />
              <span className="flex min-w-0 flex-col">
                <span className="text-body font-medium text-ink">{o.label}</span>
                <span className="truncate text-small text-muted-foreground">{o.description}</span>
              </span>
            </span>
          </RadioGroupPrimitive.Item>
        );
      })}
    </RadioGroupPrimitive.Root>
  );
}

export type AccentPickerProps = {
  value: AppearanceAccent;
  onValueChange: (value: AppearanceAccent) => void;
  options?: AppearanceData["accents"];
  disabled?: boolean;
};

/** The four Joinery themes as swatch rows. */
export function AccentPicker({ value, onValueChange, options = defaultAppearanceData.accents, disabled }: AccentPickerProps) {
  return (
    <RadioGroupPrimitive.Root aria-label="Accent" value={value} onValueChange={(v) => onValueChange(v as AppearanceAccent)} disabled={disabled} orientation="horizontal" className="grid grid-cols-4 gap-1">
      {options.map((o) => {
        const checked = o.value === value;
        return (
          <RadioGroupPrimitive.Item
            key={o.value}
            value={o.value}
            className={cn(
              "flex items-center gap-2.5 rounded-md px-2.5 py-2 text-left transition-[background-color,scale] duration-150 active:scale-[0.98] disabled:opacity-50 motion-reduce:transition-none",
              focusRing,
              checked ? "bg-subtle" : "hover:bg-subtle",
            )}
          >
            <span aria-hidden className={cn("grid size-6 shrink-0 place-items-center rounded-full text-surface", o.swatchClassName)}>
              {checked && <Check strokeWidth={3} className="size-3 animate-in zoom-in-50 duration-200 motion-reduce:animate-none" />}
            </span>
            <span className="flex min-w-0 flex-col">
              <span className="text-body font-medium text-ink">{o.label}</span>
              <span className="truncate text-small text-muted-foreground">{o.description}</span>
            </span>
          </RadioGroupPrimitive.Item>
        );
      })}
    </RadioGroupPrimitive.Root>
  );
}

/* ------------------------------------------------------------------------------------------------
 * AppearanceSection: the content of the section
 * ----------------------------------------------------------------------------------------------*/

export type AppearanceSectionProps = {
  values: AppearanceValues;
  onChange: <K extends keyof AppearanceValues>(key: K, value: AppearanceValues[K]) => void;
  data?: AppearanceData;
  /** Members who are not admins see the accent, but cannot change it */
  canEditAccent?: boolean;
};

/** Theme cards, the accent, density, text size and reduce motion. */
export function AppearanceSection({ values, onChange, data = defaultAppearanceData, canEditAccent = true }: AppearanceSectionProps) {
  const copy = data.copy;
  const accent = data.accents.find((a) => a.value === values.accent)?.swatchClassName;
  return (
    <>
      <SettingsSection title={copy.theme.title} aside={copy.theme.aside}>
        <ThemePicker value={values.theme} onValueChange={(v) => onChange("theme", v)} options={data.themes} accent={accent} density={values.density} />
      </SettingsSection>

      <SettingsSection title={copy.accent.title} aside={copy.accent.aside} footer={copy.accent.footer}>
        <AccentPicker value={values.accent} onValueChange={(v) => onChange("accent", v)} options={data.accents} disabled={!canEditAccent} />
      </SettingsSection>

      <SettingsSection title={copy.layout.title}>
        <SettingsRow label={copy.layout.densityLabel} description={copy.layout.densityDescription}>
          <SegmentedControl
            aria-label={copy.layout.densityLabel}
            value={values.density}
            onValueChange={(v) => onChange("density", v as AppearanceDensity)}
            items={data.densities.map((d) => ({ value: d.value, label: d.label }))}
          />
        </SettingsRow>
        <SettingsRow label={copy.layout.fontSizeLabel} description={copy.layout.fontSizeDescription}>
          <SegmentedControl
            aria-label={copy.layout.fontSizeLabel}
            value={values.fontSize}
            onValueChange={(v) => onChange("fontSize", v as AppearanceFontSize)}
            items={data.fontSizes.map((f) => ({ value: f.value, label: f.label }))}
          />
          <span className="ml-1 text-small text-muted-foreground tabular-nums">{data.fontSizes.find((f) => f.value === values.fontSize)?.size}</span>
        </SettingsRow>
        <SettingsRow label={copy.layout.motionLabel} description={copy.layout.motionDescription}>
          <Switch aria-label={copy.layout.motionLabel} checked={values.reduceMotion} onCheckedChange={(v) => onChange("reduceMotion", v)} />
        </SettingsRow>
      </SettingsSection>
    </>
  );
}

/* ------------------------------------------------------------------------------------------------
 * AppearanceSettingsBlock
 * ----------------------------------------------------------------------------------------------*/

export type AppearanceSettingsBlockProps = {
  /** Values on mount */
  values?: Partial<AppearanceValues>;
  /** Called on every change: appearance applies right away, there is no save button */
  onChange?: (values: AppearanceValues) => Promise<unknown> | void;
  data?: AppearanceData;
  canEditAccent?: boolean;
  /** Props passed to the AppShell (sidebar data, hotkeys...) */
  shell?: Partial<AppShellProps>;
};

/** The Appearance settings block: SettingsLayout on Appearance inside the AppShell with Settings active. */
export function AppearanceSettingsBlock({ values: initial, onChange, data = defaultAppearanceData, canEditAccent, shell }: AppearanceSettingsBlockProps) {
  const [section, setSection] = useState("appearance");
  const [values, setValues] = useState<AppearanceValues>({ ...defaultAppearanceValues, ...initial });
  const [saved, setSaved] = useState(0);

  useEffect(() => {
    if (!saved) return;
    const t = setTimeout(() => setSaved(0), 1600);
    return () => clearTimeout(t);
  }, [saved]);

  const change = <K extends keyof AppearanceValues>(key: K, value: AppearanceValues[K]) => {
    const next = { ...values, [key]: value };
    setValues(next);
    setSaved((n) => n + 1);
    onChange?.(next);
  };

  const header = {
    title: data.copy.header.title,
    description: data.copy.header.description,
    aside: saved ? (
      <span key={saved} className="flex items-center gap-1.5 text-ink animate-in fade-in-0 duration-200 motion-reduce:animate-none">
        <Check aria-hidden className="size-3.5" />
        {data.copy.saved}
      </span>
    ) : (
      data.copy.header.aside
    ),
  };

  return (
    <AppShell active="settings" breadcrumb={[...settingsBreadcrumb("general").slice(0, 2), { label: data.copy.header.title }]} {...shell}>
      {(active) =>
        active === "settings" ? (
          <SettingsLayout section={section} onSectionChange={setSection} nav={data.nav} header={section === "appearance" ? header : undefined}>
            {section === "appearance" ? (
              <AppearanceSection values={values} onChange={change} data={data} canEditAccent={canEditAccent} />
            ) : (
              <div className="rounded-xl bg-tray p-1">
                <div className="rounded-lg bg-surface p-10 text-center text-body text-muted-foreground shadow-card">This section has its own block.</div>
              </div>
            )}
          </SettingsLayout>
        ) : (
          <ShellPage id={active} />
        )
      }
    </AppShell>
  );
}
