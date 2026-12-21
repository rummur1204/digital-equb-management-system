import { Head } from '@inertiajs/react';
import {
    CtaBanner,
    FaqSection,
    HowToStartSection,
    MemberColorSection,
    OnboardingChecklistSection,
    PublicPageHero,
} from '@/components/public/site-sections';
import { useTranslation } from '@/hooks/use-translation';

export default function HowToStartPage() {
    const { t } = useTranslation();

    return (
        <>
            <Head title={t('website.howToStartPageTitle')} />

            <PublicPageHero
                eyebrow={t('website.howEyebrow')}
                title={t('website.howTitle')}
                subtitle={t('website.howSubtitle')}
            />

            <HowToStartSection />
            <OnboardingChecklistSection />
            <MemberColorSection />
            <FaqSection />
            <CtaBanner />
        </>
    );
}
