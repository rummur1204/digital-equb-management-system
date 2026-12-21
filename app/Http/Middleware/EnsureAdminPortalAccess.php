<?php

declare(strict_types=1);

namespace App\Http\Middleware;

use Closure;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\Response;

/**
 * Restrict all /admin routes to authenticated administrative/staff accounts.
 *
 * Unauthenticated visitors are sent to /admin/login (never the public website
 * login), and pure member accounts are blocked with 403 Forbidden.
 */
class EnsureAdminPortalAccess
{
    /**
     * @var array<int, string>
     */
    public const ADMIN_ROLES = [
        'super-admin',
        'admin',
        'organizer',
        'treasurer',
        'auditor',
    ];

    public function handle(Request $request, Closure $next): Response
    {
        $user = $request->user();

        if ($user === null) {
            return redirect()->guest(route('admin.login'));
        }

        if (! $user->hasAnyRole(self::ADMIN_ROLES)) {
            abort(403, 'Access to the admin portal is restricted to administrators and staff.');
        }

        return $next($request);
    }
}
