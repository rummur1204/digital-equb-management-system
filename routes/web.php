<?php

use App\Http\Controllers\Admin\AdminAuthController;
use App\Http\Controllers\Admin\AdminDashboardController;
use App\Http\Controllers\Admin\AuditLogController;
use App\Http\Controllers\Admin\MemberShareManagementController;
use App\Http\Controllers\Admin\PermissionController;
use App\Http\Controllers\Admin\RoleController;
use App\Http\Controllers\Admin\SettingController;
use App\Http\Controllers\Admin\UserController;
use App\Http\Controllers\AgreementController;
use App\Http\Controllers\ComplaintController;
use App\Http\Controllers\ContributionController;
use App\Http\Controllers\DashboardController;
use App\Http\Controllers\DepositRoundController;
use App\Http\Controllers\EqubGroupController;
use App\Http\Controllers\FinanceController;
use App\Http\Controllers\GroupLifecycleController;
use App\Http\Controllers\JoinEqubController;
use App\Http\Controllers\LotteryController;
use App\Http\Controllers\MemberController;
use App\Http\Controllers\MembershipLifecycleController;
use App\Http\Controllers\MembershipRequestController;
use App\Http\Controllers\MyEqubController;
use App\Http\Controllers\PayoutController;
use App\Http\Controllers\PenaltyController;
use App\Http\Controllers\PublicWebsiteController;
use App\Http\Controllers\RefundController;
use Illuminate\Support\Facades\Route;

Route::get('/', [PublicWebsiteController::class, 'home'])->name('home');
Route::get('/about', [PublicWebsiteController::class, 'about'])->name('about');
Route::get('/services', [PublicWebsiteController::class, 'services'])->name('services');
Route::get('/how-to-start', [PublicWebsiteController::class, 'howToStart'])->name('how-to-start');

Route::get('/join-equb', [JoinEqubController::class, 'index'])->name('join-equb');
Route::post('/join-equb/login', [JoinEqubController::class, 'login'])->name('join-equb.login');
Route::post('/join-equb/register', [JoinEqubController::class, 'register'])->name('join-equb.register');

Route::middleware(['auth'])->group(function () {
    Route::get('/join-equb/setup', [JoinEqubController::class, 'setup'])->name('join-equb.setup');
    Route::post('/join-equb/setup', [JoinEqubController::class, 'storeEqub'])->name('join-equb.store');

    Route::get('/my-equb', [MyEqubController::class, 'index'])->name('my-equb.index');
    Route::get('/my-equb/{group}', [MyEqubController::class, 'show'])->name('my-equb.show');
    Route::post('/my-equb/{group}/members', [MyEqubController::class, 'addMember'])->name('my-equb.members.store');
    Route::post('/my-equb/{group}/memberships/{membership}/pay', [MyEqubController::class, 'recordPayment'])->name('my-equb.memberships.pay');
    Route::post('/my-equb/{group}/memberships/{membership}/toggle', [MyEqubController::class, 'toggleMemberStatus'])->name('my-equb.memberships.toggle');
});

// Legacy discovery paths resolve to the single groups catalogue.
Route::redirect('explore', '/groups');
Route::get('explore/{group}', fn (string $group) => to_route('groups.show', $group));

Route::middleware(['auth'])->group(function () {
    Route::get('dashboard', DashboardController::class)->name('dashboard');

    // Member Management (Module 3)
    Route::resource('members', MemberController::class);
    Route::post('members/{member}/verify', [MemberController::class, 'verify'])
        ->middleware('permission:members.verify')
        ->name('members.verify');

    // Equb Group Management & Configuration (Modules 4, 5, 6)
    Route::resource('groups', EqubGroupController::class)->except(['index', 'show']);
    Route::post('groups/{group}/rules', [EqubGroupController::class, 'configureRules'])
        ->middleware('group.permission:rules.configure')
        ->name('groups.rules.update');
    Route::post('groups/{group}/enroll', [EqubGroupController::class, 'enroll'])
        ->middleware('group.permission:memberships.approve')
        ->name('groups.enroll');
    Route::post('groups/{group}/activate', [EqubGroupController::class, 'activate'])
        ->middleware('group.permission:groups.activate')
        ->name('groups.activate');
    Route::post('groups/{group}/schedule', [EqubGroupController::class, 'updateSchedule'])
        ->middleware('group.permission:groups.update')
        ->name('groups.schedule.update');

    // Group lifecycle: pause/resume, closure, staff, invite codes
    Route::post('groups/{group}/suspend', [GroupLifecycleController::class, 'suspend'])
        ->middleware('group.permission:groups.update')
        ->name('groups.suspend');
    Route::post('groups/{group}/resume', [GroupLifecycleController::class, 'resume'])
        ->middleware('group.permission:groups.update')
        ->name('groups.resume');
    Route::post('groups/{group}/close', [GroupLifecycleController::class, 'close'])
        ->middleware('group.permission:groups.close')
        ->name('groups.close');
    Route::post('groups/{group}/staff', [GroupLifecycleController::class, 'assignStaff'])
        ->middleware('group.permission:groups.assign_staff')
        ->name('groups.staff.store');
    Route::delete('groups/{group}/staff/{user}', [GroupLifecycleController::class, 'removeStaff'])
        ->middleware('group.permission:groups.assign_staff')
        ->name('groups.staff.destroy');
    Route::post('groups/{group}/invite-code/rotate', [GroupLifecycleController::class, 'rotateInviteCode'])
        ->middleware('group.permission:groups.update')
        ->name('groups.invite-code.rotate');
    Route::post('groups/{group}/invite-code/revoke', [GroupLifecycleController::class, 'revokeInviteCode'])
        ->middleware('group.permission:groups.update')
        ->name('groups.invite-code.revoke');

    // Membership standing: suspend, reinstate and expire (never a withdrawal)
    Route::post('groups/{group}/memberships/{membership}/suspend', [MembershipLifecycleController::class, 'suspend'])
        ->middleware('group.permission:memberships.suspend')
        ->name('groups.memberships.suspend');
    Route::post('groups/{group}/memberships/{membership}/reinstate', [MembershipLifecycleController::class, 'reinstate'])
        ->middleware('group.permission:memberships.suspend')
        ->name('groups.memberships.reinstate');
    Route::post('groups/{group}/memberships/{membership}/expire', [MembershipLifecycleController::class, 'expire'])
        ->middleware('group.permission:memberships.suspend')
        ->name('groups.memberships.expire');

    // Published group agreements and member acceptance
    Route::prefix('groups/{group}/agreements')->name('groups.agreements.')->group(function () {
        Route::get('/', [AgreementController::class, 'index'])
            ->middleware('group.permission:agreements.view')
            ->name('index');
        Route::post('/', [AgreementController::class, 'store'])
            ->middleware('group.permission:agreements.manage')
            ->name('store');
        Route::post('/{agreement}/publish', [AgreementController::class, 'publish'])
            ->middleware('group.permission:agreements.manage')
            ->name('publish');
        Route::post('/{agreement}/accept', [AgreementController::class, 'accept'])
            ->middleware('group.permission:agreements.view')
            ->name('accept');
    });

    // Self-service membership: join requests, invite codes, approvals
    Route::post('groups/join-by-code', [MembershipRequestController::class, 'joinByCode'])
        ->name('groups.join-by-code');
    Route::post('groups/{group}/join', [MembershipRequestController::class, 'store'])
        ->name('groups.join');
    Route::post('groups/{group}/requests/{membership_request}/approve', [MembershipRequestController::class, 'approve'])
        ->middleware('group.permission:memberships.approve')
        ->name('groups.requests.approve');
    Route::post('groups/{group}/requests/{membership_request}/reject', [MembershipRequestController::class, 'reject'])
        ->middleware('group.permission:memberships.reject')
        ->name('groups.requests.reject');

    // Initial Deposit Management (Module 7)
    Route::prefix('groups/{group}/deposits')->name('groups.deposits.')->group(function () {
        Route::get('/', [DepositRoundController::class, 'index'])->middleware('group.permission:deposits.view')->name('index');
        Route::post('/cycle', [DepositRoundController::class, 'createCycle'])->middleware('group.permission:deposits.generate')->name('cycle.store');
        Route::post('/rounds', [DepositRoundController::class, 'store'])->middleware('group.permission:deposits.generate')->name('rounds.store');
        Route::get('/rounds/{round}', [DepositRoundController::class, 'show'])->middleware('group.permission:deposits.view')->name('rounds.show');
        Route::post('/rounds/{round}/open', [DepositRoundController::class, 'open'])->middleware('group.permission:deposits.generate')->name('rounds.open');
        Route::post('/rounds/{round}/close', [DepositRoundController::class, 'close'])->middleware('group.permission:deposits.approve_stage')->name('rounds.close');
        Route::post('/obligations/{obligation}/pay', [DepositRoundController::class, 'submitPayment'])->middleware('group.permission:deposits.record')->name('obligations.pay');
        Route::post('/payments/{payment}/verify', [DepositRoundController::class, 'verifyPayment'])->middleware('group.permission:deposits.verify')->name('payments.verify');
    });

    // Contribution Management (Module 8) & Member Status Classification (Module 9)
    Route::prefix('groups/{group}/contributions')->name('groups.contributions.')->group(function () {
        Route::get('/', [ContributionController::class, 'index'])->middleware('group.permission:contributions.view')->name('index');
        Route::post('/generate', [ContributionController::class, 'generatePeriods'])->middleware('group.permission:contributions.generate')->name('generate');
        Route::get('/periods/{period}', [ContributionController::class, 'show'])->middleware('group.permission:contributions.view')->name('periods.show');
        Route::post('/periods/{period}/obligations', [ContributionController::class, 'generateObligations'])->middleware('group.permission:contributions.generate')->name('periods.obligations.generate');
        Route::post('/obligations/{obligation}/pay', [ContributionController::class, 'submitPayment'])->middleware('group.permission:contributions.record')->name('obligations.pay');
        Route::post('/payments/{payment}/verify', [ContributionController::class, 'verifyPayment'])->middleware('group.permission:contributions.verify')->name('payments.verify');
        Route::get('/status-board', [ContributionController::class, 'statusBoard'])->middleware('group.permission:contributions.view')->name('status-board');
    });

    // Payout Scheduling, Rotation, Approval & Disbursement (Modules 10 & 11)
    Route::prefix('groups/{group}/payouts')->name('groups.payouts.')->group(function () {
        Route::get('/', [PayoutController::class, 'index'])->middleware('group.permission:payouts.view')->name('index');
        Route::post('/schedule', [PayoutController::class, 'schedule'])->middleware('group.permission:payouts.schedule')->name('schedule');
        Route::get('/{payout}', [PayoutController::class, 'show'])->middleware('group.permission:payouts.view')->name('show');
        Route::post('/{payout}/request-approval', [PayoutController::class, 'requestApproval'])->middleware('group.permission:payouts.request')->name('request-approval');
        Route::post('/{payout}/approve', [PayoutController::class, 'approve'])->middleware('group.permission:payouts.approve')->name('approve');
        Route::post('/{payout}/disburse', [PayoutController::class, 'disburse'])->middleware('group.permission:payouts.disburse')->name('disburse');
        Route::post('/{payout}/complete', [PayoutController::class, 'complete'])->middleware('group.permission:payouts.disburse')->name('complete');
    });

    // Lottery Draws (Module 10B — lottery rotation method)
    Route::prefix('groups/{group}/lottery')->name('groups.lottery.')->group(function () {
        Route::get('/', [LotteryController::class, 'index'])->middleware('group.permission:payouts.view')->name('index');
        Route::get('/prepare', [LotteryController::class, 'prepare'])->middleware('group.permission:payouts.schedule')->name('prepare');
        Route::post('/conduct', [LotteryController::class, 'conduct'])->middleware('group.permission:payouts.schedule')->name('conduct');
        Route::post('/rerun', [LotteryController::class, 'rerun'])->middleware('group.permission:payouts.schedule')->name('rerun');
        Route::get('/{draw}', [LotteryController::class, 'show'])->middleware('group.permission:payouts.view')->name('show');
    });

    // Financial Ledger & Trial Balance (Module 12)
    Route::prefix('groups/{group}/finance')->name('groups.finance.')->group(function () {
        Route::get('/', [FinanceController::class, 'index'])->middleware('group.permission:ledger.view')->name('index');
        Route::get('/ledger', [FinanceController::class, 'ledger'])->middleware('group.permission:ledger.view')->name('ledger');
    });

    // Penalty Management & Waivers (Module 13)
    Route::prefix('groups/{group}/penalties')->name('groups.penalties.')->group(function () {
        Route::get('/', [PenaltyController::class, 'index'])->middleware('group.permission:penalties.view')->name('index');
        Route::post('/assess', [PenaltyController::class, 'assess'])->middleware('group.permission:penalties.assess')->name('assess');
        Route::post('/{penalty}/waiver', [PenaltyController::class, 'requestWaiver'])->middleware('group.permission:penalties.waive')->name('waiver.request');
        Route::post('/waiver-requests/{waiver}/review', [PenaltyController::class, 'reviewWaiver'])->middleware('group.permission:penalties.waive')->name('waiver.review');
        Route::post('/{penalty}/settle', [PenaltyController::class, 'settle'])->middleware('group.permission:penalties.assess')->name('settle');
    });

    // Complaints and refunds (compensating ledger entries only)
    Route::resource('complaints', ComplaintController::class)->only(['index', 'create', 'store', 'show']);
    Route::post('complaints/{complaint}/assign', [ComplaintController::class, 'assign'])
        ->middleware('permission:complaints.manage')
        ->name('complaints.assign');
    Route::post('complaints/{complaint}/resolve', [ComplaintController::class, 'resolve'])
        ->middleware('permission:complaints.manage')
        ->name('complaints.resolve');
    Route::post('complaints/{complaint}/reject', [ComplaintController::class, 'reject'])
        ->middleware('permission:complaints.manage')
        ->name('complaints.reject');

    Route::prefix('refunds')->name('refunds.')->group(function () {
        Route::get('/', [RefundController::class, 'index'])->middleware('permission:ledger.view')->name('index');
        Route::get('/create', [RefundController::class, 'create'])->middleware('permission:refunds.process')->name('create');
        Route::post('/', [RefundController::class, 'store'])->middleware('permission:refunds.process')->name('store');
        Route::get('/{refund}', [RefundController::class, 'show'])->middleware('permission:ledger.view')->name('show');
        Route::post('/{refund}/approve', [RefundController::class, 'approve'])->middleware('permission:adjustments.approve')->name('approve');
        Route::post('/{refund}/reject', [RefundController::class, 'reject'])->middleware('permission:adjustments.approve')->name('reject');
        Route::post('/{refund}/process', [RefundController::class, 'process'])->middleware('permission:refunds.process')->name('process');
    });
});

// One public catalogue/detail surface for discovery and group management.
Route::get('groups', [EqubGroupController::class, 'index'])->name('groups.index');
Route::get('groups/{group}', [EqubGroupController::class, 'show'])->name('groups.show');

// Dedicated Admin Portal entry & authentication (isolated under /admin)
Route::prefix('admin')->name('admin.')->group(function () {
    Route::get('login', [AdminAuthController::class, 'showLogin'])->name('login');
    Route::post('login', [AdminAuthController::class, 'login'])
        ->middleware('throttle:6,1')
        ->name('login.store');
    Route::post('logout', [AdminAuthController::class, 'logout'])
        ->middleware('auth')
        ->name('logout');
});

Route::middleware(['admin.portal', 'verified'])
    ->prefix('admin')
    ->name('admin.')
    ->group(function () {
        Route::get('/', AdminDashboardController::class)->name('dashboard');
        Route::get('users', [UserController::class, 'index'])
            ->middleware('permission:users.view')
            ->name('users.index');

        Route::get('users/create', [UserController::class, 'create'])
            ->middleware('permission:users.create')
            ->name('users.create');

        Route::post('users', [UserController::class, 'store'])
            ->middleware(['permission:users.create', 'password.confirm'])
            ->name('users.store');

        Route::get('users/{user}', [UserController::class, 'show'])
            ->middleware('permission:users.view')
            ->name('users.show');

        Route::get('users/{user}/edit', [UserController::class, 'edit'])
            ->middleware('permission:users.view')
            ->name('users.edit');

        Route::patch('users/{user}', [UserController::class, 'update'])
            ->middleware(['permission:users.update', 'password.confirm'])
            ->name('users.update');

        Route::put('users/{user}/roles', [UserController::class, 'updateRoles'])
            ->middleware(['permission:users.assign_roles', 'password.confirm'])
            ->name('users.roles.update');

        Route::get('member-shares', [MemberShareManagementController::class, 'index'])
            ->middleware('permission:members.manage_shares')
            ->name('member-shares.index');
        Route::post('member-shares', [MemberShareManagementController::class, 'store'])
            ->middleware('permission:members.manage_shares')
            ->name('member-shares.store');
        Route::patch('member-shares/{membership}', [MemberShareManagementController::class, 'updateShare'])
            ->middleware('permission:members.manage_shares')
            ->name('member-shares.update');
        Route::delete('member-shares/{membership}', [MemberShareManagementController::class, 'destroy'])
            ->middleware('permission:members.manage_shares')
            ->name('member-shares.destroy');

        Route::post('users/{user}/deactivate', [UserController::class, 'deactivate'])
            ->middleware(['permission:users.deactivate', 'password.confirm'])
            ->name('users.deactivate');

        Route::post('users/{user}/activate', [UserController::class, 'activate'])
            ->middleware(['permission:users.deactivate', 'password.confirm'])
            ->name('users.activate');

        Route::post('users/{user}/unlock', [UserController::class, 'unlock'])
            ->middleware(['permission:users.unlock', 'password.confirm'])
            ->name('users.unlock');

        Route::post('users/{user}/reset-password', [UserController::class, 'resetPassword'])
            ->middleware(['permission:users.reset_password', 'password.confirm'])
            ->name('users.reset-password');

        Route::delete('users/{user}', [UserController::class, 'destroy'])
            ->middleware(['permission:users.delete', 'password.confirm'])
            ->name('users.destroy');

        Route::post('users/{user}/restore', [UserController::class, 'restore'])
            ->middleware(['permission:users.restore', 'password.confirm'])
            ->name('users.restore');

        Route::get('roles', [RoleController::class, 'index'])
            ->middleware('permission:roles.view')
            ->name('roles.index');

        Route::post('roles', [RoleController::class, 'store'])
            ->middleware('permission:permissions.manage')
            ->name('roles.store');

        Route::get('roles/{role}/edit', [RoleController::class, 'edit'])
            ->middleware('permission:roles.view')
            ->name('roles.edit');

        Route::put('roles/{role}/permissions', [RoleController::class, 'update'])
            ->middleware(['permission:permissions.manage', 'password.confirm'])
            ->name('roles.permissions.update');

        Route::get('permissions', [PermissionController::class, 'index'])
            ->middleware('permission:permissions.manage')
            ->name('permissions.index');

        Route::get('audit', [AuditLogController::class, 'index'])
            ->middleware('permission:audit.view')
            ->name('audit.index');

        Route::get('audit/{auditLog}', [AuditLogController::class, 'show'])
            ->middleware('permission:audit.view')
            ->name('audit.show');

        Route::get('settings', [SettingController::class, 'index'])
            ->middleware('permission:settings.view')
            ->name('settings.index');

        Route::put('settings', [SettingController::class, 'update'])
            ->middleware(['permission:settings.update', 'password.confirm'])
            ->name('settings.update');
    });

require __DIR__.'/settings.php';
