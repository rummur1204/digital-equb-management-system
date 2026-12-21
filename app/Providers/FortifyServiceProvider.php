<?php

namespace App\Providers;

use App\Actions\Fortify\CreateNewUser;
use App\Actions\Fortify\ResetUserPassword;
use App\Enums\UserStatus;
use App\Models\User;
use App\Services\AuditService;
use Illuminate\Auth\Events\Login;
use Illuminate\Cache\RateLimiting\Limit;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Event;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\RateLimiter;
use Illuminate\Support\ServiceProvider;
use Illuminate\Support\Str;
use Illuminate\Validation\Rules\Password;
use Inertia\Inertia;
use Laravel\Fortify\Features;
use Laravel\Fortify\Fortify;

class FortifyServiceProvider extends ServiceProvider
{
    /**
     * Register any application services.
     */
    public function register(): void
    {
        //
    }

    /**
     * Bootstrap any application services.
     */
    public function boot(): void
    {
        $this->configureActions();
        $this->configureViews();
        $this->configureRateLimiting();

        Event::listen(function (Login $event) {
            if (! $event->user instanceof User) {
                return;
            }

            $event->user->forceFill(['last_login_at' => now()])->save();

            app(AuditService::class)->log('auth.login', $event->user);
        });
    }

    /**
     * Configure Fortify actions.
     */
    private function configureActions(): void
    {
        Fortify::resetUserPasswordsUsing(ResetUserPassword::class);

        // Public self-registration: visitors create their own member account.
        Fortify::createUsersUsing(CreateNewUser::class);

        // Reject credentials for accounts that are not active so a deactivated
        // or suspended user cannot establish a session at all.
        // Supports both email and Ethiopian phone number (+251 + 9 digits) login.
        Fortify::authenticateUsing(function (Request $request) {
            $rawIdentifier = $request->input('phone_digits')
                ? '+251'.$request->input('phone_digits')
                : $request->input(Fortify::username());

            if (! is_string($rawIdentifier) || trim($rawIdentifier) === '') {
                return null;
            }

            $identifier = trim($rawIdentifier);
            $isEmail = str_contains($identifier, '@');

            if ($isEmail) {
                $lookupEmail = config('fortify.lowercase_usernames')
                    ? Str::lower($identifier)
                    : $identifier;

                $users = User::query()
                    ->where('email', $lookupEmail)
                    ->where('status', UserStatus::Active)
                    ->get();
            } else {
                $normalizedPhone = User::normalizePhone($identifier);
                if (! $normalizedPhone) {
                    return null;
                }

                $users = User::query()
                    ->where('phone_normalized', $normalizedPhone)
                    ->where('status', UserStatus::Active)
                    ->get();
            }

            foreach ($users as $user) {
                if (Hash::check($request->input('password'), $user->password)) {
                    return $user;
                }
            }

            return null;
        });
    }

    /**
     * Configure Fortify views.
     */
    private function configureViews(): void
    {
        Fortify::loginView(fn (Request $request) => Inertia::render('auth', [
            'view' => 'login',
            'canResetPassword' => Features::enabled(Features::resetPasswords()),
            'status' => $request->session()->get('status'),
        ]));

        Fortify::registerView(fn (Request $request) => Inertia::render('auth', [
            'view' => 'register',
            'passwordRules' => Password::defaults()->toPasswordRulesString(),
            'status' => $request->session()->get('status'),
        ]));

        Fortify::resetPasswordView(fn (Request $request) => Inertia::render('auth', [
            'view' => 'reset-password',
            'email' => $request->email,
            'token' => $request->route('token'),
            'passwordRules' => Password::defaults()->toPasswordRulesString(),
        ]));

        Fortify::requestPasswordResetLinkView(fn (Request $request) => Inertia::render('auth', [
            'view' => 'forgot-password',
            'status' => $request->session()->get('status'),
        ]));

        /* @chisel-email-verification */
        Fortify::verifyEmailView(fn (Request $request) => Inertia::render('auth', [
            'view' => 'verify-email',
            'status' => $request->session()->get('status'),
        ]));
        /* @end-chisel-email-verification */

        /* @chisel-password-confirmation */
        Fortify::confirmPasswordView(fn () => Inertia::render('auth', [
            'view' => 'confirm-password',
        ]));
        /* @end-chisel-password-confirmation */
    }

    /**
     * Configure rate limiting.
     */
    private function configureRateLimiting(): void
    {
        RateLimiter::for('login', function (Request $request) {
            $throttleKey = Str::transliterate(Str::lower($request->input(Fortify::username())).'|'.$request->ip());

            return Limit::perMinute(5)->by($throttleKey);
        });

        /* @chisel-passkeys */
        RateLimiter::for('passkeys', function (Request $request) {
            return Limit::perMinute(10)->by(
                ($request->input('credential.id') ?: $request->session()->getId()).'|'.$request->ip(),
            );
        });
        /* @end-chisel-passkeys */
    }
}
