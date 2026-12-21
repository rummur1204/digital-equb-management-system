import { CheckCircle2, ScrollText, ShieldCheck } from 'lucide-react';
import { useEffect, useState } from 'react';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogHeader,
    DialogTitle,
} from '@/components/ui/dialog';
import { Label } from '@/components/ui/label';
import { Spinner } from '@/components/ui/spinner';
import { useTranslation } from '@/hooks/use-translation';
import type { EqubGroup } from '@/types/equb';

interface RulesAgreementModalProps {
    open: boolean;
    onOpenChange: (open: boolean) => void;
    group?: EqubGroup | null;
    targetLabel?: string;
    submitting?: boolean;
    onConfirm: () => void;
}

export function RulesAgreementModal({
    open,
    onOpenChange,
    group = null,
    targetLabel,
    submitting = false,
    onConfirm,
}: RulesAgreementModalProps) {
    const { t } = useTranslation();
    const [agreed, setAgreed] = useState(false);

    useEffect(() => {
        if (open) {
            setAgreed(false);
        }
    }, [open, group?.id]);

    const clauses = [
        {
            title: t('website.rulesClause1Title'),
            body: t('website.rulesClause1Body'),
        },
        {
            title: t('website.rulesClause2Title'),
            body: t('website.rulesClause2Body'),
        },
        {
            title: t('website.rulesClause3Title'),
            body: t('website.rulesClause3Body'),
        },
        {
            title: t('website.rulesClause4Title'),
            body: t('website.rulesClause4Body'),
        },
        {
            title: t('website.rulesClause5Title'),
            body: t('website.rulesClause5Body'),
        },
    ];

    const customTerms = group?.active_rule?.terms_and_conditions;

    return (
        <Dialog open={open} onOpenChange={onOpenChange}>
            <DialogContent className="overflow-hidden border-border/80 p-0 shadow-2xl sm:max-w-[540px]">
                <DialogHeader className="bg-gradient-to-r from-[#042f2e] via-[#0f766e] to-[#0b4f4a] px-6 py-5 text-left text-white">
                    <div className="flex items-center gap-2 text-xs font-semibold tracking-wider text-teal-200 uppercase">
                        <ScrollText className="size-4 text-amber-300" />
                        <span>{group?.name || targetLabel || 'Equb'}</span>
                    </div>
                    <DialogTitle className="mt-2 text-xl font-bold text-white">
                        {t('website.rulesModalTitle')}
                    </DialogTitle>
                    <DialogDescription className="text-xs text-teal-100/90">
                        {t('website.rulesModalSubtitle')}
                    </DialogDescription>
                </DialogHeader>

                <div className="space-y-4 p-6">
                    <div className="max-h-64 space-y-3 overflow-y-auto rounded-2xl border border-border bg-[#f6faf9] p-4 dark:bg-muted/30">
                        {customTerms && (
                            <div className="rounded-xl border border-brand-600/25 bg-white p-3.5 dark:bg-card">
                                <div className="flex items-center gap-1.5 text-xs font-bold text-brand-700 dark:text-brand-300">
                                    <ShieldCheck className="size-4" />
                                    <span>
                                        {t('website.rulesGroupTermsTitle')}
                                    </span>
                                </div>
                                <p className="mt-1.5 whitespace-pre-line text-xs leading-relaxed text-muted-foreground">
                                    {customTerms}
                                </p>
                            </div>
                        )}

                        {clauses.map((clause) => (
                            <div
                                key={clause.title}
                                className="rounded-xl border border-border/70 bg-white p-3.5 dark:bg-card"
                            >
                                <div className="text-xs font-bold text-charcoal dark:text-foreground">
                                    {clause.title}
                                </div>
                                <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
                                    {clause.body}
                                </p>
                            </div>
                        ))}
                    </div>

                    <div className="flex items-start gap-3 rounded-xl border border-border bg-white p-3.5 dark:bg-card">
                        <Checkbox
                            id="agree-equb-rules"
                            checked={agreed}
                            onCheckedChange={(checked) =>
                                setAgreed(Boolean(checked))
                            }
                            className="mt-0.5"
                        />
                        <Label
                            htmlFor="agree-equb-rules"
                            className="cursor-pointer text-xs leading-relaxed font-medium text-charcoal dark:text-foreground"
                        >
                            {t('website.rulesAgreeCheckbox')}
                        </Label>
                    </div>

                    <div className="flex flex-wrap items-center justify-end gap-2 border-t border-border pt-4">
                        <Button
                            type="button"
                            variant="outline"
                            onClick={() => onOpenChange(false)}
                            className="rounded-xl"
                        >
                            {t('common.cancel')}
                        </Button>
                        <Button
                            type="button"
                            disabled={!agreed || submitting}
                            onClick={onConfirm}
                            className="rounded-xl bg-gradient-to-r from-brand-600 to-teal-700 px-5 text-white shadow-sm hover:from-brand-700 hover:to-teal-800 disabled:opacity-50"
                        >
                            {submitting ? (
                                <Spinner className="mr-2" />
                            ) : (
                                <CheckCircle2 className="mr-2 size-4" />
                            )}
                            {t('website.rulesConfirmJoinButton')}
                        </Button>
                    </div>
                </div>
            </DialogContent>
        </Dialog>
    );
}
