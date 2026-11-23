import { usePage } from '@inertiajs/react';
import { useState } from 'react';
import logoImage from '../../images/logo.png';

export default function AuthLogo({ size = 16 }: { size?: number }) {
    const [failed, setFailed] = useState(false);
    const { logo_url } = usePage().props as { logo_url?: string };
    const px = size * 4;

    return (
        <div
            className="flex shrink-0 items-center justify-center overflow-hidden rounded-2xl border border-border/70 bg-white p-2 shadow-xs"
            style={{ width: px * 1.4, height: px }}
        >
            {failed ? (
                <span className="text-xl font-bold text-brand-600">EMS</span>
            ) : (
                <img
                    src={logo_url || logoImage}
                    alt="Digital Equb"
                    className="h-full w-full object-contain"
                    onError={() => setFailed(true)}
                />
            )}
        </div>
    );
}
