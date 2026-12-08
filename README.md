# Joinery UI, free items

![An agent installs three Joinery screens with the shadcn CLI](.github/demo.gif)

<sub>Dashboard overview, data table and settings layout, all three free in this repo.</sub>

shadcn/ui gives you buttons and inputs, not the screens a SaaS app is made of. [Joinery UI](https://joineryui.com) is a shadcn registry of complete in-app screens, so you or your coding agent can add billing, members or settings in one command instead of building them from primitives.

- **Screens, not only primitives**: billing, members, settings, data tables, dashboards and AI agents.
- **One command, no account**: `npx shadcn@latest add https://joineryui.com/r/<name>.json` brings the theme, the npm packages and every item a piece builds on.
- **Your code**: the source lands in your repo, there is no runtime package to keep up to date.
- **Ready for agents**: llms.txt, an agent skill and a read-only docs MCP server, so Claude Code, Cursor or Codex pick the right item.
- **React, Tailwind CSS 4 and Radix UI**, designed in Figma first.

This repository mirrors the source of the 88 free items, exactly as the shadcn CLI installs them. The 107 Pro items live on [joineryui.com](https://joineryui.com/pricing).

## Install

No account or token needed. Add any free item from its URL:

```bash
npx shadcn@latest add https://joineryui.com/r/<name>.json
```

For example `npx shadcn@latest add https://joineryui.com/r/data-table.json`. The CLI adds the Joinery theme, the npm packages and every item a piece builds on. You can also copy a folder from `components/joinery` by hand; it expects the Joinery theme tokens and `cn` from `@/lib/utils`.

Pro items install with `@joinery/<name>` and a Pro token, see [the docs](https://joineryui.com/docs).

## Using with AI

- [llms.txt](https://joineryui.com/llms.txt) and [llms-full.txt](https://joineryui.com/llms-full.txt) for coding agents
- [Joinery agent skill](https://joineryui.com/skills/joinery/SKILL.md) for Claude Code, Codex and Cursor

## Components

| Name | Description |
| --- | --- |
| [Accordion](https://joineryui.com/components/accordion) | Sections that open one at a time or several at once, for FAQs and long settings. |
| [Agent monitor](https://joineryui.com/components/agent-monitor) | One agent and what it is doing now, with live status, the task, its tools and the spend so far. Folds into a pill. |
| [Alert](https://joineryui.com/components/alert) | Inline message about the page or a recent action. Stays in the layout until the problem is solved, unlike a toast. |
| [Alert dialog](https://joineryui.com/components/alert-dialog) | Asks to confirm before an action that cannot be undone, with a destructive variant. |
| [App logo](https://joineryui.com/components/app-logo) | The logo of a connected app on a small tile, Slack, Stripe, HubSpot and 20 more. Unknown apps fall back to their initial. |
| [Area chart](https://joineryui.com/components/area-chart) | A series over time with a soft fill, stacked or compared with the previous period. |
| [Avatar](https://joineryui.com/components/avatar) | A person or a workspace. Initials on a muted fill when there is no photo, plus a group to show members at a glance. |
| [Badge](https://joineryui.com/components/badge) | Short status next to a title, in a table cell or on a card. Six tones on soft fills. |
| [Bar chart](https://joineryui.com/components/bar-chart) | Values per day or per category, grouped or stacked, vertical or horizontal. |
| [Breadcrumb](https://joineryui.com/components/breadcrumb) | The trail from the top of a hierarchy to the page you are on, the current page last in ink. |
| [Button](https://joineryui.com/components/button) | Triggers an action. Primary, secondary, ghost and destructive, in 24, 28 and 32 px. |
| [Card](https://joineryui.com/components/card) | Grouped content on a surface. Header with title and description, a free content slot, and optional footer actions. |
| [Chart legend](https://joineryui.com/components/chart-legend) | The shared legend of the charts: series you can hide, with their colour and total. |
| [Chart tooltip](https://joineryui.com/components/chart-tooltip) | The shared tooltip of the charts: the date, one row per series with its value and change. |
| [Checkbox](https://joineryui.com/components/checkbox) | Binary or mixed choice inside forms and tables. Checked, unchecked and indeterminate. |
| [Collapsible](https://joineryui.com/components/collapsible) | One block of content that shows and hides under its trigger, such as advanced options. |
| [Combobox](https://joineryui.com/components/combobox) | A select you can type into, to find one option or several in a long list. |
| [Command menu](https://joineryui.com/components/command-menu) | A search field over a list of commands, opened with mod+K from anywhere in the app. |
| [Compact breakdown](https://joineryui.com/components/compact-breakdown) | One total split into a few parts: a segmented bar, a legend with amounts and shares, and a range switch. |
| [Connection access row](https://joineryui.com/components/connection-access-row) | Can view or Can edit per connected app, its scopes as chips, and a switch to make the agent ask before each write. |
| [Context menu](https://joineryui.com/components/context-menu) | The actions for a row or a card on right click, with shortcuts, submenus and a destructive item. |
| [Date picker](https://joineryui.com/components/date-picker) | One day: a field in the Input look that opens a month in a small card. |
| [Date range picker](https://joineryui.com/components/date-range-picker) | A range of days with presets, two months and a compare switch. |
| [Description list](https://joineryui.com/components/description-list) | Label and value rows for a detail panel, with copy, edit and empty values. |
| [Dialog](https://joineryui.com/components/dialog) | A modal that asks for a decision or a short form, actions on the right with the primary last. |
| [Donut chart](https://joineryui.com/components/donut-chart) | Parts of a total around a ring, the total in the middle and a legend with shares. |
| [Dropdown menu](https://joineryui.com/components/dropdown-menu) | A list of actions that opens from a button. Quiet rows, checked rows in ink, destructive rows in red. |
| [Dropzone](https://joineryui.com/components/dropzone) | A drop area for files with a browse link and a list that follows each upload. |
| [Empty state](https://joineryui.com/components/empty-state) | What a list shows while there is nothing in it: an icon, a title, one line and a button for the first step. |
| [Field](https://joineryui.com/components/field) | Label, control and helper text in one block. Wraps Input, Textarea or Select and carries the error. |
| [Field suggestion](https://joineryui.com/components/field-suggestion) | A ghost value the agent already knows inside the field, Tab to accept, with its source shown. |
| [Filter menu](https://joineryui.com/components/filter-menu) | A filter panel with active filters as chips, collapsible groups of checkboxes and keyboard hints. |
| [Hover card](https://joineryui.com/components/hover-card) | A preview of a person, a record or a link that opens on hover, before you click. |
| [Input](https://joineryui.com/components/input) | Single-line text entry with five states, an optional leading icon and an error icon. |
| [Input group](https://joineryui.com/components/input-group) | An input with a prefix, a suffix or an attached button, such as a URL, a price or a copy field. |
| [Kbd](https://joineryui.com/components/kbd) | A keyboard key or shortcut, inline in text, menus and tooltips. |
| [KPI chart](https://joineryui.com/components/kpi-chart) | One headline number with its change and a line per series, with a hover guide and tooltip. |
| [Line chart](https://joineryui.com/components/line-chart) | One or several series over time, with a hover line, a tooltip and a legend. |
| [Number input](https://joineryui.com/components/number-input) | A number field with step buttons, min and max, and keyboard arrows. |
| [OTP input](https://joineryui.com/components/otp-input) | Six boxes for a one-time code, with a resend timer, an error line and a verified chip. |
| [Pagination](https://joineryui.com/components/pagination) | The range in view, previous and next, page numbers and an optional rows per page choice. |
| [Password input](https://joineryui.com/components/password-input) | A password field with a show toggle and a strength meter with the rules still missing. |
| [Popover](https://joineryui.com/components/popover) | A small floating card attached to its trigger: a short form, a few settings, an explanation. |
| [Profile menu](https://joineryui.com/components/profile-menu) | The account menu behind the avatar: identity, a few links, log out and setup progress. |
| [Progress](https://joineryui.com/components/progress) | A thin bar on a gray track for work with a known length. |
| [Radio group](https://joineryui.com/components/radio-group) | One choice among a few visible options, each with a label and an optional description. |
| [Resizable](https://joineryui.com/components/resizable) | Panels split by a handle you drag, side by side or stacked, with min sizes and collapse. |
| [Running now](https://joineryui.com/components/running-now) | Status pill for background agent runs: how many run, how many need you, with a dropdown to act. |
| [Scroll area](https://joineryui.com/components/scroll-area) | A scroll container with a thin scrollbar and fading edges, for lists inside cards and menus. |
| [Search input](https://joineryui.com/components/search-input) | A search field with a shortcut hint, a clear button and a loading state. |
| [Segmented control](https://joineryui.com/components/segmented-control) | Switch between a few views: a pill on a soft track, or an underline for page sections. |
| [Select](https://joineryui.com/components/select) | Choice from a list of options in a compact trigger. |
| [Separator](https://joineryui.com/components/separator) | A hairline between groups of content, horizontal, vertical or with a short label. |
| [Setup guide](https://joineryui.com/components/setup-guide) | An onboarding checklist: progress on top, groups of tasks and the next task on the tray. |
| [Sheet](https://joineryui.com/components/sheet) | A panel that slides in from the side for a record, a form or filters, without leaving the page. |
| [Sidebar](https://joineryui.com/components/sidebar) | The navigation column of an app: workspace switcher, search, pages with a sliding active row, agents with their status, credits and the user menu. |
| [Skeleton](https://joineryui.com/components/skeleton) | A gray shape that stands in for text, an avatar or a block while data loads. |
| [Slider](https://joineryui.com/components/slider) | Pick a value or a range on a track, with steps, marks and the value beside it. |
| [Sparkline](https://joineryui.com/components/sparkline) | A tiny trend line for table cells and KPI tiles, with the last point marked. |
| [Spinner](https://joineryui.com/components/spinner) | A small arc turning on a faint ring, for work that is happening right now. |
| [Stepper form](https://joineryui.com/components/stepper-form) | A multi-step form in one card: numbered steps on the tray, one question per step. |
| [Switch](https://joineryui.com/components/switch) | Instant on or off setting, where the change applies without a submit button. |
| [Table](https://joineryui.com/components/table) | Rows of records on one card: a quiet head, 44 px rows and an optional Pagination. |
| [Tabs](https://joineryui.com/components/tabs) | Underline tabs over a page or a card, with counts and a sliding active line. |
| [Tag input](https://joineryui.com/components/tag-input) | A field that turns typed or pasted values into removable chips. |
| [Textarea](https://joineryui.com/components/textarea) | Multi-line text entry for notes, descriptions and messages. |
| [Time picker](https://joineryui.com/components/time-picker) | A time of day picked from a list of steps, in the Input look. |
| [Timeline](https://joineryui.com/components/timeline) | A vertical list of events with an icon, who did it and when, the base of activity and audit views. |
| [Toast](https://joineryui.com/components/toast) | One notice on a white card with a label, a title, a line and one action. Several stack. |
| [Toggle group](https://joineryui.com/components/toggle-group) | A row of toggle buttons: filters, formatting, visible columns. |
| [Tooltip](https://joineryui.com/components/tooltip) | A short hint on hover or keyboard focus. Dark in both themes, with an optional shortcut. |
| [Usage meter](https://joineryui.com/components/usage-meter) | Plan usage: credits against the limit, the split by feature, a bar per day and the quotas. |

## Screens

| Name | Description |
| --- | --- |
| [App shell](https://joineryui.com/screens/app-shell) | The frame of a signed-in product: sidebar navigation, top bar with breadcrumb and search, command menu and user menu. |
| [Appearance settings](https://joineryui.com/screens/appearance-settings) | Theme Light, Dark or System with previews, density and the accent of the workspace. |
| [Command palette](https://joineryui.com/screens/command-palette) | Global search over pages, people, records and actions, with recent items and shortcuts. |
| [Danger zone](https://joineryui.com/screens/danger-zone) | Transfer ownership, export everything and delete the workspace, each with its consequences. |
| [Dashboard overview](https://joineryui.com/screens/dashboard-overview) | The home page of the product: date range, a KPI row, the main chart, a breakdown, plan usage and recent activity. |
| [Data table](https://joineryui.com/screens/data-table) | The main list of a resource: saved views, search, quick filters, selection, row actions and pagination. |
| [Empty states](https://joineryui.com/screens/empty-states) | First run, no results, error and no permission, each with its own way out. |
| [Error pages](https://joineryui.com/screens/error-pages) | Page not found, server error and maintenance, each with a clear way back. |
| [Forgot password](https://joineryui.com/screens/forgot-password) | Ask for a reset link by email, then a sent state with resend and a way back to sign in. |
| [Onboarding checklist](https://joineryui.com/screens/onboarding-checklist) | A setup checklist on Home: six steps, each with a reason and one action. |
| [Profile settings](https://joineryui.com/screens/profile-settings) | Profile, sign-in and security, plus how agents should address you and when to ask. |
| [Reset password](https://joineryui.com/screens/reset-password) | Choose a new password with the strength rules, confirm it, then sign in again. |
| [Settings layout](https://joineryui.com/screens/settings-layout) | The shared settings frame: section nav, label and control rows, and a floating save bar. |
| [Sign in](https://joineryui.com/screens/sign-in) | Google, Microsoft and SAML SSO, work email with a magic link and a 6-digit code, and a product visual. |
| [Sign up](https://joineryui.com/screens/sign-up) | Sign up with workspace creation in four steps: account, workspace, invite, done. |
| [Verify email](https://joineryui.com/screens/verify-email) | Enter the 6-digit code sent by email, with resend after a countdown and change email. |

## License

MIT for the code in this repository, see [LICENSE](LICENSE). Pro items and the Figma file are covered by the [Joinery terms](https://joineryui.com/terms).
