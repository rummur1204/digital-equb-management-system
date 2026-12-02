import { Form, Head, setLayoutProps } from '@inertiajs/react';
import type { ComponentProps, ReactNode } from 'react';
import InputError from '@/components/input-error';
import PasswordInput from '@/components/password-input';
import TextLink from '@/components/text-link';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Spinner } from '@/components/ui/spinner';
import { useTranslation } from '@/hooks/use-translation';
import { cn } from '@/lib/utils';
import { login } from '@/routes';
import { store } from '@/routes/register';

type Props = {
    passwordRules: string;
};

type FieldProps = Omit<ComponentProps<'input'>, 'id'> & {
    id: string;
    label: string;
    error?: string;
};

type SelectFieldProps = Omit<ComponentProps<'select'>, 'id'> & {
    id: string;
    label: string;
    error?: string;
    children: ReactNode;
};

const SELECT_CLASS =
    'border-input placeholder:text-muted-foreground selection:bg-primary selection:text-primary-foreground flex h-11 w-full min-w-0 rounded-lg border bg-background/50 px-3 py-2 text-sm shadow-xs transition-[color,box-shadow,border-color] outline-none disabled:pointer-events-none disabled:cursor-not-allowed disabled:opacity-50 focus-visible:border-ring focus-visible:ring-ring/50 focus-visible:ring-[3px] aria-invalid:border-destructive aria-invalid:ring-destructive/20 dark:aria-invalid:ring-destructive/40';

function Field({ id, label, error, className, ...props }: FieldProps) {
    return (
        <div className="grid gap-2">
            <Label htmlFor={id}>{label}</Label>
            <Input
                {...props}
                id={id}
                className={cn('h-11', className)}
                aria-invalid={Boolean(error)}
            />
            <InputError message={error} />
        </div>
    );
}

function SelectField({
    id,
    label,
    error,
    className,
    children,
    ...props
}: SelectFieldProps) {
    return (
        <div className="grid gap-2">
            <Label htmlFor={id}>{label}</Label>
            <select
                {...props}
                id={id}
                className={cn(SELECT_CLASS, className)}
                aria-invalid={Boolean(error)}
            >
                {children}
            </select>
            <InputError message={error} />
        </div>
    );
}

function SectionTitle({ children }: { children: ReactNode }) {
    return (
        <p className="mb-3 text-[11px] font-semibold tracking-[0.12em] text-muted-foreground uppercase">
            {children}
        </p>
    );
}

export default function Register({ passwordRules }: Props) {
    const { t } = useTranslation();

    setLayoutProps({
        title: t('auth.registerTitle'),
        description: t('auth.registerDescription'),
        maxWidth: '2xl',
    });

    const idTypeOptions = [
        { value: 'national_id', label: t('auth.idTypeNationalId') },
        { value: 'kebele_id', label: t('auth.idTypeKebeleId') },
        { value: 'passport', label: t('auth.idTypePassport') },
        { value: 'driver_license', label: t('auth.idTypeDriverLicense') },
    ];

    return (
        <>
            <Head title={t('auth.registerHeadTitle')} />
            <Form
                {...store.form()}
                resetOnSuccess={['password', 'password_confirmation']}
                disableWhileProcessing
                className="flex flex-col gap-6"
            >
                {({ processing, errors }) => (
                    <>
                        <div className="space-y-6">
                            <section>
                                <SectionTitle>
                                    {t('auth.personalDetails')}
                                </SectionTitle>
                                <div className="grid gap-4 sm:grid-cols-3">
                                    <Field
                                        id="first_name"
                                        label={t('auth.firstName')}
                                        name="first_name"
                                        type="text"
                                        required
                                        autoFocus
                                        autoComplete="given-name"
                                        placeholder={t('auth.firstName')}
                                        error={errors.first_name}
                                    />
                                    <Field
                                        id="middle_name"
                                        label={t('auth.middleName')}
                                        name="middle_name"
                                        type="text"
                                        required
                                        autoComplete="additional-name"
                                        placeholder={t(
                                            'auth.middleNamePlaceholder',
                                        )}
                                        error={errors.middle_name}
                                    />
                                    <Field
                                        id="last_name"
                                        label={t('auth.lastName')}
                                        name="last_name"
                                        type="text"
                                        required
                                        autoComplete="family-name"
                                        placeholder={t(
                                            'auth.lastNamePlaceholder',
                                        )}
                                        error={errors.last_name}
                                    />
                                </div>

                                <div className="mt-4 grid gap-4 sm:grid-cols-2">
                                    <Field
                                        id="email"
                                        label={t('auth.email')}
                                        name="email"
                                        type="email"
                                        required
                                        autoComplete="email"
                                        placeholder={t('auth.emailPlaceholder')}
                                        error={errors.email}
                                    />
                                    <Field
                                        id="phone"
                                        label={t('auth.phoneNumber')}
                                        name="phone"
                                        type="tel"
                                        required
                                        autoComplete="tel"
                                        placeholder={t('auth.phonePlaceholder')}
                                        error={errors.phone}
                                    />
                                    <Field
                                        id="alternative_phone"
                                        label={t('auth.alternativePhone')}
                                        name="alternative_phone"
                                        type="tel"
                                        placeholder={t('common.optional')}
                                        error={errors.alternative_phone}
                                    />
                                    <Field
                                        id="date_of_birth"
                                        label={t('auth.dateOfBirth')}
                                        name="date_of_birth"
                                        type="date"
                                        error={errors.date_of_birth}
                                    />
                                    <SelectField
                                        id="gender"
                                        label={t('auth.gender')}
                                        name="gender"
                                        error={errors.gender}
                                    >
                                        <option value="">
                                            {t('auth.genderPreferNotToSay')}
                                        </option>
                                        <option value="female">
                                            {t('auth.genderFemale')}
                                        </option>
                                        <option value="male">
                                            {t('auth.genderMale')}
                                        </option>
                                        <option value="other">
                                            {t('auth.genderOther')}
                                        </option>
                                    </SelectField>
                                    <Field
                                        id="occupation"
                                        label={t('auth.occupation')}
                                        name="occupation"
                                        type="text"
                                        placeholder={t('common.optional')}
                                        error={errors.occupation}
                                    />
                                </div>
                            </section>

                            <section>
                                <SectionTitle>
                                    {t('auth.addressSection')}
                                </SectionTitle>
                                <div className="grid gap-4 sm:grid-cols-2">
                                    <Field
                                        id="address_city"
                                        label={t('auth.city')}
                                        name="address_city"
                                        type="text"
                                        required
                                        defaultValue="Addis Ababa"
                                        error={errors.address_city}
                                    />
                                    <Field
                                        id="address_subcity"
                                        label={t('auth.subcity')}
                                        name="address_subcity"
                                        type="text"
                                        placeholder={t('common.optional')}
                                        error={errors.address_subcity}
                                    />
                                    <Field
                                        id="address_woreda"
                                        label={t('auth.woreda')}
                                        name="address_woreda"
                                        type="text"
                                        placeholder={t('common.optional')}
                                        error={errors.address_woreda}
                                    />
                                    <Field
                                        id="address_house_no"
                                        label={t('auth.houseNumber')}
                                        name="address_house_no"
                                        type="text"
                                        placeholder={t('common.optional')}
                                        error={errors.address_house_no}
                                    />
                                </div>
                            </section>

                            <section>
                                <SectionTitle>
                                    {t('auth.identificationSection')}
                                </SectionTitle>
                                <div className="grid gap-4 sm:grid-cols-3">
                                    <SelectField
                                        id="id_type"
                                        label={t('auth.idType')}
                                        name="id_type"
                                        required
                                        error={errors.id_type}
                                    >
                                        <option value="" disabled>
                                            {t('auth.selectIdType')}
                                        </option>
                                        {idTypeOptions.map((option) => (
                                            <option
                                                key={option.value}
                                                value={option.value}
                                            >
                                                {option.label}
                                            </option>
                                        ))}
                                    </SelectField>
                                    <Field
                                        id="id_number"
                                        label={t('auth.idNumber')}
                                        name="id_number"
                                        type="text"
                                        required
                                        error={errors.id_number}
                                    />
                                    <Field
                                        id="issuing_authority"
                                        label={t('auth.issuingAuthority')}
                                        name="issuing_authority"
                                        type="text"
                                        placeholder={t('common.optional')}
                                        error={errors.issuing_authority}
                                    />
                                </div>
                            </section>

                            <section>
                                <SectionTitle>
                                    {t('auth.primaryGuarantor')}
                                </SectionTitle>
                                <p className="-mt-2 mb-3 text-xs text-muted-foreground">
                                    {t('auth.primaryGuarantorDesc')}
                                </p>
                                <div className="grid gap-4 sm:grid-cols-3">
                                    <Field
                                        id="guarantor_1_first_name"
                                        label={t('auth.firstName')}
                                        name="guarantor_1_first_name"
                                        type="text"
                                        required
                                        error={errors.guarantor_1_first_name}
                                    />
                                    <Field
                                        id="guarantor_1_middle_name"
                                        label={t('auth.middleName')}
                                        name="guarantor_1_middle_name"
                                        type="text"
                                        placeholder={t('common.optional')}
                                        error={errors.guarantor_1_middle_name}
                                    />
                                    <Field
                                        id="guarantor_1_last_name"
                                        label={t('auth.lastName')}
                                        name="guarantor_1_last_name"
                                        type="text"
                                        required
                                        error={errors.guarantor_1_last_name}
                                    />
                                    <Field
                                        id="guarantor_1_phone"
                                        label={t('auth.phoneNumber')}
                                        name="guarantor_1_phone"
                                        type="tel"
                                        required
                                        placeholder={t('auth.phonePlaceholder')}
                                        error={errors.guarantor_1_phone}
                                    />
                                    <Field
                                        id="guarantor_1_relationship"
                                        label={t('auth.relationship')}
                                        name="guarantor_1_relationship"
                                        type="text"
                                        required
                                        placeholder={t(
                                            'auth.relationshipPlaceholder',
                                        )}
                                        error={errors.guarantor_1_relationship}
                                    />
                                    <Field
                                        id="guarantor_1_occupation"
                                        label={t('auth.occupation')}
                                        name="guarantor_1_occupation"
                                        type="text"
                                        placeholder={t('common.optional')}
                                        error={errors.guarantor_1_occupation}
                                    />
                                    <Field
                                        id="guarantor_1_address"
                                        label={t('auth.address')}
                                        name="guarantor_1_address"
                                        type="text"
                                        required
                                        className="sm:col-span-3"
                                        error={errors.guarantor_1_address}
                                    />
                                    <SelectField
                                        id="guarantor_1_id_type"
                                        label={t('auth.idType')}
                                        name="guarantor_1_id_type"
                                        required
                                        error={errors.guarantor_1_id_type}
                                    >
                                        <option value="" disabled>
                                            {t('auth.selectIdType')}
                                        </option>
                                        {idTypeOptions.map((option) => (
                                            <option
                                                key={option.value}
                                                value={option.value}
                                            >
                                                {option.label}
                                            </option>
                                        ))}
                                    </SelectField>
                                    <Field
                                        id="guarantor_1_id_number"
                                        label={t('auth.idNumber')}
                                        name="guarantor_1_id_number"
                                        type="text"
                                        required
                                        error={errors.guarantor_1_id_number}
                                    />
                                </div>
                            </section>

                            <details className="rounded-xl border border-border/70 p-4">
                                <summary className="cursor-pointer text-sm font-medium">
                                    {t('auth.addSecondGuarantor')}
                                </summary>
                                <div className="mt-4 grid gap-4 sm:grid-cols-3">
                                    <Field
                                        id="guarantor_2_first_name"
                                        label={t('auth.firstName')}
                                        name="guarantor_2_first_name"
                                        type="text"
                                        error={errors.guarantor_2_first_name}
                                    />
                                    <Field
                                        id="guarantor_2_middle_name"
                                        label={t('auth.middleName')}
                                        name="guarantor_2_middle_name"
                                        type="text"
                                        placeholder={t('common.optional')}
                                        error={errors.guarantor_2_middle_name}
                                    />
                                    <Field
                                        id="guarantor_2_last_name"
                                        label={t('auth.lastName')}
                                        name="guarantor_2_last_name"
                                        type="text"
                                        error={errors.guarantor_2_last_name}
                                    />
                                    <Field
                                        id="guarantor_2_phone"
                                        label={t('auth.phoneNumber')}
                                        name="guarantor_2_phone"
                                        type="tel"
                                        error={errors.guarantor_2_phone}
                                    />
                                    <Field
                                        id="guarantor_2_relationship"
                                        label={t('auth.relationship')}
                                        name="guarantor_2_relationship"
                                        type="text"
                                        error={errors.guarantor_2_relationship}
                                    />
                                    <Field
                                        id="guarantor_2_occupation"
                                        label={t('auth.occupation')}
                                        name="guarantor_2_occupation"
                                        type="text"
                                        placeholder={t('common.optional')}
                                        error={errors.guarantor_2_occupation}
                                    />
                                    <Field
                                        id="guarantor_2_address"
                                        label={t('auth.address')}
                                        name="guarantor_2_address"
                                        type="text"
                                        className="sm:col-span-3"
                                        error={errors.guarantor_2_address}
                                    />
                                    <SelectField
                                        id="guarantor_2_id_type"
                                        label={t('auth.idType')}
                                        name="guarantor_2_id_type"
                                        error={errors.guarantor_2_id_type}
                                    >
                                        <option value="">
                                            {t('auth.selectIdType')}
                                        </option>
                                        {idTypeOptions.map((option) => (
                                            <option
                                                key={option.value}
                                                value={option.value}
                                            >
                                                {option.label}
                                            </option>
                                        ))}
                                    </SelectField>
                                    <Field
                                        id="guarantor_2_id_number"
                                        label={t('auth.idNumber')}
                                        name="guarantor_2_id_number"
                                        type="text"
                                        error={errors.guarantor_2_id_number}
                                    />
                                </div>
                            </details>

                            <section>
                                <SectionTitle>
                                    {t('auth.accountSecurity')}
                                </SectionTitle>
                                <div className="grid gap-4 sm:grid-cols-2">
                                    <div className="grid gap-2">
                                        <Label htmlFor="password">
                                            {t('auth.password')}
                                        </Label>
                                        <PasswordInput
                                            id="password"
                                            required
                                            autoComplete="new-password"
                                            name="password"
                                            placeholder={t(
                                                'auth.createPasswordPlaceholder',
                                            )}
                                            passwordrules={passwordRules}
                                            className="h-11"
                                            aria-invalid={Boolean(
                                                errors.password,
                                            )}
                                        />
                                        <InputError message={errors.password} />
                                    </div>
                                    <div className="grid gap-2">
                                        <Label htmlFor="password_confirmation">
                                            {t('auth.confirmPassword')}
                                        </Label>
                                        <PasswordInput
                                            id="password_confirmation"
                                            required
                                            autoComplete="new-password"
                                            name="password_confirmation"
                                            placeholder={t(
                                                'auth.repeatPasswordPlaceholder',
                                            )}
                                            passwordrules={passwordRules}
                                            className="h-11"
                                            aria-invalid={Boolean(
                                                errors.password_confirmation,
                                            )}
                                        />
                                        <InputError
                                            message={
                                                errors.password_confirmation
                                            }
                                        />
                                    </div>
                                </div>
                            </section>

                            <div className="rounded-xl border border-border/70 bg-muted/40 p-3.5">
                                <div className="flex items-start gap-2.5">
                                    <input
                                        id="terms"
                                        type="checkbox"
                                        required
                                        name="terms"
                                        value="1"
                                        className="mt-0.5 size-4 shrink-0 accent-brand-600"
                                        aria-invalid={Boolean(errors.terms)}
                                    />
                                    <Label
                                        htmlFor="terms"
                                        className="cursor-pointer text-sm leading-snug font-normal text-muted-foreground"
                                    >
                                        {t('auth.termsAgreement')}
                                    </Label>
                                </div>
                                <InputError message={errors.terms} />
                            </div>
                        </div>

                        <Button
                            type="submit"
                            className="h-11 w-full"
                            data-test="register-user-button"
                            disabled={processing}
                        >
                            {processing && <Spinner />}
                            {t('auth.createAccount')}
                        </Button>

                        <p className="text-center text-sm text-muted-foreground">
                            {t('auth.alreadyHaveAccount')}{' '}
                            <TextLink href={login()}>
                                {t('auth.signIn')}
                            </TextLink>
                        </p>
                    </>
                )}
            </Form>
        </>
    );
}
