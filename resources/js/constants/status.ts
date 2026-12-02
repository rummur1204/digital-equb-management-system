type StatusMeta = {
    label: string;
    badge: string;
    dot: string;
};

const brandBadge =
    'bg-brand-50 text-brand-700 ring-1 ring-brand-200 dark:bg-brand-500/10 dark:text-brand-300 dark:ring-brand-500/20';
const brandStrongBadge =
    'bg-brand-50 text-brand-800 ring-1 ring-brand-200 dark:bg-brand-500/10 dark:text-brand-200 dark:ring-brand-500/20';
const blueBadge =
    'bg-blue-50 text-blue-700 ring-1 ring-blue-200 dark:bg-blue-500/10 dark:text-blue-300 dark:ring-blue-500/20';
const redBadge =
    'bg-red-50 text-red-700 ring-1 ring-red-200 dark:bg-red-500/10 dark:text-red-300 dark:ring-red-500/20';
const slateBadge =
    'bg-slate-100 text-slate-600 ring-1 ring-slate-200 dark:bg-slate-800 dark:text-slate-300 dark:ring-slate-700';
const slateMutedBadge =
    'bg-slate-100 text-slate-500 ring-1 ring-slate-200 dark:bg-slate-800 dark:text-slate-400 dark:ring-slate-700';

/**
 * Single source of truth for status labels and status presentation.
 * Teal is reserved for healthy/positive states; red stays semantic for
 * failed, overdue, and blocked states only.
 */
export const STATUS_META: Record<string, StatusMeta> = {
    // Account / membership
    active: { label: 'Active', badge: brandBadge, dot: 'bg-brand-500' },
    inactive: {
        label: 'Deactivated',
        badge: slateMutedBadge,
        dot: 'bg-slate-400',
    },
    pending: { label: 'Pending', badge: slateBadge, dot: 'bg-slate-400' },
    unverified: {
        label: 'Unverified',
        badge: slateMutedBadge,
        dot: 'bg-slate-400',
    },
    locked: { label: 'Locked', badge: redBadge, dot: 'bg-red-500' },
    suspended: { label: 'Suspended', badge: redBadge, dot: 'bg-red-500' },
    expired: {
        label: 'Expired',
        badge: slateMutedBadge,
        dot: 'bg-slate-400',
    },
    withdrawn: {
        label: 'Withdrawn',
        badge: slateMutedBadge,
        dot: 'bg-slate-400',
    },
    expelled: { label: 'Expelled', badge: redBadge, dot: 'bg-red-500' },
    blacklisted: { label: 'Blacklisted', badge: redBadge, dot: 'bg-red-500' },

    // Group / cycle lifecycle
    draft: { label: 'Draft', badge: slateBadge, dot: 'bg-slate-400' },
    registration: {
        label: 'Registration',
        badge: blueBadge,
        dot: 'bg-blue-500',
    },
    deposit_stage: {
        label: 'Deposit Stage',
        badge: brandStrongBadge,
        dot: 'bg-brand-500',
    },
    open: { label: 'Open', badge: blueBadge, dot: 'bg-blue-500' },
    closed: { label: 'Closed', badge: slateBadge, dot: 'bg-slate-400' },
    completed: { label: 'Completed', badge: brandBadge, dot: 'bg-brand-500' },
    cancelled: { label: 'Cancelled', badge: redBadge, dot: 'bg-red-500' },

    // Agreements, rule proposals, complaints and refunds
    in_review: {
        label: 'In Review',
        badge: blueBadge,
        dot: 'bg-blue-500',
    },
    resolved: {
        label: 'Resolved',
        badge: brandBadge,
        dot: 'bg-brand-500',
    },
    processed: {
        label: 'Processed',
        badge: brandBadge,
        dot: 'bg-brand-500',
    },
    superseded: {
        label: 'Superseded',
        badge: slateMutedBadge,
        dot: 'bg-slate-400',
    },

    // Payments / obligations
    verified: { label: 'Verified', badge: brandBadge, dot: 'bg-brand-500' },
    submitted: {
        label: 'Under Review',
        badge: blueBadge,
        dot: 'bg-blue-500',
    },
    overdue: { label: 'Overdue', badge: redBadge, dot: 'bg-red-500' },
    exempt: {
        label: 'Exempt',
        badge: slateMutedBadge,
        dot: 'bg-slate-400',
    },
    rejected: { label: 'Rejected', badge: redBadge, dot: 'bg-red-500' },
    paid: { label: 'Paid', badge: brandBadge, dot: 'bg-brand-500' },
    unpaid: { label: 'Unpaid', badge: redBadge, dot: 'bg-red-500' },

    // Payout workflow
    scheduled: { label: 'Scheduled', badge: slateBadge, dot: 'bg-slate-400' },
    pending_approval: {
        label: 'Pending Approval',
        badge: blueBadge,
        dot: 'bg-blue-500',
    },
    approved: { label: 'Approved', badge: blueBadge, dot: 'bg-blue-500' },
    disbursed: { label: 'Disbursed', badge: brandBadge, dot: 'bg-brand-500' },

    // Lottery
    winner_confirmed: {
        label: 'Winner Confirmed',
        badge: brandBadge,
        dot: 'bg-brand-500',
    },

    // Derived member colours
    green: { label: 'Green', badge: brandBadge, dot: 'bg-brand-500' },
    red: { label: 'Red', badge: redBadge, dot: 'bg-red-500' },
    blue: { label: 'Blue', badge: blueBadge, dot: 'bg-blue-500' },
};

export function statusLabel(status: string): string {
    return (
        STATUS_META[status]?.label ??
        status
            .replace(/_/g, ' ')
            .replace(/^./, (character) => character.toUpperCase())
    );
}

export function statusDotClass(status: string): string {
    return STATUS_META[status]?.dot ?? 'bg-slate-400';
}

export const GROUP_STATUS_OPTIONS = [
    'draft',
    'registration',
    'deposit_stage',
    'active',
    'completed',
    'suspended',
    'cancelled',
].map((value) => ({ value, label: statusLabel(value) }));
