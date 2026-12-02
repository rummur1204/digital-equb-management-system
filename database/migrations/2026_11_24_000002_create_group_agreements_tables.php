<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('equb_group_agreements', function (Blueprint $table) {
            $table->id();
            $table->foreignId('equb_group_id')->constrained('equb_groups')->cascadeOnDelete();
            $table->string('title', 150);
            $table->unsignedInteger('version');
            $table->longText('terms');
            $table->boolean('is_active')->default(false);
            $table->foreignId('published_by_user_id')->nullable()->constrained('users')->nullOnDelete();
            $table->timestamp('published_at')->nullable();
            $table->timestamps();

            $table->unique(['equb_group_id', 'version']);
            $table->index(['equb_group_id', 'is_active']);
        });

        Schema::create('equb_agreement_acceptances', function (Blueprint $table) {
            $table->id();
            $table->foreignId('equb_group_agreement_id')->constrained('equb_group_agreements')->cascadeOnDelete();
            $table->foreignId('member_profile_id')->constrained('member_profiles')->cascadeOnDelete();
            $table->foreignId('user_id')->nullable()->constrained('users')->nullOnDelete();
            $table->string('method', 24)->default('in_app');
            $table->timestamp('accepted_at')->useCurrent();

            $table->unique(['equb_group_agreement_id', 'member_profile_id'], 'agreement_acceptances_group_member_unique');
            $table->index(['member_profile_id', 'accepted_at']);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('equb_agreement_acceptances');
        Schema::dropIfExists('equb_group_agreements');
    }
};
