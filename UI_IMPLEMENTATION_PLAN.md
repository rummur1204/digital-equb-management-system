# UI Implementation Plan — Digital Equb Management System

> **Later requirement update (2026-11-26):** public self-registration is now required. The earlier “No public registration flow exposure” constraint has been superseded. Registration now includes personal, address, identification, and guarantor data.

Date: 2026-05-18  
Status: Audit complete; implementation not started.  
Rule: No application code changes until this plan is reviewed. Implement progressively; validate after every phase.

## 1. Scope and constraints

### In scope

- Frontend design, usability, consistency, responsiveness, accessibility, dark-mode polish.
- Existing React/Inertia/Tailwind pages, layouts, components, hooks, and CSS tokens.
- Documentation: `UI_AUDIT.md`, `UI_DESIGN_SYSTEM.md`, `UI_IMPLEMENTATION_PLAN.md`.

### Out of scope / forbidden for this UI task

- No rebuild from scratch.
- No backend financial logic, migrations, models, services, controllers, authorization policies, or financial workflows.
- No destructive git commands; no reverting uncommitted P1 work.
- No public registration flow exposure.
- No fake financial data or decorative charts.
- No unnecessary dependencies.

## 2. Current baseline

- Design tokens already align with required palette in `resources/css/app.css`.
- Auth uses split layout; login/reset/forgot/confirm/2FA/verify-email exist.
- App shell has sidebar/header/breadcrumbs but nav is flat and header utilities are limited.
- Dashboard has hero, metrics, quick actions, recent groups/members.
- Shared components exist: PageContainer, PageHeader, SummaryCard, StatusBadge, DataTable, EmptyState, ConfirmDialog, Pagination.
- Uncommitted P1 work exists across backend and frontend; UI changes must avoid conflicts.

## 3. Phased plan

## Phase 1 — Audit and design system (complete)

**Deliverables**

- `UI_AUDIT.md`
- `UI_DESIGN_SYSTEM.md`
- `UI_IMPLEMENTATION_PLAN.md`
- Findings and plan report.

**Validation**

- Documentation reviewed; no code changes.

## Phase 2 — Design tokens, shared components, auth, app shell

**Goals**

- Refine tokens/utilities only where needed; normalize success/status classes to brand tokens.
- Improve/reuse shared primitives: PageHeader, EmptyState, SummaryCard, StatusBadge, DataTable, ConfirmDialog; add small primitives only if missing (e.g., FormSection, LoadingSkeleton wrapper, ErrorState, FilterBar/SearchInput) after duplicate check.
- Redesign auth screens within existing auth layout architecture: login, forgot password, reset password, confirm password, 2FA challenge, verify email. Keep passkey/2FA functionality intact.
- Improve app shell: grouped sidebar navigation, active states, mobile drawer, header theme toggle/user utilities, remove/avoid public register CTA where inappropriate.

**Files likely touched**

- `resources/css/app.css`
- `resources/js/layouts/auth-layout.tsx`, `resources/js/layouts/auth/auth-split-layout.tsx`
- `resources/js/pages/auth/*.tsx`
- `resources/js/components/app-sidebar.tsx`, `nav-main.tsx`, `app-sidebar-header.tsx`, `user-menu-content.tsx`
- selected shared components under `resources/js/components/*`

**Validation**

- `npm run types:check`
- `npm run build`
- `npm run check` (or project equivalent)
- Relevant frontend tests if present; record if none targeted.
- Manual smoke: auth screens, sidebar collapse/mobile, theme toggle, navigation permissions.

## Phase 3 — Dashboard redesign

**Goals**

- Add polished welcome/header and "Needs Attention" section.
- Improve KPI cards, recent activity, alerts, quick actions.
- Role-aware rendering using existing props/permissions only; no fake data.
- Meaningful charts only if reliable data exists; otherwise use clear summary cards/lists.

**Files likely touched**

- `resources/js/pages/dashboard.tsx`
- possible small dashboard components under `resources/js/components/*`

**Validation**

- types/build/check; visual smoke for admin/member/organizer roles where possible.

## Phase 4 — Members and Equb Groups

**Goals**

- Members: list/search/filter, detail/profile, membership/KYC presentation.
- Groups: listing/cards, create/edit dialogs/forms, details, lifecycle, rules/config, membership management.
- Standardize filters, tables/cards, detail sections, empty/loading states.

**Files likely touched**

- `resources/js/pages/members/*.tsx`
- `resources/js/pages/groups/*.tsx`
- `resources/js/components/group-management-panels.tsx`, `group-navigation.tsx`, related shared components

**Validation**

- types/build/check; smoke key group/member flows.

## Phase 5 — Deposits, Contributions, Payments, Payouts

**Goals**

- Improve group workspace operational pages: deposit rounds, contribution status board, payment verification/history, payout schedule/history/approval states.
- Preserve GREEN/RED/BLUE contribution semantics with text labels; backend-derived only.
- Keep financial actions explicit and confirmed; no optimistic financial updates.

**Files likely touched**

- `resources/js/pages/groups/deposits/*.tsx`
- `resources/js/pages/groups/contributions/*.tsx`
- `resources/js/pages/groups/payouts/*.tsx`
- `resources/js/pages/groups/penalties/*.tsx`
- related modals/components

**Validation**

- types/build/check; smoke payment verification/payout UI states with existing data.

## Phase 6 — Finance, Governance, Administration

**Goals**

- Finance: ledger, journal entries, reconciliation/refunds views.
- Governance: agreements, complaints, audit logs.
- Admin: users, roles/permissions, settings, reports where present.
- Consistent tables/detail panels/status badges and action safety.

**Files likely touched**

- `resources/js/pages/groups/finance/*.tsx`
- `resources/js/pages/refunds/*.tsx`
- `resources/js/pages/complaints/*.tsx`
- `resources/js/pages/admin/**/*.tsx`
- `resources/js/pages/groups/agreements.tsx`

**Validation**

- types/build/check; smoke admin/governance/finance screens.

## Phase 7 — Responsive, accessibility, dark mode, final QA

**Goals**

- Breakpoint QA: desktop/laptop/tablet/mobile.
- Dark mode contrast and surface consistency.
- Keyboard/focus/aria pass for nav, dialogs, menus, forms, tables.
- Loading/empty/error/success state consistency.
- Remove dead UI, inconsistent classes, unused imports introduced by UI work.

**Validation**

- `npm run types:check`
- `npm run build`
- `npm run check`
- targeted frontend tests if present
- manual responsive/dark-mode/accessibility smoke checklist
- final report with changed files, tests run, known pre-existing failures, remaining work.

## 4. Risk management

| Risk                                       | Mitigation                                                                                                                    |
| ------------------------------------------ | ----------------------------------------------------------------------------------------------------------------------------- |
| Conflicts with uncommitted P1 work         | Inspect touched files before editing; keep diffs minimal; avoid P1 backend/service logic; do not overwrite unrelated changes. |
| Breaking financial workflows via UI        | No backend changes; preserve props/contracts; no optimistic updates for money actions; confirm destructive/approval actions.  |
| Navigation linking to non-existent routes  | Only render nav items for verified existing routes and permissions.                                                           |
| Visual regressions in dark mode/responsive | Use tokens, test both modes, check mobile table/card behavior.                                                                |
| Test failures unrelated to UI              | Record separately; do not mask by changing backend behavior.                                                                  |

## 5. Validation checklist per phase

- [ ] `npm run types:check`
- [ ] `npm run build`
- [ ] `npm run check`
- [ ] Relevant frontend tests run (or explicitly none)
- [ ] No broken imports/routes introduced
- [ ] Existing functionality preserved
- [ ] Changed files listed
- [ ] Remaining work / known issues reported

## 6. Recommended first implementation batch (after approval)

1. Phase 2A: auth layout + login/forgot/reset/confirm/2FA/verify-email consistency.
2. Phase 2B: app sidebar grouping + header theme toggle/user utilities.
3. Phase 2C: shared component refinements (EmptyState, ConfirmDialog, status/banner consistency).
4. Phase 3: dashboard Needs Attention + KPI polish.

This sequence gives visible improvement early while establishing reusable patterns for module pages.
