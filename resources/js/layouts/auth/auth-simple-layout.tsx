import AuthLogo from '@/components/auth-logo';
import type { AuthLayoutProps } from '@/types';

export default function AuthSimpleLayout({
    children,
    title,
    description,
}: AuthLayoutProps) {
    return (
        <div className="flex min-h-svh flex-col items-center justify-center bg-muted/30 px-4">
            <div className="w-full max-w-sm">
                <div className="rounded-2xl border border-border/70 bg-card px-8 pt-8 pb-8 text-card-foreground shadow-xl">
                    {/* Wordmark + title */}
                    <div className="mb-8 flex flex-col items-center gap-3">
                        <AuthLogo size="lg" />
                        <h1 className="text-center text-base leading-snug font-semibold text-foreground">
                            {title || 'Abren Enedeg Equb'}
                        </h1>
                        {description && (
                            <p className="text-center text-xs text-muted-foreground">
                                {description}
                            </p>
                        )}
                    </div>
                    {children}
                </div>
            </div>
            <footer className="mt-6 text-center text-xs text-muted-foreground">
                © {new Date().getFullYear()} Ethio Innovation Software
                Development PLC
            </footer>
        </div>
    );
}
