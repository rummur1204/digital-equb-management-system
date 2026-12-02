<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('equb_groups', function (Blueprint $table) {
            $table->text('status_reason')->nullable()->after('status');
            $table->string('suspended_from_status', 32)->nullable()->after('status_reason');
            $table->timestamp('status_changed_at')->nullable()->after('suspended_from_status');
            $table->timestamp('closed_at')->nullable()->after('status_changed_at');
            $table->json('settlement_snapshot')->nullable()->after('closed_at');
        });

        Schema::table('equb_group_rules', function (Blueprint $table) {
            $table->string('approval_status', 20)->default('active')->after('is_active');
            $table->foreignId('approved_by_user_id')->nullable()->after('approval_status')
                ->constrained('users')->nullOnDelete();
            $table->timestamp('activated_at')->nullable()->after('approved_by_user_id');
            $table->text('change_note')->nullable()->after('activated_at');
        });

        Schema::table('equb_memberships', function (Blueprint $table) {
            $table->text('status_reason')->nullable()->after('status');
            $table->timestamp('status_changed_at')->nullable()->after('status_reason');
        });
    }

    public function down(): void
    {
        Schema::table('equb_memberships', function (Blueprint $table) {
            $table->dropColumn(['status_reason', 'status_changed_at']);
        });

        Schema::table('equb_group_rules', function (Blueprint $table) {
            $table->dropConstrainedForeignId('approved_by_user_id');
            $table->dropColumn(['approval_status', 'activated_at', 'change_note']);
        });

        Schema::table('equb_groups', function (Blueprint $table) {
            $table->dropColumn([
                'status_reason',
                'suspended_from_status',
                'status_changed_at',
                'closed_at',
                'settlement_snapshot',
            ]);
        });
    }
};
