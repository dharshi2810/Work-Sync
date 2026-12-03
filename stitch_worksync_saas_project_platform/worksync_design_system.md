---
name: "WorkSync"
description: "A unified purple, violet, and pink SaaS project management design system with dual Light (white and lavender) and Dark (midnight navy and indigo) themes."
---

## Overview

WorkSync is a modern, high-clarity SaaS project management workspace built for engineering leads, product managers, and cross-functional contributors. Its personality is focused, structured, and energizing—balancing executive data density with approachable warmth.

The visual language pairs a **Corporate / Modern** foundation with subtle **Tonal Layering**. A rich purple, violet, and pink brand identity anchors primary actions, active navigation pills, and data highlights, while Light Theme relies on crisp white cards over soft lavender surfaces and Dark Theme uses deep midnight navy and indigo surfaces. Both themes share identical layouts, spacing, and component structures, with the sidebar and main workspace forming one continuous application surface.

## Colors

WorkSync uses a three-part color architecture:

- **Brand & Status Accents:** Shared across both modes for immediate recognition—`brand-violet` (`#7C3AED`), `brand-pink` (`#EC4899`), and semantic status pairs (`success`, `warning`, `info`, `error`) used strictly for task states, progress indicators, and priority badges.
- **Light Theme (`light:`):** Clean white (`#FFFFFF`) elevated cards resting on a soft lavender canvas (`#F6F3FF` / `#FAF8FF`), with deep plum-slate ink (`#1D1A2B`) and muted violet-gray secondary text (`#5E5873`).
- **Dark Theme (`dark:`):** Continuous graphite charcoal (`#202329`) canvas across sidebar, header, and workspace with deep slate (`#292F38`) cards, emerald green (`#38C99A`) primary accent, champagne gold (`#D9B76C`) secondary highlights, soft violet (`#A78BFA`) subtle brand accent, soft white (`#E8EDF2`) headings, and muted cool grey (`#9CA6B5`) secondary text.

```yaml
colors:
  brand-violet: "#6D28D9"
  brand-purple: "#7E22CE"
  brand-pink: "#BE185D"
  success: "#047857"
  on-success: "#FFFFFF"
  success-container: "#D1FAE5"
  on-success-container: "#064E3B"
  warning: "#B45309"
  on-warning: "#FFFFFF"
  warning-container: "#FEF3C7"
  on-warning-container: "#78350F"
  info: "#4338CA"
  on-info: "#FFFFFF"
  info-container: "#E0E7FF"
  on-info-container: "#312E81"
  light:
    primary: "#6D28D9"
    on-primary: "#FFFFFF"
    primary-container: "#EDE9FE"
    on-primary-container: "#4C1D95"
    secondary: "#BE185D"
    on-secondary: "#FFFFFF"
    secondary-container: "#FCE7F3"
    on-secondary-container: "#831843"
    error: "#BE123C"
    on-error: "#FFFFFF"
    error-container: "#FFE4E6"
    on-error-container: "#881337"
    background: "#F5F2FF"
    on-background: "#1D1A2B"
    surface: "#F8F6FF"
    surface-dim: "#EAE4FA"
    surface-bright: "#FFFFFF"
    surface-container-lowest: "#FFFFFF"
    surface-container-low: "#FAF8FF"
    surface-container: "#F2EEFC"
    surface-container-high: "#EAE3FA"
    surface-container-highest: "#E1D8F7"
    on-surface: "#1D1A2B"
    on-surface-variant: "#5E5873"
    outline: "#8A83A1"
    outline-variant: "#E4DDF5"
  dark:
    primary: "#38C99A"
    on-primary: "#0B261E"
    primary-container: "#184639"
    on-primary-container: "#A7F3D0"
    secondary: "#D9B76C"
    on-secondary: "#2B210B"
    secondary-container: "#43361B"
    on-secondary-container: "#F6E3B4"
    tertiary: "#A78BFA"
    on-tertiary: "#1E1638"
    error: "#FDA4AF"
    on-error: "#4C0519"
    error-container: "#5C1B29"
    on-error-container: "#FFE4E6"
    background: "#202329"
    on-background: "#E8EDF2"
    surface: "#202329"
    surface-dim: "#1A1D22"
    surface-bright: "#343B46"
    surface-container-lowest: "#242830"
    surface-container-low: "#292F38"
    surface-container: "#2F3640"
    surface-container-high: "#373F4B"
    surface-container-highest: "#404957"
    on-surface: "#E8EDF2"
    on-surface-variant: "#9CA6B5"
    outline: "#6E7787"
    outline-variant: "#363D49"
```

## Typography

WorkSync pairs **Manrope** for display and page headlines with **Inter** for UI controls, tables, and body copy. All numerical KPIs, percentages, dates, and table columns apply `tabular-nums` so columns align cleanly across updates.

```yaml
typography:
  display-lg:
    fontFamily: "Manrope"
    fontSize: 36px
    fontWeight: 700
    lineHeight: 44px
    letterSpacing: -0.5px
  display-lg-mobile:
    fontFamily: "Manrope"
    fontSize: 28px
    fontWeight: 700
    lineHeight: 34px
    letterSpacing: -0.25px
  headline-lg:
    fontFamily: "Manrope"
    fontSize: 26px
    fontWeight: 700
    lineHeight: 32px
    letterSpacing: -0.25px
  headline-md:
    fontFamily: "Manrope"
    fontSize: 20px
    fontWeight: 700
    lineHeight: 28px
    letterSpacing: -0.15px
  title-lg:
    fontFamily: "Inter"
    fontSize: 18px
    fontWeight: 600
    lineHeight: 24px
    letterSpacing: -0.1px
  title-md:
    fontFamily: "Inter"
    fontSize: 15px
    fontWeight: 600
    lineHeight: 22px
    letterSpacing: 0px
  body-lg:
    fontFamily: "Inter"
    fontSize: 15px
    fontWeight: 400
    lineHeight: 22px
    letterSpacing: 0px
  body-md:
    fontFamily: "Inter"
    fontSize: 14px
    fontWeight: 400
    lineHeight: 20px
    letterSpacing: 0px
  body-sm:
    fontFamily: "Inter"
    fontSize: 13px
    fontWeight: 400
    lineHeight: 18px
    letterSpacing: 0px
  label-lg:
    fontFamily: "Inter"
    fontSize: 14px
    fontWeight: 600
    lineHeight: 20px
    letterSpacing: 0px
  label-md:
    fontFamily: "Inter"
    fontSize: 12px
    fontWeight: 600
    lineHeight: 16px
    letterSpacing: 0.2px
  label-sm:
    fontFamily: "Inter"
    fontSize: 11px
    fontWeight: 600
    lineHeight: 14px
    letterSpacing: 0.3px
```

## Layout & Spacing

WorkSync uses a **Continuous App Shell** with a collapsible left sidebar (`240px` expanded, `76px` collapsed) and a fluid main workspace grid (`12` columns on desktop, `8` on tablet, `4` on mobile). A strict `4px` / `8px` spacing scale governs all card padding (`20px–24px`), grid gaps (`16px–24px`), and table cell density. On mobile (`< 768px`), the sidebar collapses into an off-canvas drawer triggered from the top bar.

```yaml
spacing:
  gutter-xs: 4px
  gutter-sm: 8px
  gutter-md: 16px
  gutter-lg: 24px
  gutter-xl: 32px
  section: 28px
  page-margin: 24px
```

## Elevation & Depth

Hierarchy is communicated through **Tonal Layering** paired with **Subtle Ghost Borders** (`outline-variant`) rather than heavy drop shadows. In Light Theme, crisp white cards (`surface-container-lowest`) sit cleanly above the subtle lavender workspace (`surface`), accented by a soft violet-tinted shadow (`0 4px 20px -4px rgba(109, 40, 217, 0.08)`). In Dark Theme, elevation steps outward from midnight navy (`#0D0F24`) to indigo cards (`#151836`) and raised interactive surfaces (`#1B1F44`) with crisp `1px` indigo borders (`#2C3266`).

## Shapes

WorkSync uses friendly, modern geometric rounding: `16px` (`lg`) for dashboard cards, charts, and modals; `12px` (`md`) for sidebar active pills, inputs, and buttons; `8px` (`DEFAULT`) for nested tiles and table badges; and `9999px` (`full`) for status pills, avatars, and progress bars.

```yaml
rounded:
  sm: 6px
  DEFAULT: 8px
  md: 12px
  lg: 16px
  xl: 20px
  full: 9999px
```

## Motion & Micro-interaction

Transitions are crisp and purposeful. Interactive state changes (hovering table rows, toggling theme, switching tabs, collapsing the sidebar) respond within `150ms–200ms` using `ease-out`. Nothing loops or animates purely for decoration, and `prefers-reduced-motion` is respected.

```yaml
motion:
  state-change:
    duration: 150ms
    delay: 0ms
    timingFunction: ease-out
  surface-enter:
    duration: 220ms
    delay: 0ms
    timingFunction: cubic-bezier(0.2, 0, 0, 1)
  surface-exit:
    duration: 150ms
    delay: 0ms
    timingFunction: cubic-bezier(0.3, 0, 1, 1)
```

## Voice & Content Strategy

- **Tone:** Clear, encouraging, and action-oriented ("Good Morning, Manager", "Here's the latest overview of your projects and team progress.").
- **Capitalization:** Title Case for navigation items, page titles, and primary button labels (`Create Project`, `Add Member`); Sentence case for subtitles, descriptions, and empty states.
- **Formatting:** Dates use `MMM DD, YYYY` (e.g., `Dec 20, 2026`); completion percentages use whole numbers or one decimal (`60.5%`, `85%`).

## Components

Component implementations live as individual HTML sticker sheet files in
`components/`. Each file contains the canonical, styled HTML components with
`<!-- COMPONENT: name -->` comment markers. Read each file before use.

- **Badge** → `@components/badge.html` — `badge-numeric`, `badge-dot`
- **Button** → `@components/button.html` — `button-primary`, `button-icon`, `button-with-icon`
- **Card** → `@components/card.html` — `card-elevated`, `card-action`, `card-interactive`, `card-interactive-2`
- **Table** → `@components/table.html` — `table-standard`, `table-interactive`, `table-selectable`
- **Typography** → `@components/typography.html` — `typography-display`, `typography-body`, `typography-label`
