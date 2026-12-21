import { Head } from '@inertiajs/react';
import {
    CtaBanner,
    FaqSection,
    MemberColorSection,
    PublicPageHero,
    ServicesSection,
} from '@/components/public/site-sections';
import { useTranslation } from '@/hooks/use-translation';

export default function ServicesPage() {
    const { t } = useTranslation();

    return (
        <>
            <Head title={t('website.servicesPageTitle')} />

            <PublicPageHero
                eyebrow={t('website.servicesEyebrow')}
                title={t('website.servicesTitle')}
                subtitle={t('website.servicesSubtitle')}
            />

            <ServicesSection />
            <MemberColorSection />
            <FaqSection />
            <CtaBanner />
        </>
    );
}
