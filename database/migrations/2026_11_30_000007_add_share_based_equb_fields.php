<?php

declare(strict_types=1);

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

/**
 * Fractional-share Equb support (Abren Enedeg model).
 *
 * A member may buy 0.25 – 5 full shares. The group's contribution_amount is
 * the value of one full share. Round obligations and lottery payouts are
 * proportional to the member's share units.
 *
 * Everything is additive with safe defaults: existing one-share groups keep
 * share_units = 1.00 and share_based = false, so their behaviour is unchanged.
 */
return new class extends Migration
{
    public function up(): void
    {
        Schema::table('equb_group_rules', function (Blueprint $table): void {
            if (! Schema::hasColumn('equb_group_rules', 'share_based')) {
                $table->boolean('share_based')->default(false)->after('expected_members');
            }
            if (! Schema::hasColumn('equb_group_rules', 'min_share_units')) {
                $table->decimal('min_share_units', 8, 2)->default(0.25)->after('share_based');
            }
            if (! Schema::hasColumn('equb_group_rules', 'max_share_units')) {
                $table->decimal('max_share_units', 8, 2)->default(5.00)->after('min_share_units');
            }
            if (! Schema::hasColumn('equb_group_rules', 'round_length_days')) {
                $table->unsignedSmallInteger('round_length_days')->nullable()->after('contribution_frequency');
            }
        });

        Schema::table('equb_memberships', function (Blueprint $table): void {
            if (! Schema::hasColumn('equb_memberships', 'share_units')) {
                $table->decimal('share_units', 8, 2)->default(1.00)->after('role');
            }
        });

        Schema::table('membership_requests', function (Blueprint $table): void {
            if (! Schema::hasColumn('membership_requests', 'requested_share_units')) {
                $table->decimal('requested_share_units', 8, 2)->default(1.00)->after('requested_role');
            }
        });

        Schema::table('contribution_periods', function (Blueprint $table): void {
            if (! Schema::hasColumn('contribution_periods', 'total_share_units_snapshot')) {
                $table->decimal('total_share_units_snapshot', 15, 2)->default(0.00)->after('amount_due_snapshot');
            }
            if (! Schema::hasColumn('contribution_periods', 'pot_amount_snapshot')) {
                $table->decimal('pot_amount_snapshot', 15, 2)->default(0.00)->after('total_share_units_snapshot');
            }
        });

        Schema::table('contribution_obligations', function (Blueprint $table): void {
            if (! Schema::hasColumn('contribution_obligations', 'share_units_snapshot')) {
                $table->decimal('share_units_snapshot', 8, 2)->default(1.00)->after('amount_due');
            }
        });

        Schema::table('lottery_draws', function (Blueprint $table): void {
            if (! Schema::hasColumn('lottery_draws', 'total_weight')) {
                $table->decimal('total_weight', 15, 4)->default(0)->after('eligible_count');
            }
            if (! Schema::hasColumn('lottery_draws', 'pool_amount_snapshot')) {
                $table->decimal('pool_amount_snapshot', 15, 2)->default(0)->after('total_weight');
            }
        });

        Schema::table('lottery_draw_participants', function (Blueprint $table): void {
            if (! Schema::hasColumn('lottery_draw_participants', 'share_units')) {
                $table->decimal('share_units', 8, 2)->default(1.00)->after('is_eligible');
            }
            if (! Schema::hasColumn('lottery_draw_participants', 'weight')) {
                $table->decimal('weight', 15, 4)->default(1.00)->after('share_units');
            }
        });

        Schema::table('payouts', function (Blueprint $table): void {
            if (! Schema::hasColumn('payouts', 'share_units')) {
                $table->decimal('share_units', 8, 2)->default(1.00)->after('amount');
            }
            if (! Schema::hasColumn('payouts', 'total_share_units_snapshot')) {
                $table->decimal('total_share_units_snapshot', 15, 2)->nullable()->after('share_units');
            }
            if (! Schema::hasColumn('payouts', 'pot_amount_snapshot')) {
                $table->decimal('pot_amount_snapshot', 15, 2)->nullable()->after('total_share_units_snapshot');
            }
            if (! Schema::hasColumn('payouts', 'payout_basis')) {
                $table->string('payout_basis', 32)->default('flat')->after('pot_amount_snapshot');
            }
        });
    }

    public function down(): void
    {
        Schema::table('payouts', function (Blueprint $table): void {
            $table->dropColumn([
                'share_units',
                'total_share_units_snapshot',
                'pot_amount_snapshot',
                'payout_basis',
            ]);
        });

        Schema::table('lottery_draw_participants', function (Blueprint $table): void {
            $table->dropColumn(['share_units', 'weight']);
        });

        Schema::table('lottery_draws', function (Blueprint $table): void {
            $table->dropColumn(['total_weight', 'pool_amount_snapshot']);
        });

        Schema::table('contribution_obligations', function (Blueprint $table): void {
            $table->dropColumn('share_units_snapshot');
        });

        Schema::table('contribution_periods', function (Blueprint $table): void {
            $table->dropColumn(['total_share_units_snapshot', 'pot_amount_snapshot']);
        });

        Schema::table('membership_requests', function (Blueprint $table): void {
            $table->dropColumn('requested_share_units');
        });

        Schema::table('equb_memberships', function (Blueprint $table): void {
            $table->dropColumn('share_units');
        });

        Schema::table('equb_group_rules', function (Blueprint $table): void {
            $table->dropColumn(['share_based', 'min_share_units', 'max_share_units', 'round_length_days']);
        });
    }
};
