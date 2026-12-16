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
import { apiErrorMessage, serverFieldErrors } from "@/lib/api/client";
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
              render={<Button variant="ghost" size="icon-sm" className="-mt-1 -mr-2" />}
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
      setFormError(apiErrorMessage(error));
      for (const [field, message] of serverFieldErrors(
        error,
        userInputSchema.keyof().options,
      )) {
        setError(field, { type: "server", message });
      }
    }
  });

  const idPrefix = editing ? "edit-user" : "create-user";
  const ids = {
    firstName: `${idPrefix}-firstName`,
    lastName: `${idPrefix}-lastName`,
    email: `${idPrefix}-email`,
    firstNameError: `${idPrefix}-firstName-error`,
    lastNameError: `${idPrefix}-lastName-error`,
    emailError: `${idPrefix}-email-error`,
  };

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
          <Label htmlFor={ids.firstName}>First name</Label>
          <Input
            id={ids.firstName}
            autoComplete="off"
            aria-invalid={errors.firstName ? true : undefined}
            aria-describedby={errors.firstName ? ids.firstNameError : undefined}
            {...register("firstName")}
          />
          <FieldError id={ids.firstNameError} message={errors.firstName?.message} />
        </div>
        <div className="grid content-start gap-1.5">
          <Label htmlFor={ids.lastName}>Last name</Label>
          <Input
            id={ids.lastName}
            autoComplete="off"
            aria-invalid={errors.lastName ? true : undefined}
            aria-describedby={errors.lastName ? ids.lastNameError : undefined}
            {...register("lastName")}
          />
          <FieldError id={ids.lastNameError} message={errors.lastName?.message} />
        </div>
      </div>

      <div className="grid gap-1.5">
        <Label htmlFor={ids.email}>Email</Label>
        <Input
          id={ids.email}
          type="email"
          inputMode="email"
          autoComplete="off"
          spellCheck={false}
          placeholder="name@company.com"
          aria-invalid={errors.email ? true : undefined}
          aria-describedby={errors.email ? ids.emailError : undefined}
          {...register("email")}
        />
        <FieldError id={ids.emailError} message={errors.email?.message} />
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
