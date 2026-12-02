<?php

declare(strict_types=1);

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        $driver = Schema::getConnection()->getDriverName();

        if ($driver === 'sqlite') {
            // SQLite cannot easily drop named unique constraints; tests use fresh in-memory DB.
            // Add attempt column; uniqueness is enforced at application/service layer in tests.
            Schema::table('lottery_draws', function (Blueprint $table): void {
                if (! Schema::hasColumn('lottery_draws', 'attempt')) {
                    $table->unsignedSmallInteger('attempt')->default(1)->after('payout_sequence');
                }
            });

            return;
        }

        Schema::table('lottery_draws', function (Blueprint $table): void {
            if (! Schema::hasColumn('lottery_draws', 'attempt')) {
                $table->unsignedSmallInteger('attempt')->default(1)->after('payout_sequence');
            }
        });

        try {
            DB::statement('ALTER TABLE lottery_draws DROP INDEX lottery_draws_cycle_sequence_unique');
        } catch (\Throwable) {
            // ignore if missing
        }

        Schema::table('lottery_draws', function (Blueprint $table): void {
            $table->unique(['equb_cycle_id', 'payout_sequence', 'attempt'], 'lottery_draws_cycle_sequence_attempt_unique');
        });
    }

    public function down(): void
    {
        $driver = Schema::getConnection()->getDriverName();
        if ($driver === 'sqlite') {
            if (Schema::hasColumn('lottery_draws', 'attempt')) {
                Schema::table('lottery_draws', function (Blueprint $table): void {
                    $table->dropColumn('attempt');
                });
            }

            return;
        }

        try {
            DB::statement('ALTER TABLE lottery_draws DROP INDEX lottery_draws_cycle_sequence_attempt_unique');
        } catch (\Throwable) {
        }

        Schema::table('lottery_draws', function (Blueprint $table): void {
            if (Schema::hasColumn('lottery_draws', 'attempt')) {
                $table->dropColumn('attempt');
            }
            $table->unique(['equb_cycle_id', 'payout_sequence'], 'lottery_draws_cycle_sequence_unique');
        });
    }
};
