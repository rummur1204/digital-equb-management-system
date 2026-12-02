<?php

declare(strict_types=1);

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('equb_memberships', function (Blueprint $table): void {
            if (! Schema::hasColumn('equb_memberships', 'preferred_contribution_amount')) {
                $table->decimal('preferred_contribution_amount', 15, 2)->nullable()->after('share_units');
            }
            if (! Schema::hasColumn('equb_memberships', 'schedule_preference')) {
                $table->string('schedule_preference', 255)->nullable()->after('preferred_contribution_amount');
            }
        });

        Schema::table('membership_requests', function (Blueprint $table): void {
            if (! Schema::hasColumn('membership_requests', 'preferred_contribution_amount')) {
                $table->decimal('preferred_contribution_amount', 15, 2)->nullable()->after('requested_share_units');
            }
        });

        Schema::table('payouts', function (Blueprint $table): void {
            if (! Schema::hasColumn('payouts', 'round_sequence')) {
                $table->unsignedSmallInteger('round_sequence')->nullable()->after('payout_sequence');
            }
            if (! Schema::hasColumn('payouts', 'settlement_type')) {
                $table->string('settlement_type', 32)->default('lottery')->after('payout_basis');
            }
        });

        Schema::table('equb_cycles', function (Blueprint $table): void {
            if (! Schema::hasColumn('equb_cycles', 'total_rounds')) {
                $table->unsignedSmallInteger('total_rounds')->nullable()->after('cycle_number');
            }
        });
    }

    public function down(): void
    {
        Schema::table('equb_cycles', function (Blueprint $table): void {
            if (Schema::hasColumn('equb_cycles', 'total_rounds')) {
                $table->dropColumn('total_rounds');
            }
        });

        Schema::table('payouts', function (Blueprint $table): void {
            $cols = array_values(array_filter([
                Schema::hasColumn('payouts', 'round_sequence') ? 'round_sequence' : null,
                Schema::hasColumn('payouts', 'settlement_type') ? 'settlement_type' : null,
            ]));
            if ($cols !== []) {
                $table->dropColumn($cols);
            }
        });

        Schema::table('membership_requests', function (Blueprint $table): void {
            if (Schema::hasColumn('membership_requests', 'preferred_contribution_amount')) {
                $table->dropColumn('preferred_contribution_amount');
            }
        });

        Schema::table('equb_memberships', function (Blueprint $table): void {
            $cols = array_values(array_filter([
                Schema::hasColumn('equb_memberships', 'preferred_contribution_amount') ? 'preferred_contribution_amount' : null,
                Schema::hasColumn('equb_memberships', 'schedule_preference') ? 'schedule_preference' : null,
            ]));
            if ($cols !== []) {
                $table->dropColumn($cols);
            }
        });
    }
};
