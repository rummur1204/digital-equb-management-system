<?php

declare(strict_types=1);

namespace App\Http\Controllers\Admin;

use App\Enums\UserStatus;
use App\Http\Controllers\Controller;
use App\Http\Middleware\EnsureAdminPortalAccess;
use App\Models\User;
use App\Services\AuditService;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Str;
use Illuminate\Validation\ValidationException;
use Inertia\Inertia;
use Inertia\Response;

class AdminAuthController extends Controller
{
    public function __construct(
        private readonly AuditService $auditService,
    ) {}

    public function showLogin(Request $request): Response|RedirectResponse
    {
        $user = $request->user();

        if ($user !== null && $user->hasAnyRole(EnsureAdminPortalAccess::ADMIN_ROLES)) {
            return redirect()->route('admin.dashboard');
        }

        return Inertia::render('admin/login', [
            'status' => $request->session()->get('status'),
        ]);
    }

    public function login(Request $request): RedirectResponse
    {
        $validated = $request->validate([
            'identifier' => ['required', 'string', 'max:255'],
            'password' => ['required', 'string'],
            'remember' => ['nullable', 'boolean'],
        ]);

        $identifier = trim($validated['identifier']);
        $isEmail = str_contains($identifier, '@');

        if ($isEmail) {
            $users = User::query()
                ->where('email', Str::lower($identifier))
                ->where('status', UserStatus::Active)
                ->get();
        } else {
            $normalizedPhone = User::normalizePhone($identifier);
            if (! $normalizedPhone) {
                throw ValidationException::withMessages([
                    'identifier' => 'Enter a valid admin email or phone number.',
                ]);
            }

            $users = User::query()
                ->where('phone_normalized', $normalizedPhone)
                ->where('status', UserStatus::Active)
                ->get();
        }

        $matchedUser = $users->first(
            fn (User $candidate): bool => Hash::check($validated['password'], $candidate->password),
        );

        if (! $matchedUser) {
            throw ValidationException::withMessages([
                'identifier' => 'The provided credentials do not match an active admin account.',
            ]);
        }

        if (! $matchedUser->hasAnyRole(EnsureAdminPortalAccess::ADMIN_ROLES)) {
            throw ValidationException::withMessages([
                'identifier' => 'This portal is restricted to system administrators and staff.',
            ]);
        }

        Auth::login($matchedUser, (bool) ($validated['remember'] ?? false));
        $request->session()->regenerate();

        $matchedUser->forceFill(['last_login_at' => now()])->save();
        $this->auditService->log('auth.admin_login', $matchedUser);

        return redirect()->intended(route('admin.dashboard'));
    }

    public function logout(Request $request): RedirectResponse
    {
        Auth::guard('web')->logout();

        $request->session()->invalidate();
        $request->session()->regenerateToken();

        return redirect()->route('admin.login');
    }
}
