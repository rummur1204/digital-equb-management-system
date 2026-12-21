import { CheckCircle2 } from 'lucide-react';
import InputError from '@/components/input-error';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { cn } from '@/lib/utils';

interface PhoneNumberInputProps {
    id: string;
    label: string;
    value: string;
    onChange: (digits: string) => void;
    error?: string;
    hint?: string;
    required?: boolean;
    autoFocus?: boolean;
    className?: string;
}

/**
 * Ethiopian phone number input with fixed +251 country code prefix
 * enforcing strictly 9 numeric digits (e.g. 911223344).
 */
export function PhoneNumberInput({
    id,
    label,
    value,
    onChange,
    error,
    hint,
    required = true,
    autoFocus = false,
    className,
}: PhoneNumberInputProps) {
    const digitsOnly = value.replace(/\D/g, '').slice(0, 9);
    const isComplete = digitsOnly.length === 9;

    return (
        <div className={cn('grid gap-1.5', className)}>
            <div className="flex items-center justify-between gap-2">
                <Label htmlFor={id}>{label}</Label>
                <span
                    className={cn(
                        'inline-flex items-center gap-1 text-[11px] font-medium tabular-nums',
                        isComplete
                            ? 'text-brand-600 dark:text-brand-400'
                            : 'text-muted-foreground',
                    )}
                >
                    {isComplete && <CheckCircle2 className="size-3" />}
                    {digitsOnly.length} / 9
                </span>
            </div>

            <div className="flex items-stretch">
                <span
                    aria-hidden="true"
                    className="inline-flex h-11 shrink-0 items-center rounded-l-lg border border-r-0 border-input bg-muted px-3 text-sm font-semibold text-charcoal select-none dark:text-foreground"
                >
                    +251
                </span>
                <Input
                    id={id}
                    type="tel"
                    inputMode="numeric"
                    pattern="\d{9}"
                    minLength={9}
                    maxLength={9}
                    required={required}
                    autoFocus={autoFocus}
                    autoComplete="tel-national"
                    placeholder="911223344"
                    value={digitsOnly}
                    onChange={(e) =>
                        onChange(e.target.value.replace(/\D/g, '').slice(0, 9))
                    }
                    aria-invalid={Boolean(error)}
                    className="h-11 rounded-l-none font-mono tracking-wider"
                />
            </div>

            {hint && !error && (
                <p className="text-xs text-muted-foreground">{hint}</p>
            )}
            <InputError message={error} />
        </div>
    );
}
