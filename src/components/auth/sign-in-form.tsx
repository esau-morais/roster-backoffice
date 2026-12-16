"use client";

import { zodResolver } from "@hookform/resolvers/zod";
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
import { loginSchema, type LoginFormValues } from "@/lib/validation/auth";

const IDS = {
  email: "sign-in-email",
  password: "sign-in-password",
  emailError: "sign-in-email-error",
  passwordError: "sign-in-password-error",
} as const;

export function SignInForm() {
  const router = useRouter();
  const [formError, setFormError] = useState<string | null>(null);
  const {
    register,
    handleSubmit,
    control,
    reset,
    setError,
    formState: { errors, isSubmitting },
  } = useForm<LoginFormValues>({
    resolver: zodResolver(loginSchema),
    mode: "onTouched",
    reValidateMode: "onChange",
    defaultValues: { email: "", password: "" },
  });

  const submitRef = useRef<HTMLButtonElement>(null);
  const [email, password] = useWatch({ control, name: ["email", "password"] });
  const demoFilled = email === DEMO_EMAIL && password === DEMO_PASSWORD;

  const onSubmit = handleSubmit(async (values) => {
    setFormError(null);
    try {
      const result = await postJson<AuthSuccessResponse>("/api/auth/login", values);
      toast.success(`Welcome back, ${result.user.firstName}`, {
        description: "You're signed in.",
      });
      router.push(result.redirectTo || "/dashboard");
      router.refresh();
    } catch (error) {
      setFormError(apiErrorMessage(error));
      for (const [field, message] of serverFieldErrors(
        error,
        loginSchema.keyof().options,
      )) {
        setError(field, { type: "server", message });
      }
    }
  });

  const fillDemoCredentials = () => {
    if (!demoFilled) {
      setFormError(null);
      reset({ email: DEMO_EMAIL, password: DEMO_PASSWORD });
    }
    focusSubmit(submitRef.current);
    if (demoFilled) pulseSubmit(submitRef.current);
  };

  return (
    <section aria-labelledby="sign-in-heading" className="animate-fade-up">
      <p className="eyebrow">Welcome back</p>
      <h1
        id="sign-in-heading"
        className="text-foreground mt-3 text-[30px] leading-[1.15] font-semibold tracking-[-0.03em] sm:text-[34px] [@media(max-height:860px)]:mt-2 [@media(max-height:860px)]:text-[26px]"
      >
        Sign in to Roster
      </h1>
      <p className="text-ink-soft mt-2.5 text-[15px] leading-6 [@media(max-height:860px)]:mt-1.5 [@media(max-height:860px)]:text-sm [@media(max-height:860px)]:leading-5">
        Pick up where you left off and head straight to your directory.
      </p>

      <div className="mt-7 [@media(max-height:860px)]:mt-4">
        <DemoCredentials
          filled={demoFilled}
          nextStep="Press Sign in to continue."
          onClick={fillDemoCredentials}
        />
      </div>

      <form
        onSubmit={onSubmit}
        noValidate
        aria-label="Sign in"
        className="mt-6 grid gap-4 [@media(max-height:860px)]:mt-4 [@media(max-height:860px)]:gap-3"
      >
        {formError ? <FormErrorBanner message={formError} /> : null}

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
            autoComplete="current-password"
            placeholder="Your password"
            aria-invalid={errors.password ? true : undefined}
            aria-describedby={errors.password ? IDS.passwordError : undefined}
            {...register("password")}
          />
          <FieldError id={IDS.passwordError} message={errors.password?.message} />
        </div>

        <Button
          ref={submitRef}
          type="submit"
          size="lg"
          className="mt-1 w-full [@media(max-height:860px)]:mt-0"
          loading={isSubmitting}
        >
          {isSubmitting ? "Signing in…" : "Sign in"}
        </Button>
      </form>

      <p className="text-ink-soft mt-6 text-center text-sm leading-5 [@media(max-height:860px)]:mt-4">
        New to Roster?{" "}
        <Link
          href="/sign-up"
          className="text-accent hover:text-accent-hover focus-visible:ring-ring focus-visible:ring-offset-background rounded-sm font-medium underline-offset-4 transition-colors duration-150 hover:underline focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:outline-none"
        >
          Create an account
        </Link>
      </p>
    </section>
  );
}
