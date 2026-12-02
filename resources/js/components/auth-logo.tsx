import BrandWordmark from '@/components/brand-wordmark';

interface AuthLogoProps {
    size?: 'sm' | 'md' | 'lg';
    className?: string;
}

export default function AuthLogo({ size = 'lg', className }: AuthLogoProps) {
    return <BrandWordmark size={size} className={className} />;
}
