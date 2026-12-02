# UI Design System — Digital Equb Management System

Date: 2026-05-18  
Status: Proposed baseline for phased frontend implementation.  
Constraint: Reuse existing Tailwind 4 tokens, Radix/shadcn primitives, lucide-react, Sonner, and Inertia patterns. No unrelated accent colors.

## 1. Design principles

- **Trustworthy fintech**: calm, precise, audit-friendly. Financial state must be clear and never ambiguous.
- **Minimal and professional**: neutral surfaces, teal accent for primary/healthy actions, red only for destructive/error states.
- **Consistent hierarchy**: every page has context, primary action, content sections, and clear state feedback.
- **Accessible by default**: visible focus, keyboard navigation, contrast-safe dark mode, text labels with color.
- **Progressive enhancement**: improve existing components/pages without rewriting the app.

## 2. Color system

Use existing tokens from `resources/css/app.css`.

| Role           | Light                  | Dark      | Usage                                                        |
| -------------- | ---------------------- | --------- | ------------------------------------------------------------ |
| Background     | `#F5F5F5`              | `#171717` | App background                                               |
| Surface/Card   | `#FFFFFF` / card token | `#202020` | Cards, panels, dialogs                                       |
| Foreground     | `#171717`              | `#FAFAFA` | Primary text                                                 |
| Muted text     | muted-foreground token | `#A3A3A3` | Secondary text                                               |
| Primary/Accent | `#0F766E`              | `#2DD4BF` | Primary actions, active nav, healthy emphasis                |
| Accent surface | `#F0FDFA`              | `#0B3B37` | Subtle teal backgrounds                                      |
| Border         | `#E5E5E5`              | `#333333` | Dividers, card borders                                       |
| Destructive    | `#B91C1C`              | `#B91C1C` | Errors, destructive actions, overdue/blocked semantic states |

### Rules

- Do not introduce new accent hues.
- Blue/slate may be used only where already established for informational/neutral status semantics; prefer teal/neutral/red palette.
- Never use color alone for status; always include text label.
- Success banners should use brand/teal token classes, not ad hoc emerald classes.

## 3. Typography

- Font: existing `Instrument Sans` stack.
- Page title: `text-xl sm:text-2xl font-semibold tracking-tight`.
- Section title: `text-base font-semibold` or existing section heading pattern.
- Body: `text-sm text-muted-foreground` for supporting copy.
- Labels/meta: small uppercase tracking only for eyebrow/meta, used sparingly.
- Numbers/financial values: `tabular-nums`, clear font weight.

## 4. Spacing, radius, elevation

- Page container: keep `PageContainer` (`max-w-7xl` default, `max-w-[1600px]` wide).
- Vertical rhythm: `gap-5 sm:gap-6` between major sections.
- Cards: `rounded-2xl`, `border-border/70`, subtle `shadow-xs`; hover only where interactive.
- Inputs/buttons: height `h-10`/`h-11` depending on context; keep touch targets >= 40px.
- Dialogs: restrained width, clear header/footer, no oversized padding.

## 5. Core component guidelines

### App shell

- **Sidebar**: grouped sections, clear active indicator, collapsible icon mode, mobile drawer/sheet, no dead links.
- **Header**: sidebar trigger, breadcrumbs/page context, utility area (language, theme toggle, user menu/notifications if present).
- **Content**: PageContainer + PageHeader + sections/cards/tables.

### PageHeader

- Props: title, description, icon/eyebrow optional, actions, back link optional.
- Use for all primary module pages.
- Actions: primary button first, secondary/outline after.

### SummaryCard / StatCard

- Use for KPIs; label, value, hint, icon, tone.
- Tones: brand, neutral, warning, danger. Warning/danger used sparingly and semantically.

### StatusBadge

- Central source: `constants/status.ts`.
- Always render readable label; optional dot/icon supplementary.
- Status colors: teal/brand = healthy/complete/verified/active; blue = informational/in-review/scheduled; slate = neutral/draft/inactive; red = destructive/overdue/rejected/cancelled/locked.

### DataTable

- Desktop table + mobile stacked cards.
- Include search/filter bar, empty state, pagination.
- Row actions: ghost/icon button or dropdown; destructive actions require confirmation.
- For dense finance tables, use wide container and horizontal scroll.

### EmptyState

- Icon, title, description, optional action.
- Use for no data, no search results, no permission-relevant empty view where appropriate.

### LoadingSkeleton

- Use skeletons for cards/tables/detail panels during load where Inertia deferred/loading patterns apply.
- Avoid layout shift.

### ErrorState / Alert

- Inline field errors via `InputError`.
- Page/section errors via alert banner with retry/action where possible.
- Toasts via Sonner for success/failure confirmations.

### Forms

- Use `Label`, `Input`/`PasswordInput`/`Select`, `InputError`, helper text.
- Group long forms into sections with clear headings.
- Primary submit right/bottom aligned; secondary cancel/back nearby.
- Disabled/loading states on submit; prevent duplicate financial submissions.

### Dialogs / confirmations

- Use for focused tasks and destructive confirmations.
- Destructive confirmation must state consequence clearly.
- No unsafe optimistic updates for financial actions.

## 6. Interaction and motion

- Transitions: 150-200ms for color/shadow/transform, restrained.
- Hover: subtle border/shadow/accent changes.
- Focus: always visible ring (`ring` token).
- Loading: spinner in buttons, skeletons for content.
- Toasts: existing Sonner; success/error/info only when meaningful.

## 7. Responsive behavior

- Mobile: sidebar drawer, stacked filters/actions, cards/tables collapse appropriately, no horizontal overflow.
- Tablet: 2-column summaries/forms where readable.
- Desktop: full sidebar, multi-column KPI grids, table layout.

## 8. Accessibility checklist

- Text contrast meets WCAG AA in light/dark modes.
- Icon-only buttons have `aria-label`.
- Form inputs have labels and error associations.
- Dialogs trap focus and restore focus.
- Status communicated by text + color.
- Keyboard reachable navigation, menus, filters, dialogs.

## 9. Implementation guardrails

- Inspect before editing; reuse existing components.
- No backend/financial logic changes.
- No fake financial data.
- No decorative charts.
- Respect permissions/role visibility.
- Keep TypeScript strict and imports clean.
