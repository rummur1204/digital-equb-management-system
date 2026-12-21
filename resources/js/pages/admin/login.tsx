import { Head, setLayoutProps, useForm } from '@inertiajs/react';
import { Lock, Shield, UserCheck } from 'lucide-react';
import type { FormEvent } from 'react';
import InputError from '@/components/input-error';
import PasswordInput from '@/components/password-input';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Spinner } from '@/components/ui/spinner';

export default function AdminLoginPage({ status }: { status?: string }) {
    setLayoutProps({
        title: 'Admin Control Portal',
        description:
            'Sign in with an authorized administrator or staff account to manage the Equb system.',
        maxWidth: 'md',
    });

    const form = useForm({
        identifier: '',
        password: '',
        remember: false,
    });

    const handleSubmit = (e: FormEvent) => {
        e.preventDefault();
        form.post('/admin/login', {
            onFinish: () => form.reset('password'),
        });
    };

    return (
        <>
            <Head title="Admin Portal Sign In — Abren Enedeg Equb" />

            <div className="mb-5 flex items-center gap-2.5 rounded-xl border border-brand-600/20 bg-brand-50/70 px-3.5 py-2.5 text-xs font-medium text-brand-800 dark:border-brand-500/30 dark:bg-brand-950/30 dark:text-brand-200">
                <Shield className="size-4 shrink-0 text-brand-600 dark:text-brand-400" />
                <span>Restricted to system administrators and staff (/admin)</span>
            </div>

            {status && (
                <div
                    role="status"
                    className="mb-5 rounded-xl border border-border bg-muted px-3.5 py-3 text-sm text-foreground"
                >
                    {status}
                </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-4">
                <div className="grid gap-1.5">
                    <Label htmlFor="admin-identifier">
                        Admin Email or Phone
                    </Label>
                    <div className="relative">
                        <UserCheck className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" />
                        <Input
                            id="admin-identifier"
                            type="text"
                            required
                            autoFocus
                            autoComplete="username"
                            placeholder="admin@example.com or +251911..."
                            value={form.data.identifier}
                            onChange={(e) =>
                                form.setData('identifier', e.target.value)
                            }
                            className="h-11 pl-9"
                        />
                    </div>
                    <InputError message={form.errors.identifier} />
                </div>

                <div className="grid gap-1.5">
                    <Label htmlFor="admin-password">Password</Label>
                    <PasswordInput
                        id="admin-password"
                        name="password"
                        required
                        autoComplete="current-password"
                        placeholder="••••••••"
                        value={form.data.password}
                        onChange={(e) =>
                            form.setData('password', e.target.value)
                        }
                        className="h-11"
                    />
                    <InputError message={form.errors.password} />
                </div>

                <div className="flex items-center gap-2">
                    <Checkbox
                        id="admin-remember"
                        checked={form.data.remember}
                        onCheckedChange={(checked) =>
                            form.setData('remember', Boolean(checked))
                        }
                    />
                    <Label
                        htmlFor="admin-remember"
                        className="cursor-pointer text-sm font-normal"
                    >
                        Keep me signed in
                    </Label>
                </div>

                <Button
                    type="submit"
                    disabled={form.processing}
                    className="h-11 w-full rounded-xl bg-brand-600 text-sm font-semibold text-white hover:bg-brand-700"
                >
                    {form.processing ? (
                        <Spinner className="mr-2" />
                    ) : (
                        <Lock className="mr-2 size-4" />
                    )}
                    Sign in to Admin Portal
                </Button>
            </form>
        </>
    );
}
