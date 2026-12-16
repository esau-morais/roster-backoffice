import { AlertCircle } from "lucide-react";

/** Form-level error banner used for server and network failures. */
export function FormErrorBanner({ message }: { message: string }) {
  return (
    <div
      role="alert"
      className="animate-fade-in border-danger/25 bg-danger-soft text-danger flex items-start gap-2.5 rounded-xl border px-3.5 py-3 text-[13px] leading-5 font-medium"
    >
      <AlertCircle aria-hidden="true" className="mt-0.5 size-4 shrink-0" />
      <span>{message}</span>
    </div>
  );
}
