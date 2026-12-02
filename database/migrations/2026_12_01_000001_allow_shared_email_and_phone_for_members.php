<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    /**
     * Allow multiple members to register and share the same email address
     * and phone number.
     */
    public function up(): void
    {
        match (DB::getDriverName()) {
            'mysql', 'mariadb' => $this->dropUniqueEmailForMysql(),
            'sqlite' => $this->dropUniqueEmailForSqlite(),
            default => throw new RuntimeException('Shared email migration is not supported on this database driver.'),
        };

        Schema::table('users', function (Blueprint $table): void {
            $table->index('email');
            $table->dropUnique(['phone_normalized']);
            $table->index('phone_normalized');
        });

        Schema::table('member_profiles', function (Blueprint $table): void {
            $table->dropUnique(['phone_normalized']);
            $table->index('phone_normalized');
        });
    }

    public function down(): void
    {
        Schema::table('member_profiles', function (Blueprint $table): void {
            $table->dropIndex(['phone_normalized']);
            $table->unique('phone_normalized');
        });

        Schema::table('users', function (Blueprint $table): void {
            $table->dropIndex(['phone_normalized']);
            $table->unique('phone_normalized');
            $table->dropIndex(['email']);
        });

        match (DB::getDriverName()) {
            'mysql', 'mariadb' => $this->restorePartialUniqueEmailForMysql(),
            'sqlite' => $this->restorePartialUniqueEmailForSqlite(),
            default => throw new RuntimeException('Shared email migration is not supported on this database driver.'),
        };
    }

    private function dropUniqueEmailForMysql(): void
    {
        DB::statement('DROP INDEX `users_active_email_unique` ON `users`');
        DB::statement('ALTER TABLE `users` DROP COLUMN `active_email`');
    }

    private function dropUniqueEmailForSqlite(): void
    {
        DB::statement('DROP INDEX IF EXISTS `users_active_email_unique`');
    }

    private function restorePartialUniqueEmailForMysql(): void
    {
        DB::statement(
            'ALTER TABLE `users` ADD `active_email` VARCHAR(255) '
            .'GENERATED ALWAYS AS (CASE WHEN `deleted_at` IS NULL THEN `email` ELSE NULL END) STORED'
        );
        DB::statement('CREATE UNIQUE INDEX `users_active_email_unique` ON `users` (`active_email`)');
    }

    private function restorePartialUniqueEmailForSqlite(): void
    {
        DB::statement(
            'CREATE UNIQUE INDEX `users_active_email_unique` ON `users` (`email`) '
            .'WHERE `deleted_at` IS NULL'
        );
    }
};
