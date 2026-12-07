import { createElement } from "react";
import { Palette } from "lucide-react";
import { defaultSettingsNav, type SettingsNavGroup } from "@/components/joinery/settings-layout/settings-layout-data";

export type AppearanceTheme = "light" | "dark" | "system";
/** The four Joinery themes. Install the matching registry item (theme-cobalt...) to apply one. */
export type AppearanceAccent = "joinery" | "cobalt" | "forest" | "clay";
export type AppearanceDensity = "comfortable" | "compact";
export type AppearanceFontSize = "small" | "default" | "large";

export type AppearanceValues = {
  theme: AppearanceTheme;
  accent: AppearanceAccent;
  density: AppearanceDensity;
  fontSize: AppearanceFontSize;
  reduceMotion: boolean;
};

export type AppearanceThemeOption = { value: AppearanceTheme; label: string; description: string };

/**
 * One accent. `swatchClassName` is the token that stands for its primary colour in the default
 * palette (bg-ink for Joinery, bg-blue, bg-green, bg-orange), so the picker never hard-codes a hex.
 */
export type AppearanceAccentOption = { value: AppearanceAccent; label: string; description: string; swatchClassName: string };

export type AppearanceData = {
  themes: AppearanceThemeOption[];
  accents: AppearanceAccentOption[];
  densities: { value: AppearanceDensity; label: string }[];
  fontSizes: { value: AppearanceFontSize; label: string; /** "13 px" */ size: string }[];
  copy: {
    header: { title: string; description: string; aside: string };
    theme: { title: string; aside: string };
    accent: { title: string; aside: string; footer: string };
    layout: {
      title: string;
      densityLabel: string;
      densityDescription: string;
      fontSizeLabel: string;
      fontSizeDescription: string;
      motionLabel: string;
      motionDescription: string;
    };
    /** Shown on the tray for a moment after a change */
    saved: string;
  };
  /** The settings nav with Appearance under Your account */
  nav: SettingsNavGroup[];
};

export const defaultAppearanceValues: AppearanceValues = {
  theme: "system",
  accent: "joinery",
  density: "comfortable",
  fontSize: "default",
  reduceMotion: false,
};

export const appearanceNav: SettingsNavGroup[] = defaultSettingsNav.map((group, i) =>
  i === 0 ? { ...group, items: [...group.items, { id: "appearance", label: "Appearance", icon: createElement(Palette) }] } : group,
);

export const defaultAppearanceData: AppearanceData = {
  themes: [
    { value: "light", label: "Light", description: "White pages on a soft grey" },
    { value: "dark", label: "Dark", description: "Easier on the eyes at night" },
    { value: "system", label: "System", description: "Follows macOS, now Light" },
  ],
  accents: [
    { value: "joinery", label: "Joinery", description: "Near-black, neutral greys", swatchClassName: "bg-ink" },
    { value: "cobalt", label: "Cobalt", description: "Cobalt blue, cool grey", swatchClassName: "bg-blue" },
    { value: "forest", label: "Forest", description: "Deep green, green-grey", swatchClassName: "bg-green" },
    { value: "clay", label: "Clay", description: "Terracotta, warm white", swatchClassName: "bg-orange" },
  ],
  densities: [
    { value: "comfortable", label: "Comfortable" },
    { value: "compact", label: "Compact" },
  ],
  fontSizes: [
    { value: "small", label: "Small", size: "12 px" },
    { value: "default", label: "Default", size: "13 px" },
    { value: "large", label: "Large", size: "14 px" },
  ],
  copy: {
    header: { title: "Appearance", description: "How Harbor looks for you, Elena. Saved to your account on every device.", aside: "Changes apply right away" },
    theme: { title: "Theme", aside: "Only for you" },
    accent: { title: "Accent", aside: "For all 64 members of Northwind", footer: "Buttons, links, charts and focus rings follow the accent. Only admins can change it." },
    layout: {
      title: "Layout and text",
      densityLabel: "Density",
      densityDescription: "Fits about a third more rows in tables and lists",
      fontSizeLabel: "Text size",
      fontSizeDescription: "Body text across the app, menus included",
      motionLabel: "Reduce motion",
      motionDescription: "Keeps fades only: no slides, springs or shakes",
    },
    saved: "Saved",
  },
  nav: appearanceNav,
};
