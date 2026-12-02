import { Head, setLayoutProps, useForm } from '@inertiajs/react';
import { Building2, LifeBuoy, Settings2 } from 'lucide-react';
import type { FormEvent } from 'react';
import InputError from '@/components/input-error';
import { PageContainer } from '@/components/page-container';
import { PageHeader } from '@/components/page-header';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
    Card,
    CardContent,
    CardDescription,
    CardHeader,
    CardTitle,
} from '@/components/ui/card';
import { Checkbox } from '@/components/ui/checkbox';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { useTranslation } from '@/hooks/use-translation';
import type { PlatformSetting } from '@/types/equb';

type Props = {
    settings: PlatformSetting[];
    canUpdate: boolean;
};

export default function AdminSettings({ settings, canUpdate }: Props) {
    const { t } = useTranslation();

    const setting = (key: string): PlatformSetting | undefined =>
        settings.find((item) => item.key === key);

    const form = useForm({
        name: setting('platform.name')?.value ?? '',
        support_email: setting('platform.support_email')?.value ?? '',
        help_url: setting('platform.help_url')?.value ?? '',
        default_currency: setting('platform.default_currency')?.value ?? 'ETB',
        group_creation: setting('platform.group_creation')?.value === '1',
    });

    setLayoutProps({
        breadcrumbs: [
            { title: t('nav.platformSettings'), href: '/admin/settings' },
        ],
    });

    const submit = (event: FormEvent) => {
        event.preventDefault();

        form.put('/admin/settings', {
            preserveScroll: true,
            onSuccess: () => form.setDefaults(),
        });
    };

    const publicBadge = (key: string) => (
        <Badge variant="outline" className="text-[10px] uppercase">
            {setting(key)?.is_public
                ? t('modules.settings.public')
                : t('modules.settings.internal')}
        </Badge>
    );

    return (
        <>
            <Head title={t('nav.platformSettings')} />

            <PageContainer>
                <PageHeader
                    title={t('modules.settings.title')}
                    description={t('modules.settings.description')}
                    icon={Settings2}
                />

                {settings.length === 0 ? (
                    <Card className="rounded-2xl border-border/70 shadow-xs">
                        <CardContent className="py-8 text-center text-sm text-muted-foreground">
                            {t('modules.settings.noSettings')}
                        </CardContent>
                    </Card>
                ) : (
                    <form
                        onSubmit={submit}
                        className="grid max-w-5xl gap-5 lg:grid-cols-2"
                    >
                        <Card className="h-fit rounded-2xl border-border/70 shadow-xs">
                            <CardHeader>
                                <CardTitle className="flex items-center gap-2 text-base">
                                    <Building2 className="size-4 text-brand-600" />
                                    {t('modules.settings.identity')}
                                </CardTitle>
                                <CardDescription>
                                    {t('modules.settings.passwordHint')}
                                </CardDescription>
                            </CardHeader>
                            <CardContent className="space-y-4">
                                <div className="space-y-2">
                                    <div className="flex items-center justify-between gap-2">
                                        <Label htmlFor="platform-name">
                                            {t('modules.settings.platformName')}
                                        </Label>
                                        {publicBadge('platform.name')}
                                    </div>
                                    <Input
                                        id="platform-name"
                                        value={form.data.name}
                                        onChange={(event) =>
                                            form.setData(
                                                'name',
                                                event.target.value,
                                            )
                                        }
                                        disabled={!canUpdate}
                                        required
                                    />
                                    <InputError message={form.errors.name} />
                                </div>

                                <div className="space-y-2">
                                    <div className="flex items-center justify-between gap-2">
                                        <Label htmlFor="support-email">
                                            {t('modules.settings.supportEmail')}
                                        </Label>
                                        {publicBadge('platform.support_email')}
                                    </div>
                                    <Input
                                        id="support-email"
                                        type="email"
                                        value={form.data.support_email}
                                        onChange={(event) =>
                                            form.setData(
                                                'support_email',
                                                event.target.value,
                                            )
                                        }
                                        disabled={!canUpdate}
                                        required
                                    />
                                    <InputError
                                        message={form.errors.support_email}
                                    />
                                </div>

                                <div className="space-y-2">
                                    <div className="flex items-center justify-between gap-2">
                                        <Label htmlFor="help-url">
                                            {t('modules.settings.helpUrl')}
                                        </Label>
                                        {publicBadge('platform.help_url')}
                                    </div>
                                    <Input
                                        id="help-url"
                                        type="url"
                                        value={form.data.help_url}
                                        onChange={(event) =>
                                            form.setData(
                                                'help_url',
                                                event.target.value,
                                            )
                                        }
                                        disabled={!canUpdate}
                                    />
                                    <InputError
                                        message={form.errors.help_url}
                                    />
                                </div>
                            </CardContent>
                        </Card>

                        <Card className="h-fit rounded-2xl border-border/70 shadow-xs">
                            <CardHeader>
                                <CardTitle className="flex items-center gap-2 text-base">
                                    <LifeBuoy className="size-4 text-brand-600" />
                                    {t('modules.settings.support')}
                                </CardTitle>
                                <CardDescription>
                                    {t('modules.settings.description')}
                                </CardDescription>
                            </CardHeader>
                            <CardContent className="space-y-4">
                                <div className="space-y-2">
                                    <div className="flex items-center justify-between gap-2">
                                        <Label htmlFor="default-currency">
                                            {t(
                                                'modules.settings.defaultCurrency',
                                            )}
                                        </Label>
                                        {publicBadge(
                                            'platform.default_currency',
                                        )}
                                    </div>
                                    <Input
                                        id="default-currency"
                                        value={form.data.default_currency}
                                        onChange={(event) =>
                                            form.setData(
                                                'default_currency',
                                                event.target.value,
                                            )
                                        }
                                        disabled={!canUpdate}
                                        maxLength={10}
                                        required
                                    />
                                    <InputError
                                        message={form.errors.default_currency}
                                    />
                                </div>

                                <div className="space-y-2">
                                    <div className="flex items-center justify-between gap-2">
                                        <Label htmlFor="group-creation">
                                            {t(
                                                'modules.settings.allowGroupCreation',
                                            )}
                                        </Label>
                                        {publicBadge('platform.group_creation')}
                                    </div>
                                    <div className="flex h-9 items-center">
                                        <Checkbox
                                            id="group-creation"
                                            checked={form.data.group_creation}
                                            onCheckedChange={(checked) =>
                                                form.setData(
                                                    'group_creation',
                                                    checked === true,
                                                )
                                            }
                                            disabled={!canUpdate}
                                        />
                                    </div>
                                    <InputError
                                        message={form.errors.group_creation}
                                    />
                                </div>

                                <div className="border-t border-border/60 pt-4">
                                    <Button
                                        type="submit"
                                        size="sm"
                                        disabled={!canUpdate || form.processing}
                                        className="bg-brand-600 text-white hover:bg-brand-700"
                                    >
                                        {t('common.save')}
                                    </Button>
                                    {!canUpdate && (
                                        <p className="mt-3 text-xs text-muted-foreground">
                                            {t('modules.settings.passwordHint')}
                                        </p>
                                    )}
                                </div>
                            </CardContent>
                        </Card>
                    </form>
                )}
            </PageContainer>
        </>
    );
}
