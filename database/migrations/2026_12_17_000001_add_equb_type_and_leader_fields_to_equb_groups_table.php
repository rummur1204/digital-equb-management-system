<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('equb_groups', function (Blueprint $table): void {
            $table->string('equb_type', 50)->nullable()->after('category')->index();
            $table->string('equb_subtype', 120)->nullable()->after('equb_type');
            $table->unsignedInteger('duration_value')->nullable()->after('max_members');
            $table->string('duration_unit', 32)->nullable()->after('duration_value');
            $table->string('leader_name', 150)->nullable()->after('duration_unit');
            $table->string('leader_phone', 32)->nullable()->after('leader_name');
            $table->string('leader_phone_normalized', 32)->nullable()->after('leader_phone');
            $table->string('leader_title', 100)->nullable()->after('leader_phone_normalized');
            $table->string('leader_address', 255)->nullable()->after('leader_title');
            $table->string('leader_id_number', 100)->nullable()->after('leader_address');
        });
    }

    public function down(): void
    {
        Schema::table('equb_groups', function (Blueprint $table): void {
            $table->dropIndex(['equb_type']);
            $table->dropColumn([
                'equb_type',
                'equb_subtype',
                'duration_value',
                'duration_unit',
                'leader_name',
                'leader_phone',
                'leader_phone_normalized',
                'leader_title',
                'leader_address',
                'leader_id_number',
            ]);
        });
    }
};
