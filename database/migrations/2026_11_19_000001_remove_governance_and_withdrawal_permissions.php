<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;
use Spatie\Permission\PermissionRegistrar;

return new class extends Migration
{
    /**
     * Permissions belonging to the retired governance and withdrawal features.
     *
     * @var array<int, string>
     */
    private const RETIRED_PERMISSIONS = [
        'governance.view',
        'governance.create',
        'governance.vote',
        'withdrawals.request',
        'withdrawals.approve',
    ];

    public function up(): void
    {
        $permissionsTable = config('permission.table_names.permissions', 'permissions');
        $roleHasPermissionsTable = config('permission.table_names.role_has_permissions', 'role_has_permissions');
        $modelHasPermissionsTable = config('permission.table_names.model_has_permissions', 'model_has_permissions');

        if (! Schema::hasTable($permissionsTable)) {
            return;
        }

        $permissionIds = DB::table($permissionsTable)
            ->whereIn('name', self::RETIRED_PERMISSIONS)
            ->pluck('id');

        if ($permissionIds->isNotEmpty()) {
            if (Schema::hasTable($roleHasPermissionsTable)) {
                DB::table($roleHasPermissionsTable)
                    ->whereIn('permission_id', $permissionIds)
                    ->delete();
            }

            if (Schema::hasTable($modelHasPermissionsTable)) {
                DB::table($modelHasPermissionsTable)
                    ->whereIn('permission_id', $permissionIds)
                    ->delete();
            }

            DB::table($permissionsTable)
                ->whereIn('id', $permissionIds)
                ->delete();
        }

        app(PermissionRegistrar::class)->forgetCachedPermissions();
    }

    public function down(): void
    {
        // Deliberately not restored: these permissions belonged to features
        // that were removed from the product.
    }
};
