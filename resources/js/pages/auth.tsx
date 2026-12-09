import { Form, Head, Link, setLayoutProps } from '@inertiajs/react';
import { REGEXP_ONLY_DIGITS } from 'input-otp';
import { CircleCheck, LoaderCircle, Lock, Mail, MailCheck } from 'lucide-react';
import { useMemo, useState } from 'react';
import type { ComponentProps, ReactNode } from 'react';
/* @chisel-passkeys */
import {
    index as confirmOptions,
    store as confirmStore,
} from '@/actions/Laravel/Passkeys/Http/Controllers/PasskeyConfirmationController';
import PasskeyVerify from '@/components/passkey-verify';
/* @end-chisel-passkeys */
import InputError from '@/components/input-error';
import PasswordInput from '@/components/password-input';
import TextLink from '@/components/text-link';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import { Input } from '@/components/ui/input';
import {
    InputOTP,
    InputOTPGroup,
    InputOTPSlot,
} from '@/components/ui/input-otp';
import { Label } from '@/components/ui/label';
import { Spinner } from '@/components/ui/spinner';
import { useTranslation } from '@/hooks/use-translation';
import { OTP_MAX_LENGTH } from '@/hooks/use-two-factor-auth';
import { cn } from '@/lib/utils';
import { dashboard, login, register } from '@/routes';
import { store as loginStore } from '@/routes/login';
import {
    email as forgotPasswordEmail,
    request as passwordRequest,
    update as resetPasswordUpdate,
} from '@/routes/password';
import { store as confirmPasswordStore } from '@/routes/password/confirm';
import { store as registerStore } from '@/routes/register';
import { store as twoFactorStore } from '@/routes/two-factor/login';

type LoginProps = {
    status?: string;
    canResetPassword: boolean;
};

type RegisterProps = {
    passwordRules: string;
};

type ForgotPasswordProps = {
    status?: string;
};

type ResetPasswordProps = {
    token: string;
    email: string;
    passwordRules: string;
};

type AuthProps =
    | ({ view: 'login' } & LoginProps)
    | ({ view: 'register' } & RegisterProps)
    | ({ view: 'forgot-password' } & ForgotPasswordProps)
    | ({ view: 'reset-password' } & ResetPasswordProps)
    | { view: 'verify-email' }
    | { view: 'two-factor-challenge' }
    | { view: 'confirm-password' };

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

function LoginView({ status, canResetPassword }: LoginProps) {
    const [email, setEmail] = useState('');
    const [password, setPassword] = useState('');
    const { t } = useTranslation();

    setLayoutProps({
        title: t('auth.loginTitle'),
        description: t('auth.loginSubtitle'),
        maxWidth: 'md',
    });

    return (
        <>
            <Head title={t('auth.loginHeadTitle')} />

            {status && (
                <div
                    role="status"
                    className="mb-5 flex items-start gap-2 rounded-xl border border-brand-200 bg-brand-50 px-3.5 py-3 text-sm text-brand-800 dark:border-brand-500/20 dark:bg-brand-500/10 dark:text-brand-300"
                >
                    <CircleCheck className="mt-0.5 size-4 shrink-0" />
                    {status}
                </div>
            )}

            <Form
                {...loginStore.form()}
                resetOnSuccess={['password']}
                className="flex flex-col gap-5"
            >
                {({ processing, errors }) => (
                    <>
                        <div className="grid gap-1.5">
                            <Label htmlFor="email">
                                {t('auth.emailShort')}
                            </Label>
                            <div className="relative">
                                <Mail className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" />
                                <Input
                                    id="email"
                                    type="email"
                                    name="email"
                                    value={email}
                                    onChange={(event) =>
                                        setEmail(event.target.value)
                                    }
                                    required
                                    autoFocus
                                    tabIndex={1}
                                    autoComplete="email"
                                    placeholder={t('auth.emailPlaceholder')}
                                    className="h-11 pl-9"
                                    aria-invalid={Boolean(errors.email)}
                                />
                            </div>
                            <InputError message={errors.email} />
                        </div>

                        <div className="grid gap-1.5">
                            <div className="flex items-center justify-between gap-3">
                                <Label htmlFor="password">
                                    {t('auth.password')}
                                </Label>
                                {canResetPassword && (
                                    <TextLink
                                        href={passwordRequest()}
                                        className="text-xs text-muted-foreground hover:text-foreground"
                                        tabIndex={5}
                                    >
                                        {t('auth.forgotPassword')}
                                    </TextLink>
                                )}
                            </div>
                            <div className="relative">
                                <Lock className="pointer-events-none absolute top-1/2 left-3 z-10 size-4 -translate-y-1/2 text-muted-foreground" />
                                <PasswordInput
                                    id="password"
                                    name="password"
                                    value={password}
                                    onChange={(event) =>
                                        setPassword(event.target.value)
                                    }
                                    required
                                    tabIndex={2}
                                    autoComplete="current-password"
                                    placeholder={t('auth.passwordPlaceholder')}
                                    className="h-11 pl-9"
                                    aria-invalid={Boolean(errors.password)}
                                />
                            </div>
                            <InputError message={errors.password} />
                        </div>

                        <div className="flex items-center gap-2.5">
                            <Checkbox
                                id="remember"
                                name="remember"
                                tabIndex={3}
                            />
                            <Label
                                htmlFor="remember"
                                className="cursor-pointer text-sm font-normal text-muted-foreground"
                            >
                                {t('auth.rememberMe')}
                            </Label>
                        </div>

                        <Button
                            type="submit"
                            tabIndex={4}
                            disabled={processing}
                            className="h-11 w-full bg-brand-600 font-medium text-white hover:bg-brand-700"
                        >
                            {processing && <Spinner />}
                            {t('auth.signIn')}
                        </Button>

                        <p className="text-center text-xs text-muted-foreground">
                            {t('auth.newMember')}{' '}
                            <Link
                                href={register()}
                                className="font-medium text-brand-700 hover:underline dark:text-brand-400"
                            >
                                {t('auth.registerToJoin')}
                            </Link>
                        </p>
                    </>
                )}
            </Form>
        </>
    );
}

function RegisterView({ passwordRules }: RegisterProps) {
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
                {...registerStore.form()}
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

function ForgotPasswordView({ status }: ForgotPasswordProps) {
    const { t } = useTranslation();

    setLayoutProps({
        title: t('auth.forgotPasswordTitle'),
        description: t('auth.forgotPasswordDescription'),
    });

    return (
        <>
            <Head title={t('auth.forgotPasswordTitle')} />

            {status && (
                <div
                    role="status"
                    className="mb-5 flex items-start gap-2 rounded-xl border border-brand-200 bg-brand-50 px-3.5 py-3 text-sm text-brand-800 dark:border-brand-500/20 dark:bg-brand-500/10 dark:text-brand-300"
                >
                    <CircleCheck className="mt-0.5 size-4 shrink-0" />
                    {status}
                </div>
            )}

            <div className="space-y-6">
                <Form {...forgotPasswordEmail.form()}>
                    {({ processing, errors }) => (
                        <>
                            <div className="grid gap-2">
                                <Label htmlFor="email">{t('auth.email')}</Label>
                                <Input
                                    id="email"
                                    type="email"
                                    name="email"
                                    autoComplete="off"
                                    autoFocus
                                    placeholder={t('auth.emailPlaceholder')}
                                    className="h-11"
                                    aria-invalid={Boolean(errors.email)}
                                />

                                <InputError message={errors.email} />
                            </div>

                            <div className="my-6 flex items-center justify-start">
                                <Button
                                    className="h-11 w-full"
                                    disabled={processing}
                                    data-test="email-password-reset-link-button"
                                >
                                    {processing && (
                                        <LoaderCircle className="h-4 w-4 animate-spin" />
                                    )}
                                    {t('auth.emailResetLink')}
                                </Button>
                            </div>
                        </>
                    )}
                </Form>

                <div className="space-x-1 text-center text-sm text-muted-foreground">
                    <span>{t('auth.orReturnTo')}</span>
                    <TextLink href={login()}>{t('auth.signIn')}</TextLink>
                </div>
            </div>
        </>
    );
}

function ResetPasswordView({
    token,
    email,
    passwordRules,
}: ResetPasswordProps) {
    const { t } = useTranslation();

    setLayoutProps({
        title: t('auth.resetPasswordTitle'),
        description: t('auth.resetPasswordDescription'),
    });

    return (
        <>
            <Head title={t('auth.resetPasswordHeadTitle')} />

            <Form
                {...resetPasswordUpdate.form()}
                transform={(data) => ({ ...data, token, email })}
                resetOnSuccess={['password', 'password_confirmation']}
                className="grid gap-5"
            >
                {({ processing, errors }) => (
                    <>
                        <div className="grid gap-2">
                            <Label htmlFor="email">{t('auth.email')}</Label>
                            <Input
                                id="email"
                                type="email"
                                name="email"
                                autoComplete="email"
                                value={email}
                                className="h-11 bg-muted/50"
                                readOnly
                            />
                            <InputError message={errors.email} />
                        </div>

                        <div className="grid gap-2">
                            <Label htmlFor="password">
                                {t('auth.newPassword')}
                            </Label>
                            <PasswordInput
                                id="password"
                                name="password"
                                autoComplete="new-password"
                                autoFocus
                                placeholder={t('auth.newPasswordPlaceholder')}
                                passwordrules={passwordRules}
                                className="h-11"
                                aria-invalid={Boolean(errors.password)}
                            />
                            <InputError message={errors.password} />
                        </div>

                        <div className="grid gap-2">
                            <Label htmlFor="password_confirmation">
                                {t('auth.confirmPassword')}
                            </Label>
                            <PasswordInput
                                id="password_confirmation"
                                name="password_confirmation"
                                autoComplete="new-password"
                                placeholder={t(
                                    'auth.repeatNewPasswordPlaceholder',
                                )}
                                passwordrules={passwordRules}
                                className="h-11"
                                aria-invalid={Boolean(
                                    errors.password_confirmation,
                                )}
                            />
                            <InputError
                                message={errors.password_confirmation}
                            />
                        </div>

                        <Button
                            type="submit"
                            className="mt-1 h-11 w-full"
                            disabled={processing}
                            data-test="reset-password-button"
                        >
                            {processing && <Spinner />}
                            {t('auth.resetPasswordButton')}
                        </Button>
                    </>
                )}
            </Form>
        </>
    );
}

function VerifyEmailView() {
    const { t } = useTranslation();

    setLayoutProps({
        title: t('auth.verifyEmailTitle'),
        description: t('auth.verifyEmailDescription'),
    });

    return (
        <>
            <Head title={t('auth.verifyEmailHeadTitle')} />

            <div className="mb-6 flex flex-col items-center gap-3 text-center">
                <div className="flex size-12 items-center justify-center rounded-2xl bg-brand-50 text-brand-700 ring-1 ring-brand-100 dark:bg-brand-500/10 dark:text-brand-300 dark:ring-brand-500/20">
                    <MailCheck className="size-6" />
                </div>
                <p className="text-sm text-muted-foreground">
                    {t('auth.verifyEmailInstructions')}
                </p>
            </div>

            <Button asChild className="h-11 w-full">
                <Link href={dashboard()}>{t('auth.goToDashboard')}</Link>
            </Button>
        </>
    );
}

function TwoFactorChallengeView() {
    const [showRecoveryInput, setShowRecoveryInput] = useState<boolean>(false);
    const [code, setCode] = useState<string>('');
    const { t } = useTranslation();

    const authConfigContent = useMemo<{
        title: string;
        description: string;
        toggleText: string;
    }>(() => {
        if (showRecoveryInput) {
            return {
                title: t('auth.recoveryCodeTitle'),
                description: t('auth.recoveryCodeDescription'),
                toggleText: t('auth.loginUsingAuthCode'),
            };
        }

        return {
            title: t('auth.authCodeTitle'),
            description: t('auth.authCodeDescription'),
            toggleText: t('auth.loginUsingRecoveryCode'),
        };
    }, [showRecoveryInput, t]);

    setLayoutProps({
        title: authConfigContent.title,
        description: authConfigContent.description,
    });

    const toggleRecoveryMode = (clearErrors: () => void): void => {
        setShowRecoveryInput(!showRecoveryInput);
        clearErrors();
        setCode('');
    };

    return (
        <>
            <Head title={t('auth.twoFactorHeadTitle')} />

            <div className="space-y-6">
                <Form
                    {...twoFactorStore.form()}
                    className="space-y-4"
                    resetOnError
                    resetOnSuccess={!showRecoveryInput}
                >
                    {({ errors, processing, clearErrors }) => (
                        <>
                            {showRecoveryInput ? (
                                <>
                                    <Input
                                        name="recovery_code"
                                        type="text"
                                        placeholder={t(
                                            'auth.enterRecoveryCode',
                                        )}
                                        autoFocus={showRecoveryInput}
                                        required
                                        className="h-11 text-center font-mono"
                                        aria-invalid={Boolean(
                                            errors.recovery_code,
                                        )}
                                    />
                                    <InputError
                                        message={errors.recovery_code}
                                    />
                                </>
                            ) : (
                                <div className="flex flex-col items-center justify-center space-y-3 text-center">
                                    <div className="flex w-full items-center justify-center">
                                        <InputOTP
                                            name="code"
                                            maxLength={OTP_MAX_LENGTH}
                                            value={code}
                                            onChange={(value) => setCode(value)}
                                            disabled={processing}
                                            pattern={REGEXP_ONLY_DIGITS}
                                            autoFocus
                                        >
                                            <InputOTPGroup>
                                                {Array.from(
                                                    { length: OTP_MAX_LENGTH },
                                                    (_, index) => (
                                                        <InputOTPSlot
                                                            key={index}
                                                            index={index}
                                                        />
                                                    ),
                                                )}
                                            </InputOTPGroup>
                                        </InputOTP>
                                    </div>
                                    <InputError message={errors.code} />
                                </div>
                            )}

                            <Button
                                type="submit"
                                className="h-11 w-full"
                                disabled={processing}
                            >
                                {t('auth.continueButton')}
                            </Button>

                            <div className="text-center text-sm text-muted-foreground">
                                <span>{t('auth.orYouCan')}</span>
                                <button
                                    type="button"
                                    className="cursor-pointer text-foreground underline decoration-neutral-300 underline-offset-4 transition-colors duration-300 ease-out hover:decoration-current! dark:decoration-neutral-500"
                                    onClick={() =>
                                        toggleRecoveryMode(clearErrors)
                                    }
                                >
                                    {authConfigContent.toggleText}
                                </button>
                            </div>
                        </>
                    )}
                </Form>
            </div>
        </>
    );
}

function ConfirmPasswordView() {
    const { t } = useTranslation();

    setLayoutProps({
        title: t('auth.confirmPasswordTitle'),
        description: t('auth.confirmPasswordDescription'),
    });

    return (
        <>
            <Head title={t('auth.confirmPasswordTitle')} />

            {/* @chisel-passkeys */}
            <PasskeyVerify
                routes={{
                    options: confirmOptions(),
                    submit: confirmStore(),
                }}
                label={t('auth.confirmWithPasskey')}
                loadingLabel={t('auth.confirming')}
                separator={t('auth.orConfirmWithPassword')}
            />
            {/* @end-chisel-passkeys */}

            <Form {...confirmPasswordStore.form()} resetOnSuccess={['password']}>
                {({ processing, errors }) => (
                    <div className="space-y-6">
                        <div className="grid gap-2">
                            <Label htmlFor="password">
                                {t('auth.password')}
                            </Label>
                            <PasswordInput
                                id="password"
                                name="password"
                                placeholder={t(
                                    'auth.confirmPasswordPlaceholder',
                                )}
                                autoComplete="current-password"
                                autoFocus
                                className="h-11"
                                aria-invalid={Boolean(errors.password)}
                            />

                            <InputError message={errors.password} />
                        </div>

                        <div className="flex items-center">
                            <Button
                                className="h-11 w-full"
                                disabled={processing}
                                data-test="confirm-password-button"
                            >
                                {processing && <Spinner />}
                                {t('auth.confirmPasswordTitle')}
                            </Button>
                        </div>
                    </div>
                )}
            </Form>
        </>
    );
}

export default function Auth(props: AuthProps) {
    switch (props.view) {
        case 'login':
            return (
                <LoginView
                    status={props.status}
                    canResetPassword={props.canResetPassword}
                />
            );
        case 'register':
            return <RegisterView passwordRules={props.passwordRules} />;
        case 'forgot-password':
            return <ForgotPasswordView status={props.status} />;
        case 'reset-password':
            return (
                <ResetPasswordView
                    token={props.token}
                    email={props.email}
                    passwordRules={props.passwordRules}
                />
            );
        case 'verify-email':
            return <VerifyEmailView />;
        case 'two-factor-challenge':
            return <TwoFactorChallengeView />;
        case 'confirm-password':
            return <ConfirmPasswordView />;
    }
}
