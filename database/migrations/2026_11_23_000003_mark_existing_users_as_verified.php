<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Support\Facades\DB;

return new class extends Migration
{
    /**
     * Temporary relief while email delivery is unavailable: existing accounts
     * no longer need to pass the verification screen to use the workspace.
     */
    public function up(): void
    {
        DB::table('users')
            ->whereNull('email_verified_at')
            ->update(['email_verified_at' => now()]);
    }

    /**
     * This one-time relaxation cannot be reversed safely because the original
     * verification timestamps for these accounts are no longer known.
     */
    public function down(): void
    {
        // Intentionally left blank.
    }
};
