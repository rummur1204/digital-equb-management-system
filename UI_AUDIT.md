# UI Audit — Digital Equb Management System

> **Later requirement update (2026-11-26):** public self-registration is now explicitly in scope. The guest navbar promotes `/register`, and the registration form collects personal, address, identification, and guarantor details. Items below describing registration as disabled or hidden are historical audit findings, no longer the active direction.

> **Member join-flow fix (2026-11-26):** ordinary members were previously treated as group managers because `groups.view` drove `canManage`. That hid the join button, showed “Manage group”, and exposed group-wide props. Management now uses explicit `groups.view_any` (global or group-scoped staff). Members see public joinable groups, a real “Request to join” action, visible join errors, and their own membership state. Admin activation of member-created groups is also fixed: admins have `groups.activate`, policies accept group-scoped organizer permission, and creators can enroll members from the UI.

> **Simplicity pass (2026-11-26):** the dashboard is now built around one server-computed `nextAction` instead of quick-action tiles and platform metrics for ordinary members. Group cards show one clear action, advanced filters are staff-only, member navigation is shortened, and group tabs collapse to Overview/Agreements for non-managers.

Date: 2026-05-18  
Scope: Frontend audit only (no application code modified).  
Stack: Laravel 13, React 19, TypeScript, Inertia.js, Tailwind CSS 4, MySQL, Fortify auth, Spatie permissions.

## 1. Working tree / safety context

- **Uncommitted P1 changes are present.** `git status --short` shows modified backend/frontend files and untracked P1 modules (agreements, complaints, refunds, lifecycle, platform settings, related tests/migrations/models/services/controllers/policies). These were **not touched** during this audit.
- **No destructive git commands used.** No reset/clean/revert.
- **No backend/financial logic changed.** This audit is documentation only.
- **Known pre-existing test context (from prior checkpoint, not rerun in this audit):** `GroupLifecycleAndRuleTest::test_staged_rule_change_requires_different_approver_then_activates` and `ComplaintAndRefundTest::test_refund_uses_separation_of_duties_and_posts_compensating_entry` were previously failing. I did not run tests during this audit phase; failures should be recorded separately and not fixed by UI changes.

## 2. Frontend structure inspected

### Core

- `resources/css/app.css` — Tailwind 4 theme tokens, light/dark CSS variables, brand/charcoal/surface tokens, legacy emerald/green mapped to teal.
- `resources/js/app.tsx` — Inertia app bootstrap, layout resolution, TooltipProvider, Sonner Toaster, theme initialization, progress color `#0F766E`.
- `resources/js/layouts/*` — `app-layout.tsx`, `app/app-sidebar-layout.tsx`, `auth-layout.tsx`, `auth/auth-simple-layout.tsx`, `auth/auth-split-layout.tsx`, `auth/auth-card-layout.tsx`, `group-workspace-layout.tsx`, `settings/layout.tsx`, `public-layout.tsx`.
- `resources/js/components/ui/*` — shadcn/Radix-style primitives: alert, avatar, badge, breadcrumb, button, card, checkbox, collapsible, dialog, dropdown-menu, icon, input, input-otp, label, navigation-menu, select, separator, sheet, sidebar, skeleton, sonner, spinner, toggle, tooltip, etc.
- `resources/js/components/*` — app shell, nav, page primitives, status/summary/data display, forms, dialogs, domain modals, passkeys/2FA components.
- `resources/js/hooks/*` — appearance, clipboard, current-url, flash-toast, initials, mobile, mobile-navigation, permissions, translation, two-factor-auth.
- `resources/js/constants/status.ts` — status labels/badges/dots and group status options.
- `resources/js/types/*` — auth, equb, admin, navigation, ui, global types.
- `resources/js/i18n/*` — en/am/om translations; modules/groups/nav/common/auth etc.
- `resources/js/pages/*` — auth, dashboard, groups, members, deposits/contributions/payouts/penalties/lottery/finance, complaints, refunds, admin, settings, welcome.

### Dependencies (from `package.json`)

- UI/build: React 19, Inertia React 3, Tailwind 4, Vite+, TypeScript, lucide-react, class-variance-authority, clsx, tailwind-merge, tw-animate-css.
- Radix primitives: avatar, checkbox, collapsible, dialog, dropdown-menu, label, navigation-menu, select, separator, slot, toggle, toggle-group, tooltip.
- UX: sonner, input-otp, i18next/react-i18next, @laravel/passkeys.
- No chart library installed. No unnecessary UI framework; existing primitives should be reused.

## 3. Design token audit

### Strengths

- Clear token system in `app.css` with CSS variables and Tailwind theme mapping.
- Required palette present: charcoal `#171717`, light `#F5F5F5`, primary teal `#0F766E`, dark teal `#2DD4BF`, destructive red `#B91C1C`.
- Dark mode variables defined under `.dark`; `color-scheme` toggled by `use-appearance`.
- Brand/emerald/green scales mapped to teal family, reducing accidental green drift.
- Sidebar, card, popover, input, ring, chart tokens defined.

### Gaps / risks

- Some components still use hardcoded emerald classes for success/status banners (`border-emerald-200 bg-emerald-50...`) instead of brand/token classes; functionally mapped but visually inconsistent in code.
- Status badge uses slate/blue/red/brand combinations; acceptable if intentional, but needs documented status-color rules (red semantic only; blue informational; teal healthy; slate neutral).
- No documented spacing/type scale/component radius/elevation rules beyond Tailwind/shadcn defaults.
- Chart tokens exist but no chart dependency/data visualization pattern yet; avoid decorative charts.

## 4. Authentication audit

### Current state

- `AuthLayout` resolves to `auth-split-layout.tsx` (desktop split, mobile single-column). Good foundation.
- `login.tsx` — clean form, icon inputs, password toggle component, remember me, forgot password, loading spinner, layout metadata.
- `forgot-password.tsx` — simple email form, status banner, back to login.
- `reset-password.tsx` — read-only email, new/confirm password, loading state.
- `confirm-password.tsx` — password confirm + passkey verify support.
- `two-factor-challenge.tsx` — OTP/recovery code toggle, input-otp.
- `verify-email.tsx` — resend verification, status banner, logout.
- `register.tsx` exists but **public registration is disabled by design**; route exposure should be confirmed before any UI surfacing.

### Issues

- Split layout copy leans toward self-service/community onboarding ("Register, discover groups...", "Create account" in guest sidebar footer). This conflicts with admin-provisioned access.
- Auth pages have inconsistent micro-patterns: login uses Mail/Lock icons; forgot-password has no icon prefix; status banners use emerald classes directly; button loading uses Spinner in some places, LoaderCircle in others.
- No explicit "authorized staff/admin-provisioned access" trust cue on login.
- Register page should not be promoted; guest sidebar/footer currently shows Create account/register link.
- Need consistent auth header/product identity, form spacing, validation presentation, and accessible focus/error states.

## 5. App shell / navigation audit

### Current state

- `AppSidebarLayout` composes sidebar + header + auditor banner + content.
- `AppSidebar` is a flat nav list with permission-filtered items. Uses `NavMain`, `NavUser`, AppLogo, collapsible icon sidebar, mobile close behavior.
- `AppSidebarHeader` has sidebar trigger, breadcrumbs, language switcher; sticky with backdrop blur.
- `NavMain` supports active state, tooltips, mobile close on click; has unused/available label support.
- `NavUser` shows user dropdown at footer.

### Issues

- Navigation is **not grouped** into the requested logical sections. All items are flat.
- Missing theme toggle in header/user menu (appearance hook exists but no obvious header control).
- Missing notifications access in header (only if implemented; audit found no notification center UI).
- Guest sidebar footer includes "Create account" / register link — conflicts with no-public-registration policy.
- Header lacks page-level primary context/actions area; page actions live in PageHeader, which is fine, but header could expose user/theme/notifications consistently.
- Some nav items map to routes that may not exist as first-class pages in requested grouping (e.g., Initial Deposits/Contributions/Payments/Payouts/Penalties/Ledger/Reconciliation/Reports are group-scoped routes, not global sidebar routes). Audit must avoid dead links.

## 6. Dashboard audit

### Current state

- Strong hero/header with greeting, account status, last login, 2FA status.
- Permission-aware metric cards and quick actions.
- Recent groups and recent members sections.
- Uses `PageContainer`, `SummaryCard`, `StatusBadge`, `EmptyState`.

### Issues

- Missing explicit **"Needs Attention"** operational queue (pending verifications, overdue contributions, pending payouts/refunds, open complaints) as a first-class section.
- Metrics are generic; role-aware operational summaries can be improved using existing props/data only.
- No charts, which is fine; do not add decorative charts.
- Quick actions and recent sections are useful but can be tightened visually for consistency.
- Greeting/header uses hardcoded English strings in places; i18n coverage should be checked.

## 7. Module page audit

### Patterns observed

- **Members index**: good PageHeader + SummaryCards + filter form + DataTable + Pagination. Uses raw `<select>` instead of shared Select/Input styling in some places. KPI counts computed from current page data (`verifiedCount/pendingCount` from `members.data`) - can be misleading vs total; use backend totals if available.
- **Groups index**: rich card grid, filters, create dialog, join-by-code dialog, good empty state. Public/member-aware. Large page with inline components.
- **Groups show**: very large file; contains many dialogs/panels/actions. Needs decomposition and clearer section/tab structure over time, but avoid risky refactor during UI pass.
- **Admin/users/roles/permissions/audit/settings**: present; need consistency pass.
- **Complaints/refunds**: present as P1 uncommitted additions; audit should include them but UI changes must be careful not to conflict with active work.
- **Group workspace modules**: deposits, contributions, payouts, penalties, lottery, finance, agreements exist under group routes. Navigation/access is group-contextual.

### Common issues

- Inconsistent filter controls (native select vs Radix Select vs Input).
- Inconsistent spacing/density/card treatments across pages.
- Empty states vary from simple dashed box to richer custom blocks.
- Loading/skeleton states not consistently implemented.
- Some pages use custom table markup instead of `DataTable`; others use `DataTable`.
- Action button styling varies (`bg-brand-600` ad hoc vs Button variants).
- Mobile behavior needs page-by-page verification, especially dense tables and action bars.

## 8. Component system audit

### Existing reusable components (good baseline)

- Layout/shell: `app-shell`, `app-sidebar`, `app-sidebar-header`, `app-content`, `page-container`.
- Page primitives: `page-header`, `breadcrumbs`, `section-heading`, `heading`.
- Data/display: `summary-card`, `status-badge`, `data-table`, `pagination`, `empty-state`, `detail-list`, `money`, `money-input`.
- Feedback/overlay: `confirm-dialog`, `dialog`, `sonner`, `alert-error`, `spinner`, `skeleton`.
- Forms: `input`, `password-input`, `select`, `checkbox`, `label`, `input-error`, `form-data` util.
- Domain: group-management-panels, group-navigation, verify-payment-modal, record-deposit-payment-modal, disburse-payout-modal, lottery-drum, confetti, passkey/manage-two-factor.

### Gaps / duplication risks

- No standardized `FilterBar`, `SearchInput`, `LoadingSkeleton` page pattern, `ErrorState`, `StatCard` (SummaryCard exists), `FormSection`, `FormField` wrapper, or `ActivityTimeline`.
- `empty-state.tsx` is basic; can be improved while preserving API.
- `confirm-dialog.tsx` is useful but simple; needs consistent destructive/warning styling and optional icon/detail slot.
- Button variants should be audited for consistent primary/secondary/ghost/destructive use.
- Some pages build ad hoc cards/headers instead of primitives.

## 9. Status/color audit

- `constants/status.ts` is the right central source. It includes labels, badge classes, dots.
- Member contribution board domain rule (GREEN/RED/BLUE) must remain backend-derived and text-labeled. UI should never compute financial truth.
- Red is used for destructive/overdue/rejected/locked/suspended/cancelled - generally appropriate.
- Blue used for informational/in-review/scheduled/pending approval - acceptable.
- Teal/brand used for healthy/active/verified/completed/disbursed - aligned.
- Ensure every status badge includes readable text; dots/icons are supplementary.

## 10. Responsive / accessibility / dark mode audit

### Responsive

- Sidebar has mobile sheet/drawer behavior and rail/collapsible icon mode.
- DataTable has desktop table + mobile stacked cards pattern - good.
- PageContainer has default/wide sizes.
- Some filters/action bars wrap, but many pages need breakpoint QA.

### Accessibility

- StatusBadge has text labels; dot has `aria-hidden`.
- Inputs/labels generally present; some icon-only buttons need aria-label checks.
- Focus styles depend on Tailwind/Radix defaults; verify visible focus ring contrast in dark mode.
- Confirm dialogs use Dialog primitives; good baseline.

### Dark mode

- Theme tokens and `use-appearance` are in place.
- Many components include `dark:` classes.
- Need visual QA for contrast, borders, shadows, and status badges in dark mode.

## 11. High-priority findings

1. **Auth copy/flow conflicts with admin-provisioned access** - split layout/register CTA text needs alignment.
2. **Sidebar is flat and missing requested information architecture** - needs grouped sections and role-aware visibility, while only linking existing routes.
3. **Header lacks theme toggle and consistent utility area** - appearance support exists but not surfaced clearly.
4. **Dashboard missing "Needs Attention" operational section** - key fintech usability gap.
5. **Component inconsistency across modules** - filters, selects, empty/loading/error states, action buttons, spacing.
6. **Members KPI counts use current page data** - potentially misleading; should use backend aggregates if available.
7. **Register page exists despite no public registration** - avoid exposing/promoting it.
8. **Uncommitted P1 UI/backend files present** - UI improvements must avoid conflicts and preserve behavior.

## 12. Files/areas likely impacted by UI phases (planned, not changed yet)

- Docs: `UI_AUDIT.md`, `UI_DESIGN_SYSTEM.md`, `UI_IMPLEMENTATION_PLAN.md`.
- Auth: `layouts/auth-layout.tsx`, `layouts/auth/auth-split-layout.tsx`, `pages/auth/*.tsx`, `components/auth-logo.tsx`, maybe shared auth form primitives.
- Shell: `components/app-sidebar.tsx`, `components/nav-main.tsx`, `components/app-sidebar-header.tsx`, `components/user-menu-content.tsx`, layout components.
- Shared UI: `components/page-header.tsx`, `empty-state.tsx`, `summary-card.tsx`, `status-badge.tsx`, `data-table.tsx`, `confirm-dialog.tsx`, new small primitives as needed.
- Pages: dashboard first, then members/groups, then group operations/finance/governance/admin.
- CSS tokens: `resources/css/app.css` only for token refinement if needed.

No backend files will be modified in UI implementation phases unless explicitly required and approved; current plan assumes frontend-only.
