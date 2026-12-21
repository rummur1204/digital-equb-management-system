import { Head, Link, useForm } from '@inertiajs/react';
import {
    ArrowRight,
    LogIn,
    ShieldCheck,
    Sparkles,
    UserPlus,
} from 'lucide-react';
import { useEffect, useState } from 'react';
import type { FormEvent } from 'react';
import AppLogo from '@/components/app-logo';
import InputError from '@/components/input-error';
import PasswordInput from '@/components/password-input';
import { PhoneNumberInput } from '@/components/public/phone-number-input';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Spinner } from '@/components/ui/spinner';
import { useTranslation } from '@/hooks/use-translation';
import { cn } from '@/lib/utils';
import { home } from '@/routes';
import { index as groupsIndex } from '@/routes/groups';
import {
    login as joinEqubLogin,
    register as joinEqubRegister,
} from '@/routes/join-equb';
import type { EqubTypeOption } from '@/types/equb';

interface JoinEqubPageProps {
    status?: string;
    selectedType?: EqubTypeOption | null;
    defaultTab?: 'login' | 'register';
}

export default function JoinEqubPage({
    status,
    selectedType = null,
    defaultTab = 'login',
}: JoinEqubPageProps) {
    const { t } = useTranslation();
    const [tab, setTab] = useState<'login' | 'register'>(defaultTab);

    useEffect(() => {
        setTab(defaultTab);
    }, [defaultTab]);

    const loginForm = useForm({
        phone_digits: '',
        password: '',
        remember: false,
        equb_type: selectedType ?? '',
    });

    const registerForm = useForm({
        full_name: '',
        phone_digits: '',
        password: '',
        equb_type: selectedType ?? '',
    });

    useEffect(() => {
        const typeValue = selectedType ?? '';
        loginForm.setData('equb_type', typeValue);
        registerForm.setData('equb_type', typeValue);
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [selectedType]);

    const typeLabels: Record<EqubTypeOption, string> = {
        item: t('website.setupTypeItemTitle'),
        company: t('website.setupTypeCompanyTitle'),
        work_type: t('website.setupTypeWorkTitle'),
        custom: t('website.setupTypeCustomTitle'),
    };

    const handleLogin = (e: FormEvent) => {
        e.preventDefault();
        loginForm.post(joinEqubLogin.url(), {
            onFinish: () => loginForm.reset('password'),
        });
    };

    const handleRegister = (e: FormEvent) => {
        e.preventDefault();
        registerForm.post(joinEqubRegister.url(), {
            onFinish: () => registerForm.reset('password'),
        });
    };

    return (
        <>
            <Head title={t('website.joinEqubPageTitle')} />

            <section className="relative flex min-h-[calc(100svh-8rem)] items-center justify-center overflow-hidden bg-gradient-to-br from-[#f0fdfa] via-white to-[#fffbeb]/60 px-4 py-12 sm:px-6 dark:from-[#042f2e]/30 dark:via-background dark:to-background">
                <div
                    aria-hidden="true"
                    className="pointer-events-none absolute -top-24 right-1/4 size-96 rounded-full bg-teal-400/15 blur-3xl"
                />
                <div
                    aria-hidden="true"
                    className="pointer-events-none absolute -bottom-24 left-1/4 size-80 rounded-full bg-amber-300/15 blur-3xl"
                />

                <div className="relative w-full max-w-md">
                    <div className="overflow-hidden rounded-3xl border border-border/80 bg-white shadow-2xl shadow-teal-950/10 dark:bg-card">
                        {/* Gradient Header Banner */}
                        <div className="bg-gradient-to-r from-[#042f2e] via-[#0f766e] to-[#0b4f4a] px-6 py-6 text-white">
                            <div className="flex items-center justify-between gap-3">
                                <Link
                                    href={home()}
                                    className="inline-flex items-center rounded-lg bg-white px-2.5 py-1 shadow-xs"
                                >
                                    <AppLogo />
                                </Link>
                                {selectedType && (
                                    <span className="inline-flex items-center gap-1 rounded-full bg-white/15 px-3 py-1 text-[11px] font-semibold text-teal-100 backdrop-blur-sm">
                                        <Sparkles className="size-3 text-amber-300" />
                                        {typeLabels[selectedType]}
                                    </span>
                                )}
                            </div>
                            <h1 className="mt-4 text-xl font-bold tracking-tight">
                                {t('website.joinEqubAction')}
                            </h1>
                            <p className="mt-1 text-xs text-teal-100/90">
                                {tab === 'login'
                                    ? t('website.joinEqubSignInTab')
                                    : t('website.joinEqubRegisterTab')}
                            </p>
                        </div>

                        <div className="p-6">
                            {/* Segmented Toggle */}
                            <div className="mb-6 grid grid-cols-2 rounded-2xl bg-muted/70 p-1">
                                <button
                                    type="button"
                                    onClick={() => setTab('login')}
                                    className={cn(
                                        'flex items-center justify-center gap-2 rounded-xl py-2.5 text-xs font-semibold transition-all sm:text-sm',
                                        tab === 'login'
                                            ? 'bg-white text-brand-700 shadow-sm dark:bg-card dark:text-brand-300'
                                            : 'text-muted-foreground hover:text-foreground',
                                    )}
                                >
                                    <LogIn className="size-4" />
                                    <span>{t('website.joinEqubSignInTab')}</span>
                                </button>
                                <button
                                    type="button"
                                    onClick={() => setTab('register')}
                                    className={cn(
                                        'flex items-center justify-center gap-2 rounded-xl py-2.5 text-xs font-semibold transition-all sm:text-sm',
                                        tab === 'register'
                                            ? 'bg-white text-brand-700 shadow-sm dark:bg-card dark:text-brand-300'
                                            : 'text-muted-foreground hover:text-foreground',
                                    )}
                                >
                                    <UserPlus className="size-4" />
                                    <span>
                                        {t('website.joinEqubRegisterTab')}
                                    </span>
                                </button>
                            </div>

                            {status && (
                                <div
                                    role="status"
                                    className="mb-4 rounded-xl border border-brand-200 bg-brand-50 px-3.5 py-2.5 text-xs text-brand-800 dark:border-brand-500/30 dark:bg-brand-950/30 dark:text-brand-200"
                                >
                                    {status}
                                </div>
                            )}

                            {tab === 'login' ? (
                                <form
                                    onSubmit={handleLogin}
                                    className="space-y-4"
                                >
                                    <PhoneNumberInput
                                        id="join-login-phone"
                                        label={t('website.joinEqubPhoneLabel')}
                                        value={loginForm.data.phone_digits}
                                        onChange={(digits) =>
                                            loginForm.setData(
                                                'phone_digits',
                                                digits,
                                            )
                                        }
                                        error={loginForm.errors.phone_digits}
                                        autoFocus
                                    />

                                    <div className="grid gap-1.5">
                                        <Label htmlFor="join-login-password">
                                            {t('website.joinEqubPasswordLabel')}
                                        </Label>
                                        <PasswordInput
                                            id="join-login-password"
                                            name="password"
                                            required
                                            autoComplete="current-password"
                                            placeholder="••••••••"
                                            value={loginForm.data.password}
                                            onChange={(e) =>
                                                loginForm.setData(
                                                    'password',
                                                    e.target.value,
                                                )
                                            }
                                            className="h-11"
                                        />
                                        <InputError
                                            message={loginForm.errors.password}
                                        />
                                    </div>

                                    <div className="flex items-center justify-between">
                                        <div className="flex items-center gap-2">
                                            <Checkbox
                                                id="join-remember"
                                                checked={
                                                    loginForm.data.remember
                                                }
                                                onCheckedChange={(checked) =>
                                                    loginForm.setData(
                                                        'remember',
                                                        Boolean(checked),
                                                    )
                                                }
                                            />
                                            <Label
                                                htmlFor="join-remember"
                                                className="cursor-pointer text-xs font-normal"
                                            >
                                                {t(
                                                    'website.joinEqubRememberMe',
                                                )}
                                            </Label>
                                        </div>
                                        <span className="inline-flex items-center gap-1 text-[11px] font-medium text-muted-foreground">
                                            <ShieldCheck className="size-3.5 text-brand-600 dark:text-brand-400" />
                                            +251
                                        </span>
                                    </div>

                                    <Button
                                        type="submit"
                                        size="lg"
                                        disabled={loginForm.processing}
                                        className="h-11 w-full rounded-xl bg-gradient-to-r from-brand-600 to-teal-700 text-sm font-semibold text-white shadow-md shadow-brand-700/20 hover:from-brand-700 hover:to-teal-800"
                                    >
                                        {loginForm.processing ? (
                                            <Spinner className="mr-2" />
                                        ) : (
                                            <LogIn className="mr-2 size-4" />
                                        )}
                                        {t('website.joinEqubSignInButton')}
                                    </Button>

                                    <p className="pt-1 text-center text-xs text-muted-foreground">
                                        {t('website.joinEqubNoAccountPrompt')}{' '}
                                        <button
                                            type="button"
                                            onClick={() => setTab('register')}
                                            className="font-semibold text-brand-600 hover:underline dark:text-brand-400"
                                        >
                                            {t('website.joinEqubRegisterTab')}
                                        </button>
                                    </p>
                                </form>
                            ) : (
                                <form
                                    onSubmit={handleRegister}
                                    className="space-y-4"
                                >
                                    <div className="grid gap-1.5">
                                        <Label htmlFor="join-reg-name">
                                            {t('website.joinEqubFullNameLabel')}
                                        </Label>
                                        <Input
                                            id="join-reg-name"
                                            type="text"
                                            required
                                            autoFocus
                                            autoComplete="name"
                                            placeholder={t(
                                                'website.joinEqubFullNamePlaceholder',
                                            )}
                                            value={registerForm.data.full_name}
                                            onChange={(e) =>
                                                registerForm.setData(
                                                    'full_name',
                                                    e.target.value,
                                                )
                                            }
                                            className="h-11"
                                        />
                                        <InputError
                                            message={
                                                registerForm.errors.full_name
                                            }
                                        />
                                    </div>

                                    <PhoneNumberInput
                                        id="join-reg-phone"
                                        label={t('website.joinEqubPhoneLabel')}
                                        value={registerForm.data.phone_digits}
                                        onChange={(digits) =>
                                            registerForm.setData(
                                                'phone_digits',
                                                digits,
                                            )
                                        }
                                        hint={t('website.joinEqubPhoneHint')}
                                        error={registerForm.errors.phone_digits}
                                    />

                                    <div className="grid gap-1.5">
                                        <Label htmlFor="join-reg-password">
                                            {t(
                                                'website.joinEqubCreatePasswordLabel',
                                            )}
                                        </Label>
                                        <PasswordInput
                                            id="join-reg-password"
                                            name="password"
                                            required
                                            minLength={8}
                                            autoComplete="new-password"
                                            placeholder={t(
                                                'website.joinEqubCreatePasswordPlaceholder',
                                            )}
                                            value={registerForm.data.password}
                                            onChange={(e) =>
                                                registerForm.setData(
                                                    'password',
                                                    e.target.value,
                                                )
                                            }
                                            className="h-11"
                                        />
                                        <InputError
                                            message={
                                                registerForm.errors.password
                                            }
                                        />
                                    </div>

                                    <Button
                                        type="submit"
                                        size="lg"
                                        disabled={registerForm.processing}
                                        className="h-11 w-full rounded-xl bg-gradient-to-r from-brand-600 to-teal-700 text-sm font-semibold text-white shadow-md shadow-brand-700/20 hover:from-brand-700 hover:to-teal-800"
                                    >
                                        {registerForm.processing ? (
                                            <Spinner className="mr-2" />
                                        ) : (
                                            <ArrowRight className="mr-2 size-4" />
                                        )}
                                        {t('website.joinEqubRegisterButton')}
                                    </Button>

                                    <p className="pt-1 text-center text-xs text-muted-foreground">
                                        {t('website.joinEqubHasAccountPrompt')}{' '}
                                        <button
                                            type="button"
                                            onClick={() => setTab('login')}
                                            className="font-semibold text-brand-600 hover:underline dark:text-brand-400"
                                        >
                                            {t('website.joinEqubSignInTab')}
                                        </button>
                                    </p>
                                </form>
                            )}
                        </div>
                    </div>

                    <div className="mt-5 text-center">
                        <Link
                            href={groupsIndex()}
                            className="text-xs font-medium text-muted-foreground hover:text-foreground hover:underline"
                        >
                            {t('website.groupsViewAll')}
                        </Link>
                    </div>
                </div>
            </section>
        </>
    );
}
