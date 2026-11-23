import { Form, Head } from '@inertiajs/react';
import InputError from '@/components/input-error';
import PasswordInput from '@/components/password-input';
import TextLink from '@/components/text-link';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Spinner } from '@/components/ui/spinner';
import { login } from '@/routes';
import { store } from '@/routes/register';

type Props = {
    passwordRules: string;
};

export default function Register({ passwordRules }: Props) {
    return (
        <>
            <Head title="Create account" />
            <Form
                {...store.form()}
                resetOnSuccess={['password', 'password_confirmation']}
                disableWhileProcessing
                className="flex flex-col gap-6"
            >
                {({ processing, errors }) => (
                    <>
                        <div className="space-y-5">
                            <div>
                                <p className="mb-3 text-[11px] font-semibold tracking-[0.12em] text-muted-foreground uppercase">
                                    Personal details
                                </p>
                                <div className="grid gap-4 sm:grid-cols-3">
                                    <div className="grid gap-2">
                                        <Label htmlFor="first_name">
                                            First name
                                        </Label>
                                        <Input
                                            id="first_name"
                                            type="text"
                                            required
                                            autoFocus
                                            tabIndex={1}
                                            autoComplete="given-name"
                                            name="first_name"
                                            placeholder="First name"
                                            className="h-11"
                                            aria-invalid={Boolean(
                                                errors.first_name,
                                            )}
                                        />
                                        <InputError
                                            message={errors.first_name}
                                        />
                                    </div>

                                    <div className="grid gap-2">
                                        <Label htmlFor="middle_name">
                                            Middle name
                                        </Label>
                                        <Input
                                            id="middle_name"
                                            type="text"
                                            required
                                            tabIndex={2}
                                            autoComplete="additional-name"
                                            name="middle_name"
                                            placeholder="Father's name"
                                            className="h-11"
                                            aria-invalid={Boolean(
                                                errors.middle_name,
                                            )}
                                        />
                                        <InputError
                                            message={errors.middle_name}
                                        />
                                    </div>

                                    <div className="grid gap-2">
                                        <Label htmlFor="last_name">
                                            Last name
                                        </Label>
                                        <Input
                                            id="last_name"
                                            type="text"
                                            required
                                            tabIndex={3}
                                            autoComplete="family-name"
                                            name="last_name"
                                            placeholder="Grandfather's name"
                                            className="h-11"
                                            aria-invalid={Boolean(
                                                errors.last_name,
                                            )}
                                        />
                                        <InputError
                                            message={errors.last_name}
                                        />
                                    </div>
                                </div>
                            </div>

                            <div className="grid gap-4 sm:grid-cols-2">
                                <div className="grid gap-2">
                                    <Label htmlFor="email">Email address</Label>
                                    <Input
                                        id="email"
                                        type="email"
                                        required
                                        tabIndex={4}
                                        autoComplete="email"
                                        name="email"
                                        placeholder="you@example.com"
                                        className="h-11"
                                        aria-invalid={Boolean(errors.email)}
                                    />
                                    <InputError message={errors.email} />
                                </div>

                                <div className="grid gap-2">
                                    <Label htmlFor="phone">Phone number</Label>
                                    <Input
                                        id="phone"
                                        type="tel"
                                        required
                                        tabIndex={5}
                                        autoComplete="tel"
                                        name="phone"
                                        placeholder="0912 345 678"
                                        className="h-11"
                                        aria-invalid={Boolean(errors.phone)}
                                    />
                                    <InputError message={errors.phone} />
                                </div>
                            </div>

                            <div>
                                <p className="mb-3 text-[11px] font-semibold tracking-[0.12em] text-muted-foreground uppercase">
                                    Account security
                                </p>
                                <div className="grid gap-4 sm:grid-cols-2">
                                    <div className="grid gap-2">
                                        <Label htmlFor="password">
                                            Password
                                        </Label>
                                        <PasswordInput
                                            id="password"
                                            required
                                            tabIndex={6}
                                            autoComplete="new-password"
                                            name="password"
                                            placeholder="Create a password"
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
                                            Confirm password
                                        </Label>
                                        <PasswordInput
                                            id="password_confirmation"
                                            required
                                            tabIndex={7}
                                            autoComplete="new-password"
                                            name="password_confirmation"
                                            placeholder="Repeat password"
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
                            </div>

                            <div className="rounded-xl border border-border/70 bg-muted/40 p-3.5">
                                <div className="flex items-start gap-2.5">
                                    <input
                                        id="terms"
                                        type="checkbox"
                                        required
                                        tabIndex={8}
                                        name="terms"
                                        value="1"
                                        className="mt-0.5 size-4 shrink-0 accent-brand-600"
                                        aria-invalid={Boolean(errors.terms)}
                                    />
                                    <Label
                                        htmlFor="terms"
                                        className="cursor-pointer text-sm leading-snug font-normal text-muted-foreground"
                                    >
                                        I agree to the platform terms and to
                                        contribute honestly to any group I join.
                                    </Label>
                                </div>
                                <InputError message={errors.terms} />
                            </div>
                        </div>

                        <Button
                            type="submit"
                            className="h-11 w-full"
                            tabIndex={9}
                            data-test="register-user-button"
                            disabled={processing}
                        >
                            {processing && <Spinner />}
                            Create account
                        </Button>

                        <p className="text-center text-sm text-muted-foreground">
                            Already have an account?{' '}
                            <TextLink href={login()} tabIndex={10}>
                                Log in
                            </TextLink>
                        </p>
                    </>
                )}
            </Form>
        </>
    );
}

Register.layout = {
    title: 'Create your member account',
    description: 'Join independently, then discover or start an Equb circle.',
};
