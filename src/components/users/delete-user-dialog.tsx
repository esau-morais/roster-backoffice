"use client";

import { AlertDialog } from "@base-ui/react/alert-dialog";
import { useState } from "react";
import { FormErrorBanner } from "@/components/auth/form-error-banner";
import { Button } from "@/components/ui/button";
import {
  modalBackdropClass,
  modalDescriptionClass,
  modalPopupClass,
  modalTitleClass,
} from "@/components/ui/modal-styles";
import { ApiClientError } from "@/lib/api/client";
import type { DirectoryEntry } from "@/lib/users/directory";

interface DeleteUserDialogProps {
  open: boolean;
  user: DirectoryEntry | null;
  onOpenChange: (open: boolean) => void;
  onConfirm: (user: DirectoryEntry) => Promise<void>;
}

export function DeleteUserDialog({
  open,
  user,
  onOpenChange,
  onConfirm,
}: DeleteUserDialogProps) {
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleOpenChange = (next: boolean) => {
    if (pending) return;
    if (next) setError(null);
    onOpenChange(next);
  };

  const confirm = async () => {
    if (!user) return;
    setPending(true);
    setError(null);
    try {
      await onConfirm(user);
    } catch (cause) {
      setError(
        cause instanceof ApiClientError
          ? cause.message
          : "Something went wrong. Please try again.",
      );
    } finally {
      setPending(false);
    }
  };

  const name = user ? `${user.firstName} ${user.lastName}`.trim() || user.email : "";

  return (
    <AlertDialog.Root open={open} onOpenChange={handleOpenChange}>
      <AlertDialog.Portal>
        <AlertDialog.Backdrop className={modalBackdropClass} />
        <AlertDialog.Popup className={modalPopupClass}>
          <AlertDialog.Title className={modalTitleClass}>
            Remove {name}?
          </AlertDialog.Title>
          <AlertDialog.Description className={modalDescriptionClass}>
            <span className="text-foreground font-medium break-all">{user?.email}</span>{" "}
            will be removed from the directory. Reloading the page brings back the
            original ReqRes users.
          </AlertDialog.Description>
          {error ? (
            <div className="mt-4">
              <FormErrorBanner message={error} />
            </div>
          ) : null}
          <div className="mt-6 flex flex-col-reverse gap-2.5 sm:flex-row sm:justify-end">
            <AlertDialog.Close
              disabled={pending}
              render={<Button variant="secondary" />}
            >
              Cancel
            </AlertDialog.Close>
            <Button variant="danger" onClick={confirm} loading={pending}>
              {pending ? "Removing…" : "Remove user"}
            </Button>
          </div>
        </AlertDialog.Popup>
      </AlertDialog.Portal>
    </AlertDialog.Root>
  );
}
