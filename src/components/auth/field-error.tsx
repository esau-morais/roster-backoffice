import { AlertCircle } from "lucide-react";

/** Inline validation message linked to its input through aria-describedby. */
export function FieldError({ id, message }: { id: string; message?: string }) {
  if (!message) return null;
  return (
    <p
      id={id}
      className="animate-fade-in text-danger flex items-start gap-1.5 text-[12.5px] leading-4 font-medium"
    >
      <AlertCircle aria-hidden="true" className="mt-px size-3.5 shrink-0" />
      <span>{message}</span>
    </p>
  );
}
