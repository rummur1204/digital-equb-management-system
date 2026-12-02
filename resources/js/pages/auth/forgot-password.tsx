import { Form, Head, setLayoutProps } from '@inertiajs/react';
import { CircleCheck, LoaderCircle } from 'lucide-react';
import InputError from '@/components/input-error';
import TextLink from '@/components/text-link';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { useTranslation } from '@/hooks/use-translation';
import { login } from '@/routes';
import { email } from '@/routes/password';

export default function ForgotPassword({ status }: { status?: string }) {
    const { t } = useTranslation();

    setLayoutProps({
        title: t('auth.forgotPasswordTitle'),
        description: t('auth.forgotPasswordDescription'),
    });

    return (
        <>
            <Head title={t('auth.forgotPasswordTitle')} />

            {status && (
                <div
                    role="status"
                    className="mb-5 flex items-start gap-2 rounded-xl border border-brand-200 bg-brand-50 px-3.5 py-3 text-sm text-brand-800 dark:border-brand-500/20 dark:bg-brand-500/10 dark:text-brand-300"
                >
                    <CircleCheck className="mt-0.5 size-4 shrink-0" />
                    {status}
                </div>
            )}

            <div className="space-y-6">
                <Form {...email.form()}>
                    {({ processing, errors }) => (
                        <>
                            <div className="grid gap-2">
                                <Label htmlFor="email">{t('auth.email')}</Label>
                                <Input
                                    id="email"
                                    type="email"
                                    name="email"
                                    autoComplete="off"
                                    autoFocus
                                    placeholder={t('auth.emailPlaceholder')}
                                    className="h-11"
                                    aria-invalid={Boolean(errors.email)}
                                />

                                <InputError message={errors.email} />
                            </div>

                            <div className="my-6 flex items-center justify-start">
                                <Button
                                    className="h-11 w-full"
                                    disabled={processing}
                                    data-test="email-password-reset-link-button"
                                >
                                    {processing && (
                                        <LoaderCircle className="h-4 w-4 animate-spin" />
                                    )}
                                    {t('auth.emailResetLink')}
                                </Button>
                            </div>
                        </>
                    )}
                </Form>

                <div className="space-x-1 text-center text-sm text-muted-foreground">
                    <span>{t('auth.orReturnTo')}</span>
                    <TextLink href={login()}>{t('auth.signIn')}</TextLink>
                </div>
            </div>
        </>
    );
}
