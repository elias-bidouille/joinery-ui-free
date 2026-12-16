# Joinery UI: free shadcn/ui screens and components for SaaS apps

[Website](https://joineryui.com) | [Components](https://joineryui.com/components) | [Screens](https://joineryui.com/screens) | [Docs](https://joineryui.com/docs) | [Figma](https://www.figma.com/community/file/1715092933923899363) | [Pro](https://joineryui.com/pricing)

88 free, MIT licensed shadcn/ui blocks for the inside of a SaaS app: dashboard, data table, settings, auth pages, onboarding, command palette, empty states and the app shell around them. React, Tailwind CSS 4 and Radix UI, installed with the shadcn CLI. No account, no token.

```bash
npx shadcn@latest add https://joineryui.com/r/dashboard-overview.json
```

![An agent installs three Joinery screens with the shadcn CLI](.github/demo.gif)

<sub>Dashboard overview, data table and settings layout, all three free in this repo.</sub>

## Why Joinery

shadcn/ui gives you buttons and inputs, not the screens a SaaS app is made of. [Joinery UI](https://joineryui.com) is a shadcn registry of complete in-app screens, so you or your coding agent can add a dashboard, a data table or account settings in one command instead of building them from primitives.

- **Screens, not only primitives**: 16 free screens and 72 free components in this repo, each with a live preview on [joineryui.com](https://joineryui.com).
- **One command, no account**: the CLI brings the theme, the npm packages and every item a piece builds on.
- **Your code**: the source lands in your repo, there is no runtime package to keep up to date.
- **Light and dark**: every item follows the same shadcn tokens in both modes.
- **Ready for agents**: llms.txt, an agent skill and a docs MCP server, so Claude Code, Cursor or Codex pick the right item.
- **Works with Next.js and Vite**: any React app with Tailwind CSS 4 and shadcn set up on Radix.

## Install

Set up shadcn/ui in your app if it is not done yet, then add any free item from its URL:

```bash
npx shadcn@latest add https://joineryui.com/r/<name>.json
```

`<name>` is the last column of the tables below. Files land in `components/joinery/<name>/` with an `index.ts`, so each item imports in one line. You can also copy a folder from `components/joinery` by hand; it expects the Joinery theme tokens and `cn` from `@/lib/utils`.

## Using with AI

- [llms.txt](https://joineryui.com/llms.txt) and [llms-full.txt](https://joineryui.com/llms-full.txt) for coding agents
- [Joinery agent skill](https://joineryui.com/skills/joinery/SKILL.md) for Claude Code, Codex and Cursor
- Docs MCP server and the shadcn MCP setup in [the docs](https://joineryui.com/docs)

## Figma

The free components and screens are on the Figma Community: [Joinery UI Free](https://www.figma.com/community/file/1715092933923899363), with light and dark modes and variables named like the code tokens. Each item page on [joineryui.com](https://joineryui.com) also has a Copy for Figma button that pastes the item, variants included, into any Figma file.

## Free screens

| Screen | Description | Name |
| --- | --- | --- |
| [App shell](https://joineryui.com/screens/app-shell) | The frame of a signed-in product: sidebar navigation, top bar with breadcrumb and search, command menu and user menu. | `app-shell` |
| [Appearance settings](https://joineryui.com/screens/appearance-settings) | Theme Light, Dark or System with previews, density and the accent of the workspace. | `appearance-settings` |
| [Command palette](https://joineryui.com/screens/command-palette) | Global search over pages, people, records and actions, with recent items and shortcuts. | `command-palette` |
| [Danger zone](https://joineryui.com/screens/danger-zone) | Transfer ownership, export everything and delete the workspace, each with its consequences. | `danger-zone` |
| [Dashboard overview](https://joineryui.com/screens/dashboard-overview) | The home page of the product: date range, a KPI row, the main chart, a breakdown, plan usage and recent activity. | `dashboard-overview` |
| [Data table](https://joineryui.com/screens/data-table) | The main list of a resource: saved views, search, quick filters, selection, row actions and pagination. | `data-table` |
| [Empty states](https://joineryui.com/screens/empty-states) | First run, no results, error and no permission, each with its own way out. | `empty-states` |
| [Error pages](https://joineryui.com/screens/error-pages) | Page not found, server error and maintenance, each with a clear way back. | `error-pages` |
| [Forgot password](https://joineryui.com/screens/forgot-password) | Ask for a reset link by email, then a sent state with resend and a way back to sign in. | `forgot-password` |
| [Onboarding checklist](https://joineryui.com/screens/onboarding-checklist) | A setup checklist on Home: six steps, each with a reason and one action. | `onboarding-checklist` |
| [Profile settings](https://joineryui.com/screens/profile-settings) | Profile, sign-in and security, plus how agents should address you and when to ask. | `profile-settings` |
| [Reset password](https://joineryui.com/screens/reset-password) | Choose a new password with the strength rules, confirm it, then sign in again. | `reset-password` |
| [Settings layout](https://joineryui.com/screens/settings-layout) | The shared settings frame: section nav, label and control rows, and a floating save bar. | `settings-layout` |
| [Sign in](https://joineryui.com/screens/sign-in) | Google, Microsoft and SAML SSO, work email with a magic link and a 6-digit code, and a product visual. | `sign-in` |
| [Sign up](https://joineryui.com/screens/sign-up) | Sign up with workspace creation in four steps: account, workspace, invite, done. | `sign-up` |
| [Verify email](https://joineryui.com/screens/verify-email) | Enter the 6-digit code sent by email, with resend after a countdown and change email. | `verify-email` |

## Free components

| Component | Description | Name |
| --- | --- | --- |
| [Accordion](https://joineryui.com/components/accordion) | Sections that open one at a time or several at once, for FAQs and long settings. | `accordion` |
| [Agent monitor](https://joineryui.com/components/agent-monitor) | One agent and what it is doing now, with live status, the task, its tools and the spend so far. Folds into a pill. | `agent-monitor` |
| [Alert](https://joineryui.com/components/alert) | Inline message about the page or a recent action. Stays in the layout until the problem is solved, unlike a toast. | `alert` |
| [Alert dialog](https://joineryui.com/components/alert-dialog) | Asks to confirm before an action that cannot be undone, with a destructive variant. | `alert-dialog` |
| [App logo](https://joineryui.com/components/app-logo) | The logo of a connected app on a small tile, Slack, Stripe, HubSpot and 20 more. Unknown apps fall back to their initial. | `app-logo` |
| [Area chart](https://joineryui.com/components/area-chart) | A series over time with a soft fill, stacked or compared with the previous period. | `area-chart` |
| [Avatar](https://joineryui.com/components/avatar) | A person or a workspace. Initials on a muted fill when there is no photo, plus a group to show members at a glance. | `avatar` |
| [Badge](https://joineryui.com/components/badge) | Short status next to a title, in a table cell or on a card. Six tones on soft fills. | `badge` |
| [Bar chart](https://joineryui.com/components/bar-chart) | Values per day or per category, grouped or stacked, vertical or horizontal. | `bar-chart` |
| [Breadcrumb](https://joineryui.com/components/breadcrumb) | The trail from the top of a hierarchy to the page you are on, the current page last in ink. | `breadcrumb` |
| [Button](https://joineryui.com/components/button) | Triggers an action. Primary, secondary, ghost and destructive, in 24, 28 and 32 px. | `button` |
| [Card](https://joineryui.com/components/card) | Grouped content on a surface. Header with title and description, a free content slot, and optional footer actions. | `card` |
| [Chart legend](https://joineryui.com/components/chart-legend) | The shared legend of the charts: series you can hide, with their colour and total. | `chart-legend` |
| [Chart tooltip](https://joineryui.com/components/chart-tooltip) | The shared tooltip of the charts: the date, one row per series with its value and change. | `chart-tooltip` |
| [Checkbox](https://joineryui.com/components/checkbox) | Binary or mixed choice inside forms and tables. Checked, unchecked and indeterminate. | `checkbox` |
| [Collapsible](https://joineryui.com/components/collapsible) | One block of content that shows and hides under its trigger, such as advanced options. | `collapsible` |
| [Combobox](https://joineryui.com/components/combobox) | A select you can type into, to find one option or several in a long list. | `combobox` |
| [Command menu](https://joineryui.com/components/command-menu) | A search field over a list of commands, opened with mod+K from anywhere in the app. | `command-menu` |
| [Compact breakdown](https://joineryui.com/components/compact-breakdown) | One total split into a few parts: a segmented bar, a legend with amounts and shares, and a range switch. | `compact-breakdown` |
| [Connection access row](https://joineryui.com/components/connection-access-row) | Can view or Can edit per connected app, its scopes as chips, and a switch to make the agent ask before each write. | `connection-access-row` |
| [Context menu](https://joineryui.com/components/context-menu) | The actions for a row or a card on right click, with shortcuts, submenus and a destructive item. | `context-menu` |
| [Date picker](https://joineryui.com/components/date-picker) | One day: a field in the Input look that opens a month in a small card. | `date-picker` |
| [Date range picker](https://joineryui.com/components/date-range-picker) | A range of days with presets, two months and a compare switch. | `date-range-picker` |
| [Description list](https://joineryui.com/components/description-list) | Label and value rows for a detail panel, with copy, edit and empty values. | `description-list` |
| [Dialog](https://joineryui.com/components/dialog) | A modal that asks for a decision or a short form, actions on the right with the primary last. | `dialog` |
| [Donut chart](https://joineryui.com/components/donut-chart) | Parts of a total around a ring, the total in the middle and a legend with shares. | `donut-chart` |
| [Dropdown menu](https://joineryui.com/components/dropdown-menu) | A list of actions that opens from a button. Quiet rows, checked rows in ink, destructive rows in red. | `dropdown-menu` |
| [Dropzone](https://joineryui.com/components/dropzone) | A drop area for files with a browse link and a list that follows each upload. | `dropzone` |
| [Empty state](https://joineryui.com/components/empty-state) | What a list shows while there is nothing in it: an icon, a title, one line and a button for the first step. | `empty-state` |
| [Field](https://joineryui.com/components/field) | Label, control and helper text in one block. Wraps Input, Textarea or Select and carries the error. | `field` |
| [Field suggestion](https://joineryui.com/components/field-suggestion) | A ghost value the agent already knows inside the field, Tab to accept, with its source shown. | `field-suggestion` |
| [Filter menu](https://joineryui.com/components/filter-menu) | A filter panel with active filters as chips, collapsible groups of checkboxes and keyboard hints. | `filter-menu` |
| [Hover card](https://joineryui.com/components/hover-card) | A preview of a person, a record or a link that opens on hover, before you click. | `hover-card` |
| [Input](https://joineryui.com/components/input) | Single-line text entry with five states, an optional leading icon and an error icon. | `input` |
| [Input group](https://joineryui.com/components/input-group) | An input with a prefix, a suffix or an attached button, such as a URL, a price or a copy field. | `input-group` |
| [Kbd](https://joineryui.com/components/kbd) | A keyboard key or shortcut, inline in text, menus and tooltips. | `kbd` |
| [KPI chart](https://joineryui.com/components/kpi-chart) | One headline number with its change and a line per series, with a hover guide and tooltip. | `kpi-chart` |
| [Line chart](https://joineryui.com/components/line-chart) | One or several series over time, with a hover line, a tooltip and a legend. | `line-chart` |
| [Number input](https://joineryui.com/components/number-input) | A number field with step buttons, min and max, and keyboard arrows. | `number-input` |
| [OTP input](https://joineryui.com/components/otp-input) | Six boxes for a one-time code, with a resend timer, an error line and a verified chip. | `otp-input` |
| [Pagination](https://joineryui.com/components/pagination) | The range in view, previous and next, page numbers and an optional rows per page choice. | `pagination` |
| [Password input](https://joineryui.com/components/password-input) | A password field with a show toggle and a strength meter with the rules still missing. | `password-input` |
| [Popover](https://joineryui.com/components/popover) | A small floating card attached to its trigger: a short form, a few settings, an explanation. | `popover` |
| [Profile menu](https://joineryui.com/components/profile-menu) | The account menu behind the avatar: identity, a few links, log out and setup progress. | `profile-menu` |
| [Progress](https://joineryui.com/components/progress) | A thin bar on a gray track for work with a known length. | `progress` |
| [Radio group](https://joineryui.com/components/radio-group) | One choice among a few visible options, each with a label and an optional description. | `radio-group` |
| [Resizable](https://joineryui.com/components/resizable) | Panels split by a handle you drag, side by side or stacked, with min sizes and collapse. | `resizable` |
| [Running now](https://joineryui.com/components/running-now) | Status pill for background agent runs: how many run, how many need you, with a dropdown to act. | `running-now` |
| [Scroll area](https://joineryui.com/components/scroll-area) | A scroll container with a thin scrollbar and fading edges, for lists inside cards and menus. | `scroll-area` |
| [Search input](https://joineryui.com/components/search-input) | A search field with a shortcut hint, a clear button and a loading state. | `search-input` |
| [Segmented control](https://joineryui.com/components/segmented-control) | Switch between a few views: a pill on a soft track, or an underline for page sections. | `segmented-control` |
| [Select](https://joineryui.com/components/select) | Choice from a list of options in a compact trigger. | `select` |
| [Separator](https://joineryui.com/components/separator) | A hairline between groups of content, horizontal, vertical or with a short label. | `separator` |
| [Setup guide](https://joineryui.com/components/setup-guide) | An onboarding checklist: progress on top, groups of tasks and the next task on the tray. | `setup-guide` |
| [Sheet](https://joineryui.com/components/sheet) | A panel that slides in from the side for a record, a form or filters, without leaving the page. | `sheet` |
| [Sidebar](https://joineryui.com/components/sidebar) | The navigation column of an app: workspace switcher, search, pages with a sliding active row, agents with their status, credits and the user menu. | `sidebar` |
| [Skeleton](https://joineryui.com/components/skeleton) | A gray shape that stands in for text, an avatar or a block while data loads. | `skeleton` |
| [Slider](https://joineryui.com/components/slider) | Pick a value or a range on a track, with steps, marks and the value beside it. | `slider` |
| [Sparkline](https://joineryui.com/components/sparkline) | A tiny trend line for table cells and KPI tiles, with the last point marked. | `sparkline` |
| [Spinner](https://joineryui.com/components/spinner) | A small arc turning on a faint ring, for work that is happening right now. | `spinner` |
| [Stepper form](https://joineryui.com/components/stepper-form) | A multi-step form in one card: numbered steps on the tray, one question per step. | `stepper-form` |
| [Switch](https://joineryui.com/components/switch) | Instant on or off setting, where the change applies without a submit button. | `switch` |
| [Table](https://joineryui.com/components/table) | Rows of records on one card: a quiet head, 44 px rows and an optional Pagination. | `table` |
| [Tabs](https://joineryui.com/components/tabs) | Underline tabs over a page or a card, with counts and a sliding active line. | `tabs` |
| [Tag input](https://joineryui.com/components/tag-input) | A field that turns typed or pasted values into removable chips. | `tag-input` |
| [Textarea](https://joineryui.com/components/textarea) | Multi-line text entry for notes, descriptions and messages. | `textarea` |
| [Time picker](https://joineryui.com/components/time-picker) | A time of day picked from a list of steps, in the Input look. | `time-picker` |
| [Timeline](https://joineryui.com/components/timeline) | A vertical list of events with an icon, who did it and when, the base of activity and audit views. | `timeline` |
| [Toast](https://joineryui.com/components/toast) | One notice on a white card with a label, a title, a line and one action. Several stack. | `toast` |
| [Toggle group](https://joineryui.com/components/toggle-group) | A row of toggle buttons: filters, formatting, visible columns. | `toggle-group` |
| [Tooltip](https://joineryui.com/components/tooltip) | A short hint on hover or keyboard focus. Dark in both themes, with an optional shortcut. | `tooltip` |
| [Usage meter](https://joineryui.com/components/usage-meter) | Plan usage: credits against the limit, the split by feature, a bar per day and the quotas. | `usage-meter` |

## Pro

This repository holds the 88 free items. [Joinery Pro](https://joineryui.com/pricing) adds 107 more components and screens (billing, members, API keys, audit log, AI agents and more), the full Figma file and every future update, for $99 once. Pro items install with `@joinery/<name>` and a registry token, see [the docs](https://joineryui.com/docs).

## License

MIT for the code in this repository, see [LICENSE](LICENSE). Pro items and the Pro Figma file are covered by the [Joinery terms](https://joineryui.com/terms). Questions: contact@joineryui.com.
