"use client";

import { Dialog } from "@base-ui/react/dialog";
import { zodResolver } from "@hookform/resolvers/zod";
import { X } from "lucide-react";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { FieldError } from "@/components/auth/field-error";
import { FormErrorBanner } from "@/components/auth/form-error-banner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  modalBackdropClass,
  modalDescriptionClass,
  modalPopupClass,
  modalTitleClass,
} from "@/components/ui/modal-styles";
import { ApiClientError } from "@/lib/api/client";
import type { DirectoryUser } from "@/lib/reqres/types";
import { emailTaken, type DirectoryEntry } from "@/lib/users/directory";
import {
  userInputSchema,
  type UserFormValues,
  type UserInput,
} from "@/lib/validation/user";

const SUBMIT_LABELS = {
  create: { idle: "Add user", pending: "Adding…" },
  edit: { idle: "Save changes", pending: "Saving…" },
} as const;

const FIELDS = ["firstName", "lastName", "email"] as const;
type FieldName = (typeof FIELDS)[number];

function isFieldName(value: string): value is FieldName {
  return (FIELDS as readonly string[]).includes(value);
}

export type UserFormTarget =
  { mode: "create" } | { mode: "edit"; user: DirectoryEntry };

interface UserFormDialogProps {
  open: boolean;
  target: UserFormTarget;
  users: DirectoryUser[];
  onOpenChange: (open: boolean) => void;
  onSubmit: (input: UserInput) => Promise<void>;
}

export function UserFormDialog({
  open,
  target,
  users,
  onOpenChange,
  onSubmit,
}: UserFormDialogProps) {
  const editing = target.mode === "edit";
  const formKey = editing ? `edit-${target.user.id}` : "create";

  return (
    <Dialog.Root open={open} onOpenChange={onOpenChange}>
      <Dialog.Portal>
        <Dialog.Backdrop className={modalBackdropClass} />
        <Dialog.Popup className={modalPopupClass}>
          <div className="flex items-start justify-between gap-4">
            <div className="min-w-0">
              <Dialog.Title className={modalTitleClass}>
                {editing ? "Edit user" : "Add a user"}
              </Dialog.Title>
              <Dialog.Description className={modalDescriptionClass}>
                {editing
                  ? `Update ${target.user.firstName}'s name or email. The avatar stays as it is.`
                  : "New users show up at the top of the directory."}
              </Dialog.Description>
            </div>
            <Dialog.Close
              aria-label="Close"
              className="text-ink-muted hover:bg-surface-strong hover:text-foreground focus-visible:ring-ring -mt-1 -mr-2 inline-flex size-8 shrink-0 items-center justify-center rounded-lg transition-colors duration-150 focus-visible:ring-2 focus-visible:outline-none"
            >
              <X aria-hidden="true" className="size-4" />
            </Dialog.Close>
          </div>
          <UserForm
            key={formKey}
            target={target}
            users={users}
            onSubmit={onSubmit}
            onCancel={() => onOpenChange(false)}
          />
        </Dialog.Popup>
      </Dialog.Portal>
    </Dialog.Root>
  );
}

interface UserFormProps {
  target: UserFormTarget;
  users: DirectoryUser[];
  onSubmit: (input: UserInput) => Promise<void>;
  onCancel: () => void;
}

function UserForm({ target, users, onSubmit, onCancel }: UserFormProps) {
  const editing = target.mode === "edit";
  const editedId = editing ? target.user.id : undefined;
  const [formError, setFormError] = useState<string | null>(null);
  const {
    register,
    handleSubmit,
    setError,
    formState: { errors, isSubmitting },
  } = useForm<UserFormValues, unknown, UserInput>({
    resolver: zodResolver(userInputSchema),
    mode: "onTouched",
    reValidateMode: "onChange",
    defaultValues: editing
      ? {
          firstName: target.user.firstName,
          lastName: target.user.lastName,
          email: target.user.email,
        }
      : { firstName: "", lastName: "", email: "" },
  });

  const submit = handleSubmit(async (values) => {
    setFormError(null);
    if (emailTaken(users, values.email, editedId)) {
      setError("email", {
        type: "duplicate",
        message: "Another user already has this email.",
      });
      return;
    }
    try {
      await onSubmit(values);
    } catch (error) {
      if (!(error instanceof ApiClientError)) {
        setFormError("Something went wrong. Please try again.");
        return;
      }
      setFormError(error.message);
      for (const [field, messages] of Object.entries(error.fieldErrors ?? {})) {
        if (isFieldName(field) && messages[0]) {
          setError(field, { type: "server", message: messages[0] });
        }
      }
    }
  });

  const idPrefix = editing ? "edit-user" : "create-user";
  const field = (name: FieldName) => ({
    id: `${idPrefix}-${name}`,
    errorId: `${idPrefix}-${name}-error`,
    invalid: errors[name] ? true : undefined,
    describedBy: errors[name] ? `${idPrefix}-${name}-error` : undefined,
  });
  const firstName = field("firstName");
  const lastName = field("lastName");
  const email = field("email");

  return (
    <form
      onSubmit={submit}
      noValidate
      aria-label={editing ? "Edit user" : "Add a user"}
      className="mt-6 grid gap-4"
    >
      {formError ? <FormErrorBanner message={formError} /> : null}

      <div className="grid gap-4 sm:grid-cols-2">
        <div className="grid content-start gap-1.5">
          <Label htmlFor={firstName.id}>First name</Label>
          <Input
            id={firstName.id}
            autoComplete="off"
            aria-invalid={firstName.invalid}
            aria-describedby={firstName.describedBy}
            {...register("firstName")}
          />
          <FieldError id={firstName.errorId} message={errors.firstName?.message} />
        </div>
        <div className="grid content-start gap-1.5">
          <Label htmlFor={lastName.id}>Last name</Label>
          <Input
            id={lastName.id}
            autoComplete="off"
            aria-invalid={lastName.invalid}
            aria-describedby={lastName.describedBy}
            {...register("lastName")}
          />
          <FieldError id={lastName.errorId} message={errors.lastName?.message} />
        </div>
      </div>

      <div className="grid gap-1.5">
        <Label htmlFor={email.id}>Email</Label>
        <Input
          id={email.id}
          type="email"
          inputMode="email"
          autoComplete="off"
          spellCheck={false}
          placeholder="name@company.com"
          aria-invalid={email.invalid}
          aria-describedby={email.describedBy}
          {...register("email")}
        />
        <FieldError id={email.errorId} message={errors.email?.message} />
      </div>

      <div className="mt-2 flex flex-col-reverse gap-2.5 sm:flex-row sm:justify-end">
        <Button variant="secondary" onClick={onCancel} disabled={isSubmitting}>
          Cancel
        </Button>
        <Button type="submit" loading={isSubmitting}>
          {SUBMIT_LABELS[target.mode][isSubmitting ? "pending" : "idle"]}
        </Button>
      </div>
    </form>
  );
}
