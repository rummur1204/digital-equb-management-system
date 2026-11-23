<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    /**
     * Only active accounts need a unique email. Archived rows remain for
     * audit and financial history, so they must not reserve the address.
     */
    public function up(): void
    {
        match (DB::getDriverName()) {
            'mysql', 'mariadb' => $this->usePartialUniqueIndexForMysql(),
            'sqlite' => $this->usePartialUniqueIndexForSqlite(),
            default => throw new RuntimeException('Archived email reuse is not supported on this database driver.'),
        };
    }

    public function down(): void
    {
        $this->ensureNoDuplicateEmails();

        match (DB::getDriverName()) {
            'mysql', 'mariadb' => $this->restoreFullUniqueIndexForMysql(),
            'sqlite' => $this->restoreFullUniqueIndexForSqlite(),
            default => throw new RuntimeException('Archived email reuse is not supported on this database driver.'),
        };
    }

    private function usePartialUniqueIndexForMysql(): void
    {
        Schema::table('users', function (Blueprint $table): void {
            $table->dropUnique(['email']);
        });

        DB::statement(
            'ALTER TABLE `users` ADD `active_email` VARCHAR(255) '
            .'GENERATED ALWAYS AS (CASE WHEN `deleted_at` IS NULL THEN `email` ELSE NULL END) STORED'
        );
        DB::statement('CREATE UNIQUE INDEX `users_active_email_unique` ON `users` (`active_email`)');
    }

    private function usePartialUniqueIndexForSqlite(): void
    {
        Schema::table('users', function (Blueprint $table): void {
            $table->dropUnique(['email']);
        });

        DB::statement(
            'CREATE UNIQUE INDEX `users_active_email_unique` ON `users` (`email`) '
            .'WHERE `deleted_at` IS NULL'
        );
    }

    private function restoreFullUniqueIndexForMysql(): void
    {
        DB::statement('DROP INDEX `users_active_email_unique` ON `users`');
        DB::statement('ALTER TABLE `users` DROP COLUMN `active_email`');

        Schema::table('users', function (Blueprint $table): void {
            $table->unique(['email']);
        });
    }

    private function restoreFullUniqueIndexForSqlite(): void
    {
        DB::statement('DROP INDEX `users_active_email_unique`');

        Schema::table('users', function (Blueprint $table): void {
            $table->unique(['email']);
        });
    }

    private function ensureNoDuplicateEmails(): void
    {
        $duplicate = DB::table('users')
            ->select('email')
            ->groupBy('email')
            ->havingRaw('COUNT(*) > 1')
            ->first();

        if ($duplicate !== null) {
            throw new RuntimeException(
                'Cannot restore the full email unique index while active and archived accounts share an email.'
            );
        }
    }
};
