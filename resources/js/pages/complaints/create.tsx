import { Head, Link, setLayoutProps, useForm } from '@inertiajs/react';
import { Send } from 'lucide-react';
import type { FormEvent } from 'react';
import InputError from '@/components/input-error';
import { PageContainer } from '@/components/page-container';
import { PageHeader } from '@/components/page-header';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { useTranslation } from '@/hooks/use-translation';

type Option = { value: string; label: string };

type Props = {
    groups: Array<{ id: number; name: string }>;
    categories: Option[];
    priorities: Option[];
};

const textareaClass =
    'flex min-h-36 w-full rounded-md border border-input bg-background px-3 py-2 text-sm shadow-xs outline-none placeholder:text-muted-foreground focus-visible:ring-[3px] focus-visible:ring-ring/50';
const selectClass =
    'h-9 w-full rounded-md border border-input bg-background px-3 text-sm shadow-xs outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50';

export default function CreateComplaint({
    groups,
    categories,
    priorities,
}: Props) {
    const { t } = useTranslation();
    const form = useForm({
        equb_group_id: '',
        subject: '',
        category: categories[0]?.value ?? 'other',
        priority:
            priorities.find((option) => option.value === 'normal')?.value ??
            priorities[0]?.value ??
            'normal',
        description: '',
        evidence_reference: '',
    });

    setLayoutProps({
        breadcrumbs: [
            { title: t('nav.complaints'), href: '/complaints' },
            { title: t('modules.complaints.new'), href: '/complaints/create' },
        ],
    });

    const submit = (event: FormEvent) => {
        event.preventDefault();
        form.post('/complaints', { preserveScroll: true });
    };

    return (
        <>
            <Head title={t('modules.complaints.createTitle')} />

            <PageContainer>
                <PageHeader
                    title={t('modules.complaints.createTitle')}
                    description={t('modules.complaints.createDescription')}
                    backHref="/complaints"
                    backLabel={t('nav.complaints')}
                />

                <form
                    onSubmit={submit}
                    className="max-w-3xl space-y-5 rounded-2xl border border-border/70 bg-card p-5 shadow-xs"
                >
                    <div className="grid gap-2">
                        <Label htmlFor="subject">
                            {t('modules.complaints.subject')}
                        </Label>
                        <Input
                            id="subject"
                            value={form.data.subject}
                            onChange={(event) =>
                                form.setData('subject', event.target.value)
                            }
                            required
                        />
                        <InputError message={form.errors.subject} />
                    </div>

                    <div className="grid gap-4 sm:grid-cols-3">
                        <div className="space-y-2">
                            <Label htmlFor="equb_group_id">
                                {t('modules.complaints.group')}
                            </Label>
                            <select
                                id="equb_group_id"
                                className={selectClass}
                                value={form.data.equb_group_id}
                                onChange={(event) =>
                                    form.setData(
                                        'equb_group_id',
                                        event.target.value,
                                    )
                                }
                            >
                                <option value="">
                                    {t('modules.complaints.noGroup')}
                                </option>
                                {groups.map((group) => (
                                    <option key={group.id} value={group.id}>
                                        {group.name}
                                    </option>
                                ))}
                            </select>
                            <InputError message={form.errors.equb_group_id} />
                        </div>
                        <div className="space-y-2">
                            <Label htmlFor="category">
                                {t('modules.complaints.category')}
                            </Label>
                            <select
                                id="category"
                                className={selectClass}
                                value={form.data.category}
                                onChange={(event) =>
                                    form.setData('category', event.target.value)
                                }
                            >
                                {categories.map((option) => (
                                    <option
                                        key={option.value}
                                        value={option.value}
                                    >
                                        {option.label}
                                    </option>
                                ))}
                            </select>
                            <InputError message={form.errors.category} />
                        </div>
                        <div className="space-y-2">
                            <Label htmlFor="priority">
                                {t('modules.complaints.priority')}
                            </Label>
                            <select
                                id="priority"
                                className={selectClass}
                                value={form.data.priority}
                                onChange={(event) =>
                                    form.setData('priority', event.target.value)
                                }
                            >
                                {priorities.map((option) => (
                                    <option
                                        key={option.value}
                                        value={option.value}
                                    >
                                        {option.label}
                                    </option>
                                ))}
                            </select>
                            <InputError message={form.errors.priority} />
                        </div>
                    </div>

                    <div className="grid gap-2">
                        <Label htmlFor="description">
                            {t('modules.complaints.descriptionLabel')}
                        </Label>
                        <textarea
                            id="description"
                            className={textareaClass}
                            value={form.data.description}
                            onChange={(event) =>
                                form.setData('description', event.target.value)
                            }
                            required
                        />
                        <InputError message={form.errors.description} />
                    </div>

                    <div className="grid gap-2">
                        <Label htmlFor="evidence_reference">
                            {t('modules.complaints.evidence')}
                        </Label>
                        <Input
                            id="evidence_reference"
                            value={form.data.evidence_reference}
                            onChange={(event) =>
                                form.setData(
                                    'evidence_reference',
                                    event.target.value,
                                )
                            }
                            placeholder={t('modules.complaints.evidenceHint')}
                        />
                        <InputError message={form.errors.evidence_reference} />
                    </div>

                    <div className="flex items-center gap-2 border-t border-border/60 pt-4">
                        <Button
                            type="submit"
                            size="sm"
                            disabled={form.processing}
                            className="bg-brand-600 text-white hover:bg-brand-700"
                        >
                            <Send className="size-4" />
                            {t('common.submit')}
                        </Button>
                        <Button asChild variant="ghost" size="sm">
                            <Link href="/complaints">{t('common.cancel')}</Link>
                        </Button>
                    </div>
                </form>
            </PageContainer>
        </>
    );
}
