import { Head, Link, setLayoutProps } from '@inertiajs/react';
import { MailCheck } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { useTranslation } from '@/hooks/use-translation';
import { dashboard } from '@/routes';

export default function VerifyEmail() {
    const { t } = useTranslation();

    setLayoutProps({
        title: t('auth.verifyEmailTitle'),
        description: t('auth.verifyEmailDescription'),
    });

    return (
        <>
            <Head title={t('auth.verifyEmailHeadTitle')} />

            <div className="mb-6 flex flex-col items-center gap-3 text-center">
                <div className="flex size-12 items-center justify-center rounded-2xl bg-brand-50 text-brand-700 ring-1 ring-brand-100 dark:bg-brand-500/10 dark:text-brand-300 dark:ring-brand-500/20">
                    <MailCheck className="size-6" />
                </div>
                <p className="text-sm text-muted-foreground">
                    {t('auth.verifyEmailInstructions')}
                </p>
            </div>

            <Button asChild className="h-11 w-full">
                <Link href={dashboard()}>{t('auth.goToDashboard')}</Link>
            </Button>
        </>
    );
}
