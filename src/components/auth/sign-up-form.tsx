"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { Check, X } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useRef, useState } from "react";
import { useForm, useWatch } from "react-hook-form";
import { toast } from "sonner";
import {
  DEMO_EMAIL,
  DEMO_PASSWORD,
  DemoCredentials,
} from "@/components/auth/demo-credentials";
import { focusSubmit, pulseSubmit } from "@/components/auth/submit-focus";
import { FieldError } from "@/components/auth/field-error";
import { FormErrorBanner } from "@/components/auth/form-error-banner";
import { PasswordInput } from "@/components/auth/password-input";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { apiErrorMessage, postJson, serverFieldErrors } from "@/lib/api/client";
import type { AuthSuccessResponse } from "@/lib/auth/types";
import { cn, namesFromEmail } from "@/lib/utils";
import {
  passwordStrength,
  registerSchema,
  type RegisterFormValues,
} from "@/lib/validation/auth";

const IDS = {
  firstName: "sign-up-first-name",
  lastName: "sign-up-last-name",
  email: "sign-up-email",
  password: "sign-up-password",
  confirmPassword: "sign-up-confirm-password",
  firstNameError: "sign-up-first-name-error",
  lastNameError: "sign-up-last-name-error",
  emailError: "sign-up-email-error",
  passwordError: "sign-up-password-error",
  confirmError: "sign-up-confirm-password-error",
  confirmHint: "sign-up-confirm-password-hint",
} as const;

const BAR_TONE: Record<number, string> = {
  1: "bg-danger",
  2: "bg-warning",
  3: "bg-success",
};

export function SignUpForm() {
  const router = useRouter();
  const [formError, setFormError] = useState<string | null>(null);
  const {
    register,
    handleSubmit,
    control,
    reset,
    setError,
    formState: { errors, isSubmitting },
  } = useForm<RegisterFormValues>({
    resolver: zodResolver(registerSchema),
    mode: "onTouched",
    reValidateMode: "onChange",
    defaultValues: {
      firstName: "",
      lastName: "",
      email: "",
      password: "",
      confirmPassword: "",
    },
  });

  const password = useWatch({ control, name: "password" }) ?? "";
  const confirmPassword = useWatch({ control, name: "confirmPassword" }) ?? "";
  const strength = passwordStrength(password);
  const hasConfirm = confirmPassword.length > 0;
  const matches = hasConfirm && password === confirmPassword;
  const confirmError = errors.confirmPassword?.message;

  const onSubmit = handleSubmit(async (values) => {
    setFormError(null);
    try {
      const result = await postJson<AuthSuccessResponse>("/api/auth/register", values);
      toast.success(`Welcome, ${result.user.firstName}`, {
        description: "Your workspace is ready.",
      });
      router.push(result.redirectTo || "/dashboard");
      router.refresh();
    } catch (error) {
      setFormError(apiErrorMessage(error));
      for (const [field, message] of serverFieldErrors(
        error,
        registerSchema.keyof().options,
      )) {
        setError(field, { type: "server", message });
      }
    }
  });

  const submitRef = useRef<HTMLButtonElement>(null);
  const [firstName, lastName, email] = useWatch({
    control,
    name: ["firstName", "lastName", "email"],
  });
  const demoNames = namesFromEmail(DEMO_EMAIL);
  const demoFilled =
    firstName === demoNames.firstName &&
    lastName === demoNames.lastName &&
    email === DEMO_EMAIL &&
    password === DEMO_PASSWORD &&
    confirmPassword === DEMO_PASSWORD;

  const fillDemoCredentials = () => {
    if (!demoFilled) {
      setFormError(null);
      reset({
        ...demoNames,
        email: DEMO_EMAIL,
        password: DEMO_PASSWORD,
        confirmPassword: DEMO_PASSWORD,
      });
    }
    focusSubmit(submitRef.current);
    if (demoFilled) pulseSubmit(submitRef.current);
  };

  return (
    <section aria-labelledby="sign-up-heading" className="animate-fade-up">
      <p className="eyebrow">Get started</p>
      <h1
        id="sign-up-heading"
        className="text-foreground mt-3 text-[30px] leading-[1.15] font-semibold tracking-[-0.03em] sm:text-[34px] [@media(max-height:860px)]:mt-2 [@media(max-height:860px)]:text-[26px]"
      >
        Create your account
      </h1>
      <p className="text-ink-soft mt-2.5 text-[15px] leading-6 [@media(max-height:860px)]:mt-1.5 [@media(max-height:860px)]:text-sm [@media(max-height:860px)]:leading-5">
        Set up your Roster workspace in under a minute. No credit card, no setup calls.
      </p>

      <div className="mt-7 [@media(max-height:860px)]:mt-4">
        <DemoCredentials
          filled={demoFilled}
          nextStep="Press Create account to continue."
          onClick={fillDemoCredentials}
        />
      </div>

      <form
        onSubmit={onSubmit}
        noValidate
        aria-label="Create your account"
        className="mt-6 grid gap-4 [@media(max-height:860px)]:mt-4 [@media(max-height:860px)]:gap-3"
      >
        {formError ? <FormErrorBanner message={formError} /> : null}

        <div className="grid gap-4 sm:grid-cols-2 [@media(max-height:860px)]:gap-3">
          <div className="grid gap-1.5">
            <Label htmlFor={IDS.firstName}>First name</Label>
            <Input
              id={IDS.firstName}
              autoComplete="given-name"
              placeholder="Eve"
              aria-invalid={errors.firstName ? true : undefined}
              aria-describedby={errors.firstName ? IDS.firstNameError : undefined}
              {...register("firstName")}
            />
            <FieldError id={IDS.firstNameError} message={errors.firstName?.message} />
          </div>
          <div className="grid gap-1.5">
            <Label htmlFor={IDS.lastName}>Last name</Label>
            <Input
              id={IDS.lastName}
              autoComplete="family-name"
              placeholder="Holt"
              aria-invalid={errors.lastName ? true : undefined}
              aria-describedby={errors.lastName ? IDS.lastNameError : undefined}
              {...register("lastName")}
            />
            <FieldError id={IDS.lastNameError} message={errors.lastName?.message} />
          </div>
        </div>

        <div className="grid gap-1.5">
          <Label htmlFor={IDS.email}>Work email</Label>
          <Input
            id={IDS.email}
            type="email"
            inputMode="email"
            autoComplete="email"
            placeholder="you@company.com"
            aria-invalid={errors.email ? true : undefined}
            aria-describedby={errors.email ? IDS.emailError : undefined}
            {...register("email")}
          />
          <FieldError id={IDS.emailError} message={errors.email?.message} />
        </div>

        <div className="grid gap-1.5">
          <Label htmlFor={IDS.password}>Password</Label>
          <PasswordInput
            id={IDS.password}
            autoComplete="new-password"
            placeholder="At least 8 characters"
            aria-invalid={errors.password ? true : undefined}
            aria-describedby={errors.password ? IDS.passwordError : undefined}
            {...register("password")}
          />
          <FieldError id={IDS.passwordError} message={errors.password?.message} />
          <div className="flex items-start gap-3 pt-0.5">
            <div
              className="flex w-14 shrink-0 items-center gap-1 pt-1.5"
              aria-hidden="true"
            >
              {[1, 2, 3].map((step) => (
                <span
                  key={step}
                  className={cn(
                    "bg-surface-strong h-1 flex-1 rounded-full transition-colors duration-200",
                    strength.score >= step && BAR_TONE[strength.score],
                  )}
                />
              ))}
            </div>
            <p
              className="text-ink-muted min-w-0 flex-1 text-[12px] leading-4"
              aria-live="polite"
            >
              {password.length === 0 ? (
                "Use 8+ characters. Mixing case, numbers and symbols makes it stronger."
              ) : (
                <>
                  Strength:{" "}
                  <span className="text-ink-soft font-medium">{strength.label}</span>
                </>
              )}
            </p>
          </div>
        </div>

        <div className="grid gap-1.5">
          <Label htmlFor={IDS.confirmPassword}>Confirm password</Label>
          <PasswordInput
            id={IDS.confirmPassword}
            autoComplete="new-password"
            placeholder="Repeat your password"
            aria-invalid={confirmError ? true : undefined}
            aria-describedby={
              confirmError ? IDS.confirmError : hasConfirm ? IDS.confirmHint : undefined
            }
            {...register("confirmPassword")}
          />
          {confirmError ? (
            <FieldError id={IDS.confirmError} message={confirmError} />
          ) : hasConfirm ? (
            <p
              id={IDS.confirmHint}
              aria-live="polite"
              className={cn(
                "animate-fade-in flex items-center gap-1.5 text-[12.5px] leading-4 font-medium",
                matches ? "text-success" : "text-danger",
              )}
            >
              {matches ? (
                <Check aria-hidden="true" className="size-3.5" />
              ) : (
                <X aria-hidden="true" className="size-3.5" />
              )}
              {matches ? "Passwords match" : "Passwords don't match yet"}
            </p>
          ) : null}
        </div>

        <Button
          ref={submitRef}
          type="submit"
          size="lg"
          className="mt-1 w-full [@media(max-height:860px)]:mt-0"
          loading={isSubmitting}
        >
          {isSubmitting ? "Creating account…" : "Create account"}
        </Button>
      </form>

      <p className="text-ink-soft mt-6 text-center text-sm leading-5 [@media(max-height:860px)]:mt-4">
        Already have an account?{" "}
        <Link
          href="/sign-in"
          className="text-accent hover:text-accent-hover focus-visible:ring-ring focus-visible:ring-offset-background rounded-sm font-medium underline-offset-4 transition-colors duration-150 hover:underline focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:outline-none"
        >
          Sign in
        </Link>
      </p>
    </section>
  );
}
