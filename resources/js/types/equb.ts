// Domain types for the Digital Equb Management System
// Generated from Phase 3 (Member, Group, Membership modules)
// All financial values are strings from DECIMAL(15,2) cast.

export type MemberStatus = 'active' | 'inactive' | 'suspended' | 'blacklisted';
export type KycStatus = 'unverified' | 'pending' | 'verified' | 'rejected';
export type GroupStatus =
    | 'draft'
    | 'registration'
    | 'deposit_stage'
    | 'active'
    | 'completed'
    | 'suspended'
    | 'cancelled';
export type GroupRole = 'organizer' | 'treasurer' | 'auditor' | 'member';
export type MembershipStatus =
    | 'pending'
    | 'active'
    | 'suspended'
    | 'expired'
    | 'withdrawn'
    | 'expelled';
export type ContributionFrequency =
    | 'daily'
    | 'weekly'
    | 'fifteen_days'
    | 'biweekly'
    | 'monthly';
export type RotationMethod = 'predetermined' | 'lottery' | 'committee';
export type InitialDepositTreatment = 'retained';
export type GroupVisibility = 'public' | 'private' | 'invite_only';
export type EqubTypeOption = 'item' | 'company' | 'work_type' | 'custom';
export type MembershipMode = 'approval_required' | 'auto_admit';
export type PayoutCommencementRule =
    | 'deposit_completion_and_date'
    | 'deposit_completion_only'
    | 'scheduled_date_only'
    | 'manual_admin_approval';

/** Computed display-only classification — never stored as a DB field */
export type MemberColor = 'green' | 'red' | 'blue';

// ---------------------------------------------------------------------------
// Member types
// ---------------------------------------------------------------------------
export type MemberIdentification = {
    id: number;
    member_profile_id: number;
    id_type: string;
    id_number: string;
    issue_date: string | null;
    expiry_date: string | null;
    issuing_authority: string | null;
    is_primary: boolean;
    id_card_front_path: string | null;
    id_card_back_path: string | null;
};

export type MemberVerification = {
    id: number;
    member_profile_id: number;
    decision: 'verified' | 'rejected';
    rejection_reason: string | null;
    notes: string | null;
    verified_at: string;
    /** Serialized from verifiedBy() relation */
    verified_by: { id: number; name: string } | null;
};

export type MemberGuarantor = {
    id: number;
    member_profile_id: number;
    guarantor_first_name: string;
    guarantor_middle_name: string | null;
    guarantor_last_name: string;
    guarantor_phone: string | null;
    guarantor_relationship: string | null;
    guarantor_address: string | null;
    guarantor_id_type: string | null;
    guarantor_id_number: string | null;
    guarantor_occupation: string | null;
    is_primary: boolean;
    created_at: string;
    updated_at: string;
};

export type MemberProfile = {
    id: number;
    user_id: number | null;
    member_number: string;
    first_name: string;
    middle_name: string;
    last_name: string;
    full_name: string;
    phone: string;
    phone_normalized: string;
    alternative_phone: string | null;
    email: string | null;
    date_of_birth: string | null;
    gender: 'male' | 'female' | null;
    occupation: string | null;
    address_city: string;
    address_subcity: string | null;
    address_woreda: string | null;
    address_house_no: string | null;
    status: MemberStatus;
    kyc_status: KycStatus;
    profile_photo_path: string | null;
    notes: string | null;
    created_at: string;
    updated_at: string;
    // Relations (optional — only present when loaded)
    user?: { id: number; name: string } | null;
    identifications?: MemberIdentification[];
    primary_identification?: MemberIdentification | null;
    verifications?: MemberVerification[];
    guarantors?: MemberGuarantor[];
    memberships?: EqubMembership[];
    created_by?: { id: number; name: string } | null;
    // Computed counts (withCount)
    memberships_count?: number;
};

// ---------------------------------------------------------------------------
// Group types
// ---------------------------------------------------------------------------
export type EqubGroupRule = {
    id: number;
    equb_group_id: number;
    contribution_amount: string;
    contribution_frequency: ContributionFrequency;
    round_length_days: number | null;
    share_based: boolean;
    min_share_units: string;
    max_share_units: string;
    expected_members: number;
    initial_deposit_rounds: number;
    initial_deposit_amount: string;
    initial_deposit_treatment: InitialDepositTreatment;
    membership_mode: MembershipMode;
    payout_commencement_rule: PayoutCommencementRule;
    payout_commencement_date: string | null;
    rotation_method: RotationMethod;
    allow_partial_contributions: boolean;
    late_penalty_enabled: boolean;
    late_penalty_fixed_amount: string;
    late_penalty_daily_rate: string;
    late_penalty_grace_days: number;
    terms_and_conditions: string | null;
    is_active: boolean;
    version: number;
    approval_status:
        | 'active'
        | 'pending'
        | 'approved'
        | 'rejected'
        | 'superseded';
    change_note: string | null;
    activated_at: string | null;
    configured_by?: { id: number; name: string } | null;
    approver?: { id: number; name: string } | null;
    // Computed accessors from PHP model
    estimated_pot_amount?: number;
    total_initial_deposit_per_member?: number;
};

export type EqubMembership = {
    id: number;
    equb_group_id: number;
    member_profile_id: number;
    membership_number: string;
    role: GroupRole;
    share_units: string;
    payout_order_number: number | null;
    status: MembershipStatus;
    status_reason: string | null;
    status_changed_at: string | null;
    joined_at: string;
    terms_accepted_at: string | null;
    approved_by?: { id: number; name: string } | null;
    // Loaded relations
    member_profile?: MemberProfile;
    group?: EqubGroup;
};

export type EqubGroup = {
    id: number;
    name: string;
    group_code: string;
    description: string | null;
    category: string | null;
    equb_type?: 'item' | 'company' | 'work_type' | 'custom' | null;
    equb_subtype?: string | null;
    location: string | null;
    visibility: GroupVisibility;
    invite_code: string | null;
    status: GroupStatus;
    status_reason: string | null;
    suspended_from_status: string | null;
    status_changed_at: string | null;
    closed_at: string | null;
    settlement_snapshot: Record<string, unknown> | null;
    max_members: number;
    duration_value?: number | null;
    duration_unit?: 'days' | 'weeks' | 'months' | 'rounds' | null;
    leader_name?: string | null;
    leader_phone?: string | null;
    leader_title?: string | null;
    leader_address?: string | null;
    leader_id_number?: string | null;
    created_at: string;
    updated_at: string;
    created_by?: { id: number; name: string } | null;
    staff_users?: Array<{
        id: number;
        name: string;
        pivot: { role: GroupRole; is_active: boolean };
    }>;
    // Relations (optional)
    active_rule?: EqubGroupRule | null;
    rules?: EqubGroupRule[];
    memberships?: EqubMembership[];
    requests?: MembershipRequest[];
    // withCount
    memberships_count?: number;
    active_memberships_count?: number;
};

export type MembershipRequest = {
    id: number;
    equb_group_id: number;
    member_profile_id: number;
    requested_role: GroupRole;
    status: 'pending' | 'approved' | 'rejected' | 'cancelled';
    notes: string | null;
    rejection_reason: string | null;
    reviewed_by_user_id: number | null;
    reviewed_at: string | null;
    created_at: string;
    updated_at: string;
    // Relations (optional)
    group?: EqubGroup;
    member_profile?: MemberProfile & {
        user?: { id: number; name: string } | null;
    };
};

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------
export type MemberColorStatus = {
    color: MemberColor;
    color_label: string;
    is_overdue: boolean;
    overdue_periods: number;
};

export const GROUP_ROLE_LABELS: Record<GroupRole, string> = {
    organizer: 'Organizer (ዳኛ)',
    treasurer: 'Treasurer (ገንዘብ ያዥ)',
    auditor: 'Auditor (ተቆጣጣሪ)',
    member: 'Member (አባል)',
};

export const FREQUENCY_LABELS: Record<ContributionFrequency, string> = {
    daily: 'Daily',
    weekly: 'Weekly',
    fifteen_days: 'Every 15 days',
    biweekly: 'Bi-Weekly',
    monthly: 'Monthly',
};

export const GROUP_VISIBILITY_LABELS: Record<GroupVisibility, string> = {
    public: 'Public',
    private: 'Private',
    invite_only: 'Invite Only',
};

export const MEMBERSHIP_MODE_LABELS: Record<MembershipMode, string> = {
    approval_required: 'Approval Required',
    auto_admit: 'Automatic Admission',
};

export const DEPOSIT_TREATMENT_LABELS: Record<InitialDepositTreatment, string> =
    {
        retained: 'Retained by the group (distribution policy pending)',
    };

// ---------------------------------------------------------------------------
// Phase 4: Initial Deposits & Payments
// ---------------------------------------------------------------------------
export type EqubCycle = {
    id: number;
    equb_group_id: number;
    cycle_number: number;
    status:
        | 'planned'
        | 'deposit_stage'
        | 'ready'
        | 'active'
        | 'closing'
        | 'closed'
        | 'cancelled';
    rule_snapshot: Record<string, unknown> | null;
    started_on: string | null;
    deposit_stage_closed_on: string | null;
    activated_on: string | null;
    closed_on: string | null;
    created_at: string;
};

export type DepositRound = {
    id: number;
    equb_group_id: number;
    equb_cycle_id: number | null;
    sequence: number;
    label: string;
    amount_per_member: string;
    opens_on: string;
    due_on: string;
    closes_on: string;
    status: 'pending' | 'open' | 'closed' | 'approved' | 'cancelled';
    requires_previous_close: boolean;
    approved_at: string | null;
    approver?: { id: number; name: string } | null;
    obligations?: DepositObligation[];
};

export type DepositObligation = {
    id: number;
    deposit_round_id: number;
    equb_membership_id: number;
    member_profile_id: number;
    amount_due: string;
    amount_paid: string;
    due_on: string;
    grace_days: number;
    status: 'pending' | 'submitted' | 'verified' | 'overdue' | 'exempt';
    is_exempt: boolean;
    exemption_reason: string | null;
    member_profile?: MemberProfile;
    membership?: EqubMembership;
    allocations?: PaymentAllocation[];
};

export type Payment = {
    id: number;
    equb_group_id: number;
    equb_membership_id: number;
    member_profile_id: number;
    submitted_by_user_id: number | null;
    payment_type: 'deposit' | 'contribution' | 'penalty' | 'other';
    amount: string;
    currency: string;
    method: 'bank_transfer' | 'mobile_money' | 'cash' | 'cheque' | 'other';
    reference: string | null;
    paid_on: string;
    status:
        | 'submitted'
        | 'under_review'
        | 'verified'
        | 'rejected'
        | 'cancelled'
        | 'reversed';
    evidence_file_path: string | null;
    notes: string | null;
    verified_at: string | null;
    submitted_by?: { id: number; name: string } | null;
    member_profile?: MemberProfile;
};

export type PaymentAllocation = {
    id: number;
    payment_id: number;
    deposit_obligation_id: number | null;
    contribution_obligation_id: number | null;
    amount: string;
    payment?: Payment;
};

// ---------------------------------------------------------------------------
// Phase 5: Contributions & Status Board
// ---------------------------------------------------------------------------
export type ContributionPeriod = {
    id: number;
    equb_group_id: number;
    equb_cycle_id: number | null;
    sequence: number;
    label: string;
    opens_on: string;
    due_on: string;
    closes_on: string;
    status: 'pending' | 'open' | 'closed' | 'locked';
    amount_due_snapshot: string;
    total_share_units_snapshot: string;
    pot_amount_snapshot: string;
    grace_days_snapshot: number;
    verified_count?: number;
    total_obligations_count?: number;
    obligations?: ContributionObligation[];
};

export type ContributionObligation = {
    id: number;
    contribution_period_id: number;
    equb_membership_id: number;
    member_profile_id: number;
    amount_due: string;
    share_units_snapshot: string;
    amount_paid: string;
    due_on: string;
    grace_days: number;
    status: 'pending' | 'submitted' | 'verified' | 'overdue' | 'partial';
    is_late: boolean;
    late_penalty_amount: string;
    member_profile?: MemberProfile;
    membership?: EqubMembership;
    /** Loaded via allocations.payment.submittedBy */
    allocations?: PaymentAllocation[];
};

export type MemberStatusBoardItem = {
    membership_id: number;
    member_profile_id: number;
    full_name: string;
    membership_number: string;
    role: string;
    /** BLUE has priority over GREEN and RED. neutral = deposit stage / no period / suspended. */
    color: 'green' | 'red' | 'blue' | 'neutral';
    is_overdue: boolean;
    label: string;
    badge: string;
};

export type MemberStatusBoard = {
    green: number;
    red: number;
    blue: number;
    neutral: number;
    overdue: number;
    total_active: number;
    members: MemberStatusBoardItem[];
};

// ---------------------------------------------------------------------------
// Phase 6: Payouts
// ---------------------------------------------------------------------------
export type PayoutStatus =
    | 'scheduled'
    | 'pending_approval'
    | 'approved'
    | 'disbursed'
    | 'completed'
    | 'cancelled'
    | 'reversed';

export type Payout = {
    id: number;
    equb_group_id: number;
    equb_cycle_id: number | null;
    lottery_draw_id: number | null;
    equb_membership_id: number;
    member_profile_id: number;
    payout_sequence: number;
    amount: string;
    share_units: string;
    total_share_units_snapshot: string | null;
    pot_amount_snapshot: string | null;
    payout_basis: 'flat' | 'share_proportional';
    currency: string;
    status: PayoutStatus;
    method: string | null;
    account_reference: string | null;
    scheduled_on: string | null;
    disbursed_on: string | null;
    /** Set when status transitions to completed. BLUE status is based on this. */
    completed_at: string | null;
    disbursement_reference: string | null;
    requested_by: number | null;
    approved_by: number | null;
    approved_at: string | null;
    disbursed_by: number | null;
    notes: string | null;
    rejection_reason: string | null;
    eligibility_snapshot: Record<string, unknown> | null;
    // Relations
    member_profile?: MemberProfile;
    membership?: EqubMembership;
    requester?: { id: number; name: string } | null;
    approver?: { id: number; name: string } | null;
    disburser?: { id: number; name: string } | null;
    lottery_draw?: LotteryDraw | null;
};

// ---------------------------------------------------------------------------
// Phase 6B: Lottery Draws
// ---------------------------------------------------------------------------
export type LotteryDrawStatus =
    | 'pending'
    | 'conducted'
    | 'winner_confirmed'
    | 'cancelled';

export type LotteryDrawParticipant = {
    id: number;
    lottery_draw_id: number;
    equb_membership_id: number;
    is_eligible: boolean;
    exclusion_reason: string | null;
    share_units: string;
    weight: string;
    membership?: EqubMembership;
};

export type LotteryDraw = {
    id: number;
    equb_group_id: number;
    equb_cycle_id: number;
    payout_sequence: number;
    status: LotteryDrawStatus;
    winning_membership_id: number | null;
    eligible_participants: number[] | null;
    eligible_count: number;
    total_weight: string;
    pool_amount_snapshot: string;
    draw_method: 'random_server' | 'committee' | 'predetermined';
    random_seed: string | null;
    draw_evidence: Record<string, unknown> | null;
    conducted_by: number | null;
    conducted_at: string | null;
    witnessed_by_name: string | null;
    witnessed_by_role: string | null;
    notes: string | null;
    result_hash: string | null;
    created_at: string;
    updated_at: string;
    // Relations
    winning_membership?: EqubMembership | null;
    conducted_by_user?: { id: number; name: string } | null;
    participants?: LotteryDrawParticipant[];
    payouts?: Payout[];
};

// ---------------------------------------------------------------------------
// P1: agreements, lifecycle, complaints, refunds and platform settings
// ---------------------------------------------------------------------------
export type GroupAgreement = {
    id: number;
    title: string;
    version: number;
    terms: string;
    is_active: boolean;
    published_at: string | null;
    published_by?: { id: number; name: string } | null;
    accepted_count: number;
};

export type ComplaintStatus = 'open' | 'in_review' | 'resolved' | 'rejected';
export type ComplaintPriority = 'low' | 'normal' | 'high';
export type ComplaintCategory =
    | 'payment'
    | 'payout'
    | 'penalty'
    | 'membership'
    | 'other';

export type Complaint = {
    id: number;
    reference: string;
    equb_group_id: number | null;
    user_id: number;
    member_profile_id: number | null;
    subject: string;
    category: ComplaintCategory;
    description: string;
    evidence_reference: string | null;
    status: ComplaintStatus;
    priority: ComplaintPriority;
    assigned_to_user_id: number | null;
    resolution_note: string | null;
    resolved_by_user_id: number | null;
    resolved_at: string | null;
    created_at: string;
    updated_at: string;
    group?: { id: number; name: string } | null;
    submitter?: { id: number; name: string } | null;
    member_profile?: MemberProfile | null;
    assignee?: { id: number; name: string } | null;
    resolver?: { id: number; name: string } | null;
    refunds?: Refund[];
};

export type RefundStatus = 'pending' | 'approved' | 'processed' | 'rejected';

export type Refund = {
    id: number;
    reference: string;
    equb_group_id: number;
    payment_id: number | null;
    payout_id: number | null;
    complaint_id: number | null;
    member_profile_id: number;
    amount: string;
    reason: string;
    status: RefundStatus;
    requested_by_user_id: number | null;
    approved_by_user_id: number | null;
    processed_by_user_id: number | null;
    approved_at: string | null;
    processed_at: string | null;
    journal_entry_id: number | null;
    notes: string | null;
    created_at: string;
    updated_at: string;
    group?: { id: number; name: string } | null;
    member_profile?: MemberProfile | null;
    payment?: Payment | null;
    payout?: Payout | null;
    complaint?: Complaint | null;
    requester?: { id: number; name: string } | null;
    approver?: { id: number; name: string } | null;
    processor?: { id: number; name: string } | null;
    journal_entry?: {
        id: number;
        entry_number: string;
        entry_date: string;
        description: string;
        reversal_of_id: number | null;
        lines?: Array<{
            id: number;
            line_number: number;
            debit: string;
            credit: string;
            memo: string | null;
            account?: { id: number; code: string; name: string } | null;
        }>;
    } | null;
};

export type PlatformSetting = {
    id: number;
    key: string;
    label: string;
    value: string | null;
    type: string;
    is_public: boolean;
};
